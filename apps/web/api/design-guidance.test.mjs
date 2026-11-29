import assert from 'node:assert/strict';
import test from 'node:test';
import { createDesignGuidanceHandler } from './design-guidance.mjs';

async function request({session = {email:'shyamsundhar1982@gmail.com'}, ...changes} = {}) {
  const handle = createDesignGuidanceHandler({verifySession: () => session});
  const req = {
    method:'POST', url:'https://local.test/api/design-guidance',
    headers:{origin:'https://local.test','content-type':'application/json'},
    env:{VAOS_DESIGN_INTELLIGENCE:'advice-v1'},
    body:{task:'Responsive Factory Digital Twin dashboard'},
    ...changes
  };
  const result = {headers:{}};
  await handle(req, {
    setHeader(name,value) {result.headers[name]=value;},
    status(code) {result.status=code;return this;},
    json(body) {result.body=body;}
  });
  return result;
}
test('founder can obtain bounded Factory Digital Twin layout advice', async () => {
  const result = await request();
  assert.equal(result.status,200);
  assert.equal(result.headers['Cache-Control'],'no-store');
  assert.deepEqual(result.body.data.skills.map(({id})=>id), ['mobile-native','emil-design-eng']);
  assert.equal(result.body.data.actionAuthorized,false);
  const bundled = await request({env:{VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_DESIGN_INTELLIGENCE:'advice-v1'})}});
  assert.equal(bundled.status,200);
});
test('advice requires authentication, founder access and commissioning', async () => {
  assert.equal((await request({session:null})).status,401);
  assert.equal((await request({session:{email:'staff@example.test'}})).status,403);
  assert.equal((await request({env:{}})).status,409);
});
test('advice requires same-origin JSON with a bounded task', async () => {
  assert.equal((await request({headers:{origin:'https://other.test'}})).status,403);
  assert.equal((await request({headers:{origin:'https://local.test'}})).status,415);
  assert.equal((await request({body:{task:'a'.repeat(4001)}})).status,422);
  assert.equal((await request({body:{task:'UI design',action:'deploy'}})).status,422);
});

test('the Factory JARVIS client uses the same-origin route only for explicit design requests', async () => {
  const {requestFactoryDesignGuidance}=await import('../factory-command-v5-jarvis-ui.mjs');
  const fetcher=async (url,options)=>{
    assert.equal(url,'/api/design-guidance');
    assert.equal(options.credentials,'same-origin');
    assert.deepEqual(JSON.parse(options.body),{task:'Factory Digital Twin UI: mobile layout'});
    return {ok:true,json:async()=>({data:{actionAuthorized:false,skills:[{guidance:'Check a narrow viewport.'}]}})};
  };
  assert.equal(await requestFactoryDesignGuidance('Design guidance: mobile layout',{fetcher}),'Design guidance. Check a narrow viewport.');
  assert.equal(await requestFactoryDesignGuidance('Start autoclave',{fetcher:()=>assert.fail('unexpected request')}),null);
  assert.equal(await requestFactoryDesignGuidance('Design guidance: layout',{fetcher:async()=>({ok:false})}),'Factory design guidance is unavailable.');
});
