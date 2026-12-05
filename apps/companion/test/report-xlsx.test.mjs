import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {createReportXlsx} from '../report-xlsx.mjs';
test('report XLSX preserves title, tabular cells and literal formula-like text without external content',async()=>{
 const bytes=await createReportXlsx({title:'Engineering & QA',body:'=1+1\t<unsafe>\nTamil தமிழ்\t😀'});
 const zip=await JSZip.loadAsync(bytes);
 const xml=await zip.file('xl/worksheets/sheet1.xml').async('string');
 assert.match(xml,/<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">Engineering &amp; QA/);
 assert.match(xml,/<c r="A2" t="inlineStr"><is><t xml:space="preserve">=1\+1/);
 assert.match(xml,/&lt;unsafe&gt;/);
 assert.match(xml,/Tamil தமிழ்/);
 assert.doesNotMatch(xml,/<f(?:\s|>)|<hyperlink/);
 assert.equal(Object.keys(zip.files).some(k=>/externalLink|vbaProject|macros/i.test(k)),false);
 assert.match(await zip.file('xl/styles.xml').async('string'),/<b\/><sz val="16"\/>/);
});
test('invalid or oversized report inputs are rejected',async()=>{
 await assert.rejects(createReportXlsx({title:'',body:'report'}),/TEXT_INVALID/);
 await assert.rejects(createReportXlsx({title:'x',body:'a'.repeat(12001)}),/TEXT_INVALID/);
});
