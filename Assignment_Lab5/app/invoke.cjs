const {ibmAdapter,oracleAdapter}=require('./adapters.cjs');
(async()=>{const [target,name,...args]=process.argv.slice(2);
  if(!['ibm','oracle'].includes(target)||!name)throw Error('Usage: node app/invoke.cjs ibm|oracle Function arg...');
  const client=target==='ibm'?await ibmAdapter():oracleAdapter();
  try{console.log(JSON.stringify(await client.call(name,args),null,2));}finally{client.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
