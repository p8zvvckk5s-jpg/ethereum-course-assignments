'use strict';
const fs=require('node:fs');const crypto=require('node:crypto');
const QUERIES=new Set(['GetRound','GetBalance','GetIdentity']);
async function ibmAdapter(env=process.env){
  const grpc=require('@grpc/grpc-js');const {connect,signers}=require('@hyperledger/fabric-gateway');
  for(const k of ['FABRIC_ENDPOINT','FABRIC_TLS_CERT','FABRIC_MSP_ID','FABRIC_IDENTITY_CERT','FABRIC_PRIVATE_KEY'])
    if(!env[k])throw Error('Missing '+k);
  const options=env.FABRIC_TLS_HOSTNAME?{'grpc.ssl_target_name_override':env.FABRIC_TLS_HOSTNAME}:{};
  const client=new grpc.Client(env.FABRIC_ENDPOINT,grpc.credentials.createSsl(fs.readFileSync(env.FABRIC_TLS_CERT)),options);
  const gateway=connect({client,identity:{mspId:env.FABRIC_MSP_ID,credentials:fs.readFileSync(env.FABRIC_IDENTITY_CERT)},
    signer:signers.newPrivateKeySigner(crypto.createPrivateKey(fs.readFileSync(env.FABRIC_PRIVATE_KEY))),
    evaluateOptions:()=>({deadline:Date.now()+30000}),endorseOptions:()=>({deadline:Date.now()+30000}),
    submitOptions:()=>({deadline:Date.now()+30000}),commitStatusOptions:()=>({deadline:Date.now()+60000})});
  const contract=gateway.getNetwork(env.FABRIC_CHANNEL||'casinochannel').getContract(env.FABRIC_CHAINCODE||'casino','Casino');
  return {async call(name,args){
    if(QUERIES.has(name)){const value=await contract.evaluateTransaction(name,...args);return {result:Buffer.from(value).toString(),committed:false};}
    const proposal=contract.newProposal(name,{arguments:args}),endorsed=await proposal.endorse(),submitted=await endorsed.submit();
    const status=await submitted.getStatus();if(!status.successful)throw Error('Commit invalid: '+status.code);
    return {result:Buffer.from(endorsed.getResult()).toString(),transactionId:submitted.getTransactionId(),committed:true};
  },close(){gateway.close();client.close();}};
}
function oracleAdapter(env=process.env,fetchImpl=fetch){
  for(const k of ['ORACLE_REST_URL','ORACLE_AUTHORIZATION','ORACLE_ENROLLMENT'])if(!env[k])throw Error('Missing '+k);
  const base=new URL(env.ORACLE_REST_URL);if(base.protocol!=='https:')throw Error('Oracle REST requires HTTPS');
  return {async call(name,args){
    const kind=QUERIES.has(name)?'chaincode-queries':'transactions';
    const url=env.ORACLE_REST_URL.replace(/\/$/,'')+'/restproxy/api/v2/channels/'+encodeURIComponent(env.ORACLE_CHANNEL||'casinochannel')+'/'+kind;
    const response=await fetchImpl(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:env.ORACLE_AUTHORIZATION},
      body:JSON.stringify({chaincode:env.ORACLE_CHAINCODE||'casino',args:['Casino:'+name,...args],role:env.ORACLE_ENROLLMENT,sync:true,timeout:60000}),
      signal:AbortSignal.timeout(65000)});
    // Preserve the provider response: HTTP success alone is not proof of VALID commit.
    const data=await response.json();if(!response.ok)throw Error('Oracle HTTP '+response.status);
    return {providerResponse:data,commitVerified:false,
      note:'Inspect returnCode, transaction ID and VALID commit using your instance REST version before recording deployment evidence.'};
  },close(){}};
}
module.exports={ibmAdapter,oracleAdapter,QUERIES};
