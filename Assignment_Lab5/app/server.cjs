// Local teaching UI. This process deliberately never loads cloud credentials.
const http=require('node:http');const fs=require('node:fs');const {Harness}=require('../test/harness.cjs');
const {hash}=require('../chaincode/lib/casino');let h,secret;let queue=Promise.resolve();
async function reset(){h=new Harness();secret='ab'.repeat(32);await h.invoke('admin','InitGame');
  const oid=await h.invoke('oracle','GetIdentity');await h.invoke('admin','OpenRound',[oid,hash(secret)]);
  await h.player('student');}
async function action(body){
  if(body.action==='reset')await reset();
  else if(body.action==='bet')await h.invoke('student','Bet',['1',String(body.number),String(body.amount)]);
  else if(body.action==='fill'){
    const r=JSON.parse(await h.invoke('student','GetRound',['1']));
    for(let i=r.count;i<100;i++){const p='synthetic-'+i;await h.player(p);await h.invoke(p,'Bet',['1',String(i%10+1),'10']);}
  }else if(body.action==='reveal')await h.invoke('oracle','Reveal',['1',secret]);
  else if(body.action==='claim')await h.invoke('student','Claim',['1']);
  else if(body.action!=='view')throw Error('Unknown action');
  return {mode:'LOCAL MOCK - NOT IBM OR ORACLE',balance:await h.invoke('student','GetBalance'),
    round:JSON.parse(await h.invoke('student','GetRound',['1'])),events:h.events.slice(-8)};
}
reset().then(()=>http.createServer(async(req,res)=>{
  try{
    if(req.method==='GET'&&req.url==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(fs.readFileSync(__dirname+'/index.html'));}
    if(req.method!=='POST'||req.url!=='/api') {res.writeHead(404);return res.end();}
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw Error('Request too large');}
    // Serial local operations prevent races in the in-memory demonstration.
    const op=queue.then(()=>action(JSON.parse(raw)));queue=op.catch(()=>{});
    const data=await op;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));
  }catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}));}
}).listen(Number(process.env.PORT||8055),'127.0.0.1',()=>console.log('Local mock only: http://127.0.0.1:'+(process.env.PORT||8055))));
