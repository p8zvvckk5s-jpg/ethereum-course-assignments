import fs from 'node:fs';import path from 'node:path';import solc from 'solc';
const root=path.resolve(import.meta.dirname,'..');
fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
const input={language:'Solidity',sources:{'Casino.sol':{content:fs.readFileSync(path.join(root,'contracts/Casino.sol'),'utf8')},
  'oraclizeAPI_0.4.sol':{content:fs.readFileSync(path.join(root,'test/MockOraclize.sol'),'utf8')}},
  settings:{optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const output=JSON.parse(solc.compileStandardWrapper(JSON.stringify(input)));
if(output.errors?.some(e=>e.severity==='error'))throw Error(output.errors.map(e=>e.formattedMessage).join('\n'));
const c=output.contracts['Casino.sol'].Casino;
const artifact={contractName:'Casino',compiler:solc.version(),mode:'LOCAL EVM ONLY - MOCK ORACLE',abi:c.abi,
  bytecode:'0x'+c.evm.bytecode.object,runtimeBytecode:'0x'+c.evm.deployedBytecode.object};
fs.writeFileSync(path.join(root,'artifacts/Casino.local.json'),JSON.stringify(artifact,null,2));
console.log('Compiled local EVM artifact with '+artifact.compiler+'; mock oracle, not for public deployment.');
export default artifact;
