const {test}=require('node:test');const assert=require('node:assert/strict');const {spawn}=require('node:child_process');
test('real local HTTP demo serves labels and runs 100-player workflow without claiming cloud use',async()=>{
  const port=18055,child=spawn(process.execPath,['app/server.cjs'],{cwd:require('node:path').join(__dirname,'..'),env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
  try{
    await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Server startup timeout')),10000);
      child.once('error',reject);child.stdout.on('data',()=>{clearTimeout(t);resolve();});});
    const base='http://127.0.0.1:'+port;const html=await(await fetch(base)).text();assert.match(html,/LOCAL MOCK ONLY/);
    async function post(action,other={}){const r=await fetch(base+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...other})});return{ok:r.ok,body:await r.json()};}
    assert.equal((await post('view')).body.balance,'1000');
    assert.equal((await post('bet',{number:7,amount:10})).body.round.count,1);
    assert.equal((await post('bet',{number:7,amount:10})).ok,false);
    assert.equal((await post('fill')).body.round.count,100);
    assert.equal((await post('reveal')).body.round.status,'SETTLED');
    assert.match((await post('view')).body.mode,/NOT IBM OR ORACLE/);
    assert.equal((await post('arbitrary-admin-method')).ok,false);
    assert.equal((await post('reset')).body.round.count,0);
  }finally{child.kill();}
});
