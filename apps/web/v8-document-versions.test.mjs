import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateV8EngineeringDocument,
  nextV8DocumentVersion,
  canDeleteV8DocumentVersion,
} from './v8-document-versions.mjs';

const bytes = new TextEncoder().encode('ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;');
const step = {name:'frame.step',mimeType:'application/step',base64:Buffer.from(bytes).toString('base64')};

test('accepts STEP/STP source files but marks geometry parsing as separate qualification', async () => {
  const result = await validateV8EngineeringDocument(step);
  assert.equal(result.kind,'CAD_STEP');
  assert.equal(result.extension,'.step');
  assert.equal(result.geometryQualification,'NOT_PARSED');
  assert.match(result.sha256,/^[a-f0-9]{64}$/);
});

test('accepts XLSX OOXML workbooks and refuses renamed non-workbooks', async () => {
  const valid = {name:'plybook.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    base64:Buffer.from('PK\u0003\u0004[Content_Types].xml xl/workbook.xml').toString('base64')};
  assert.equal((await validateV8EngineeringDocument(valid)).kind,'ENGINEERING_WORKBOOK');
  await assert.rejects(()=>validateV8EngineeringDocument({name:'fake.xlsx',base64:Buffer.from('not a zip').toString('base64')}),
    /XLSX_PACKAGE_INVALID/);
});

test('rejects unsupported extensions, malformed base64, oversized files and invalid STEP envelope', async () => {
  await assert.rejects(()=>validateV8EngineeringDocument({name:'drawing.dwg',base64:'YQ=='}),/FILE_TYPE_NOT_ALLOWED/);
  await assert.rejects(()=>validateV8EngineeringDocument({name:'frame.step',base64:'%%%'}),/BASE64_INVALID/);
  await assert.rejects(()=>validateV8EngineeringDocument({name:'frame.step',base64:Buffer.from('not a STEP file').toString('base64')}),/STEP_HEADER_INVALID/);
  await assert.rejects(()=>validateV8EngineeringDocument({name:'large.step',base64:Buffer.alloc(21*1024*1024).toString('base64')}),/FILE_TOO_LARGE/);
});

test('each upload receives a separate immutable version and never mutates earlier version records', () => {
  const first = nextV8DocumentVersion([], {versionId:'v12345678',sha256:'a'.repeat(64),objectKey:'a'});
  const second = nextV8DocumentVersion([first], {versionId:'v87654321',sha256:'b'.repeat(64),objectKey:'b'});
  assert.equal(first.version,'V1');
  assert.equal(second.version,'V2');
  assert.equal(first.objectKey,'a');
  assert.equal(second.objectKey,'b');
  assert.equal(first.status,'RETAINED');
});

test('deletion is blocked for active or referenced versions and allowed only after explicit deactivation', () => {
  assert.equal(canDeleteV8DocumentVersion({status:'ACTIVE',references:[]}).allowed,false);
  assert.equal(canDeleteV8DocumentVersion({status:'RETAINED',references:['evidence-1']}).allowed,false);
  assert.equal(canDeleteV8DocumentVersion({status:'RETAINED',references:[]}).allowed,true);
});
