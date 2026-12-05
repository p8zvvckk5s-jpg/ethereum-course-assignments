import fs from 'node:fs';import path from 'node:path';import http from 'node:http';
import ganache from 'ganache';import {JsonRpcProvider,ContractFactory,parseEther} from 'ethers';
import artifact from './compile.mjs';
const root=path.resolve(import.meta.dirname,'../..'),evm=path.join(root,'evm');
const rpcPort=Number(process.env.EVM_RPC_PORT||18547),webPort=Number(process.env.EVM_WEB_PORT||18088);
const chain=ganache.server({logging:{quiet:true},chain:{chainId:31337},wallet:{totalAccounts:105,defaultBalance:100}});
await chain.listen(rpcPort,'127.0.0.1');
const provider=new JsonRpcProvider('http://127.0.0.1:'+rpcPort);provider.pollingInterval=10;
const contract=await new ContractFactory(artifact.abi,artifact.bytecode,await provider.getSigner(0)).deploy(parseEther('0.001'),100);
const deployment=await contract.deploymentTransaction().wait();await contract.waitForDeployment();
const receipts=[];
for(let i=0;i<99;i++){
  const r=await(await contract.connect(await provider.getSigner(i)).bet(i%10+1,{value:parseEther('0.001'),gasLimit:350000})).wait();
  receipts.push({hash:r.hash,blockNumber:r.blockNumber,status:r.status,gasUsed:r.gasUsed.toString()});
}
const config={chainId:31337,mode:'LOCAL EVM - MOCK ORACLE',address:await contract.getAddress(),rpcUrl:'http://127.0.0.1:'+rpcPort,
  abi:artifact.abi,callbackResult:'local-demo-result',studentIndex:99};
fs.mkdirSync(path.join(root,'evidence'),{recursive:true});
fs.writeFileSync(path.join(root,'evidence/evm-deployment.json'),JSON.stringify({timestamp:new Date().toISOString(),network:config.mode,
  chainId:31337,contract:config.address,compiler:artifact.compiler,minimumBetWei:parseEther('0.001').toString(),roundSize:100,
  transactionHash:deployment.hash,blockNumber:deployment.blockNumber,status:deployment.status,prefillBets:99,prefillTransactions:receipts,
  limits:'Real EVM bytecode executed on local Ganache. Oracle callback/proofs are mocked. Not a cloud, Sepolia, mainnet or Fabric deployment.'},null,2));
const routes={'/':path.join(evm,'public/index.html'),'/ethers.js':path.join(root,'node_modules/ethers/dist/ethers.umd.min.js')};
const web=http.createServer((req,res)=>{
  if(req.url==='/config.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(config));}
  const file=routes[req.url];if(!file){res.writeHead(404);return res.end('Not found');}
  res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':'text/html;charset=utf-8');res.end(fs.readFileSync(file));
}).listen(webPort,'127.0.0.1',()=>console.log('EVM_READY http://127.0.0.1:'+webPort));
async function close(){await new Promise(r=>web.close(r));provider.destroy();await chain.close();}
process.on('SIGINT',()=>close().finally(()=>process.exit()));process.on('SIGTERM',()=>close().finally(()=>process.exit()));
