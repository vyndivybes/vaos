import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('Factory Twin PDF has printable vector fallback for the WebGL scene',async()=>{
 const html=await read('./factory-twin.html');
 assert.match(html,/id="ft-print-plan"/);
 assert.match(html,/aria-label="Illustrative factory floor plan for printing"/);
 for(const zone of ['Receiving &amp; GRN','Store 01','Inspection','Bicycle assembly','Finished goods','Packing &amp; dispatch'])
  assert.ok(html.includes(zone),'Missing print zone '+zone);
});
test('print rendering uses dedicated after-shell rules and compact document layout',async()=>{
 const html=await read('./factory-twin.html');
 const css=await read('./factory-twin-print.css');
 assert.ok(html.indexOf('href="/factory-twin-print.css"')<html.indexOf('href="/vaos-shell.css"'), 'The global shell stylesheet must remain last');
 assert.match(css,/@media\s+print/);
 assert.match(css,/#ft-print-plan/);
 assert.match(css,/#ft-canvas/);
 assert.match(css,/display:\s*none\s*!important/);
 assert.match(css,/break-inside:\s*avoid/);
 assert.match(css,/\.vaos-primary-nav/);
});
test('screen scene remains interactive and dark factory shell override is explicit',async()=>{
 const js=await read('./factory-twin.mjs');
 const css=await read('./factory-twin-print.css');
 assert.match(js,/mountFactory3D/);
 assert.match(css,/@media\s+screen/);
 assert.match(css,/body\.vaos-shell\[data-vaos-view="factory-twin"\]/);
 assert.match(css,/color-scheme:\s*dark\s*!important/);
});
