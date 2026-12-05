const {test}=require('node:test');const assert=require('node:assert/strict');const {oracleAdapter,ibmAdapter}=require('../app/adapters.cjs');
test('Oracle REST port builds namespaced write request but does not invent commit success',async()=>{
  let call;const adapter=oracleAdapter({ORACLE_REST_URL:'https://example.invalid',ORACLE_AUTHORIZATION:'Bearer fixture',ORACLE_ENROLLMENT:'player1'},
    async(url,opts)=>{call={url,body:JSON.parse(opts.body)};return{ok:true,json:async()=>({returnCode:'Success',result:{txid:'mock'}})};});
  const r=await adapter.call('Bet',['1','3','10']);assert.match(call.url,/\/transactions$/);
  assert.deepEqual(call.body.args,['Casino:Bet','1','3','10']);assert.equal(call.body.role,'player1');assert.equal(r.commitVerified,false);
});
test('Oracle read routing and HTTP rejection are distinct from writes',async()=>{
  let url;const env={ORACLE_REST_URL:'https://example.invalid',ORACLE_AUTHORIZATION:'Bearer fixture',ORACLE_ENROLLMENT:'player1'};
  const a=oracleAdapter(env,async(u)=>{url=u;return{ok:true,json:async()=>({})};});await a.call('GetBalance',[]);assert.match(url,/chaincode-queries$/);
  const b=oracleAdapter(env,async()=>({ok:false,status:403,json:async()=>({})}));await assert.rejects(b.call('Bet',[]),/403/);
  assert.throws(()=>oracleAdapter({...env,ORACLE_REST_URL:'http://example.invalid'}),/HTTPS/);
});
test('IBM adapter fails closed on absent connection credentials',async()=>{
  // Required config check is performed after loading installed SDK, not a cloud connection.
  await assert.rejects(ibmAdapter({}),/Missing FABRIC_ENDPOINT/);
});
