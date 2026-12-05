const {test}=require('node:test');const assert=require('node:assert/strict');
const {Harness}=require('./harness.cjs');const {hash}=require('../chaincode/lib/casino');
const secret='ab'.repeat(32),winner=Number(BigInt('0x'+hash(secret+':1'))%10n)+1;
async function setup(){const h=new Harness();await h.invoke('admin','InitGame');
  const oracle=await h.invoke('oracle','GetIdentity');await h.invoke('admin','OpenRound',[oracle,hash(secret)]);return h;}
test('CA attribute gates initialization; config cannot be overwritten',async()=>{
  const h=new Harness();await assert.rejects(h.invoke('evil','InitGame'),/Bootstrap/);
  await h.invoke('admin','InitGame');await assert.rejects(h.invoke('admin','InitGame'),/Already/);});
test('minting requires admin and positive safe integers',async()=>{const h=await setup();const p=await h.player('p');
  await assert.rejects(h.invoke('p','Credit',[p,'10']),/Administrator/);
  await assert.rejects(h.invoke('admin','Credit',[p,'-1']),/integer/);
  await assert.rejects(h.invoke('admin','Credit',[p,'9007199254740993']),/range/);});
test('invalid number, stake, balance, duplicate and missing round are rejected atomically',async()=>{
  const h=await setup();await h.player('p');
  for(const args of [['1','0','10'],['1','11','10'],['1','1','9'],['1','1','1001'],['9','1','10']])
    await assert.rejects(h.invoke('p','Bet',args));
  assert.equal(await h.invoke('p','GetBalance'),'1000');await h.invoke('p','Bet',['1','1','10']);
  await assert.rejects(h.invoke('p','Bet',['1','2','10']),/One bet/);
  assert.equal(JSON.parse(await h.invoke('p','GetRound',['1'])).count,1);});
test('full 100-player round preserves funds, equal shares and deterministic remainder',async()=>{
  const h=await setup();let pot=0;const winners=[];
  await assert.rejects(h.invoke('oracle','Reveal',['1',secret]),/100 bets/);
  for(let i=0;i<100;i++){await h.player('p'+i);const n=i<3?winner:(winner%10+1),a=i===99?11:10;
    if(i<3)winners.push('p'+i);pot+=a;await h.invoke('p'+i,'Bet',['1',String(n),String(a)]);}
  await h.player('overflow');await assert.rejects(h.invoke('overflow','Bet',['1','1','10']),/closed/);
  await assert.rejects(h.invoke('p0','Reveal',['1',secret]),/oracle/);
  await assert.rejects(h.invoke('oracle','Reveal',['1','cd'.repeat(32)]),/mismatch/);
  const r=JSON.parse(await h.invoke('oracle','Reveal',['1',secret]));assert.equal(r.pot,1001);assert.equal(r.winner,winner);
  await assert.rejects(h.invoke('p99','Claim',['1']),/Not a winner/);
  const payouts=[];for(const p of winners)payouts.push(Number(await h.invoke(p,'Claim',['1'])));
  assert.deepEqual(payouts,[335,333,333]);assert.equal(payouts.reduce((a,b)=>a+b,0),pot);
  await assert.rejects(h.invoke('p0','Claim',['1']),/No claim/);
  assert.equal(JSON.parse(await h.invoke('p0','GetRound',['1'])).escrow,0);
  let balances=0;for(let i=0;i<100;i++)balances+=Number(await h.invoke('p'+i,'GetBalance'));
  assert.equal(balances,100000);});
test('no-winner round refunds exact original stakes',async()=>{const h=await setup();
  for(let i=0;i<100;i++){await h.player('p'+i);await h.invoke('p'+i,'Bet',['1',String(winner%10+1),'10']);}
  assert.equal(JSON.parse(await h.invoke('oracle','Reveal',['1',secret])).refunds,true);
  for(let i=0;i<100;i++)assert.equal(await h.invoke('p'+i,'Claim',['1']),'10');
  assert.equal(JSON.parse(await h.invoke('p0','GetRound',['1'])).escrow,0);});
test('timeout refunds incomplete rounds and closes betting/reveal',async()=>{const h=await setup();await h.player('p');
  await h.invoke('p','Bet',['1','1','10']);await assert.rejects(h.invoke('p','RefundExpired',['1']),/Not expired/);
  h.now+=604800;await assert.rejects(h.invoke('p','Bet',['1','2','10']),/expired/);
  await h.invoke('p','RefundExpired',['1']);assert.equal(await h.invoke('p','Claim',['1']),'10');
  const oid=await h.invoke('oracle','GetIdentity');await h.invoke('admin','OpenRound',[oid,hash('ef'.repeat(32))]);
  await h.invoke('p','Bet',['2','2','10']);assert.equal(JSON.parse(await h.invoke('p','GetRound',['2'])).count,1);});
test('same proposal and state produce identical results and bytes on three simulated endorsers',async()=>{
  const h=await setup();await h.player('p');const replicas=Array.from({length:3},()=>{const r=new Harness();r.state=new Map(h.state);return r;});
  const outputs=await Promise.all(replicas.map(r=>r.invoke('p','Bet',['1','8','10'])));
  assert.equal(new Set(outputs).size,1);assert.deepEqual([...replicas[0].state],[...replicas[2].state]);});
