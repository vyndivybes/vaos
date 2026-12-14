import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRODUCT_ENGINEERING_GATES,PRODUCT_ENGINEERING_LINKS,productEngineeringGateSummary} from './v8-product-engineering.mjs';

test('V8 product engineering overview reports evidence gates without implying design or production approval',()=>{
 const summary=productEngineeringGateSummary();
 assert.equal(summary.productionAuthorized,false);
 assert.equal(summary.releaseAuthorized,false);
 assert.equal(summary.actuationAuthorized,false);
 assert.deepEqual(summary.gates.map(g=>g.id),['geometry','materials','clt','fea-cfd','bom-manufacturing']);
 assert.ok(summary.gates.every(g=>g.status==='HOLD'||g.status==='DEVELOPMENT'));
 assert.equal(summary.gates.find(g=>g.id==='fea-cfd').status,'HOLD');
});

test('every product engineering deep link resolves to an existing VAEA specialist route',()=>{
 assert.deepEqual(PRODUCT_ENGINEERING_LINKS.map(x=>x.id),['vaea-cad','vaea-architecture','vaea-layup','vaea-clt','vaea-analysis','vaea-bom','vaea-history']);
 assert.ok(PRODUCT_ENGINEERING_LINKS.every(x=>x.href.startsWith('/vaea-workbench/index.html#')));
 assert.equal(PRODUCT_ENGINEERING_GATES.length,5);
});

test('overview labels solver and source limitations explicitly rather than showing synthetic KPIs',()=>{
 const text=PRODUCT_ENGINEERING_GATES.map(g=>g.detail).join(' ');
 assert.match(text,/synthetic|reference/i);
 assert.match(text,/NO_APPROVED_SOLVER_DATA/);
 assert.match(text,/not (?:a )?released|not approved/i);
});

test('Product Engineering mounts the native controlled Ply Book provenance workflow',()=>{
 const source=readFileSync(new URL('./v8-product-engineering.mjs',import.meta.url),'utf8');
 assert.match(source,/mountV8PlyBook/);
 const workflow=readFileSync(new URL('./v8-plybook.mjs',import.meta.url),'utf8');
 assert.match(workflow,/VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1/);
 assert.match(workflow,/VAOS_V8_PLYBOOK_EVIDENCE_BUNDLE_V1/);
 assert.match(workflow,/verifyDefinition/);
 assert.match(workflow,/productionAuthorized:false/);
});

test('Product Engineering mounts the native Ply Book to canonical CLT workflow',()=>{
 const source=readFileSync(new URL('./v8-product-engineering.mjs',import.meta.url),'utf8');
 assert.match(source,/mountV8Clt/);
 const workflow=readFileSync(new URL('./v8-clt.mjs',import.meta.url),'utf8');
 assert.match(workflow,/validateV8PlyBookPacket/);
 assert.match(workflow,/patchSchedule/);
 assert.match(workflow,/analyzeLaminate/);
 assert.match(workflow,/productionAuthorized:false/);
 assert.match(workflow,/Mxy/);
});

test('Product Engineering mounts the native revision-bound BOM evidence workflow',()=>{
 const source=readFileSync(new URL('./v8-product-engineering.mjs',import.meta.url),'utf8');
 assert.match(source,/mountV8Bom/);
 const workflow=readFileSync(new URL('./v8-bom.mjs',import.meta.url),'utf8');
 assert.match(workflow,/VAOS_V8_BOM_MANUFACTURING_EVIDENCE_V1/);
 assert.match(workflow,/manufacturingProjection/);
 assert.match(workflow,/procurementAuthorized:false/);
});

test('Product Engineering mounts the versioned STEP and XLSX document manager in native V8',()=>{
 const source=readFileSync(new URL('./v8-product-engineering.mjs',import.meta.url),'utf8');
 assert.match(source,/mountV8DocumentVersions/);
 const ui=readFileSync(new URL('./v8-document-versions-ui.mjs',import.meta.url),'utf8');
 assert.match(ui,/\.step,\.stp,\.xlsx/);
 assert.match(ui,/immutable version/);
 assert.match(ui,/Delete entire document history/);
 assert.match(ui,/Set active/);
 assert.match(ui,/REFERENCE WARNING/);
 assert.match(ui,/FINAL CONFIRMATION/);
});

test('Worker exposes the founder-authenticated document API and qualification includes its regression suites',()=>{
 const worker=readFileSync(new URL('./cloudflare-worker.mjs',import.meta.url),'utf8');
 assert.match(worker,/\/api\/v8\/document-versions/);
 assert.match(worker,/v8DocumentVersions/);
 const suite=readFileSync(new URL('../../scripts/suites/web.txt',import.meta.url),'utf8');
 assert.match(suite,/apps\/web\/v8-document-versions\.test\.mjs/);
 assert.match(suite,/apps\/web\/api\/v8-document-versions\.test\.mjs/);
});
