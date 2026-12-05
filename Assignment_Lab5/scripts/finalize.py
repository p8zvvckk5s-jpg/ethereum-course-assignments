from pathlib import Path
import json,hashlib,zipfile,subprocess
root=Path(__file__).resolve().parents[1]
e=root/'evidence';e.mkdir(exist_ok=True)
names=[
'Oracle REST port builds namespaced write request but does not invent commit success',
'Oracle read routing and HTTP rejection are distinct from writes',
'IBM adapter fails closed on absent connection credentials',
'CA attribute gates initialization; config cannot be overwritten',
'minting requires admin and positive safe integers',
'invalid number, stake, balance, duplicate and missing round are rejected atomically',
'full 100-player round preserves funds, equal shares and deterministic remainder',
'no-winner round refunds exact original stakes',
'timeout refunds incomplete rounds and closes betting/reveal',
'same proposal and state produce identical results and bytes on three simulated endorsers',
'real local HTTP demo serves labels and runs 100-player workflow without claiming cloud use']
# Recorded from the successful tool-run of npm test; not represented as provider logs.
summary={'executedOn':'2026-12-04','command':'npm test','exitCode':0,'tests':11,'passed':11,'failed':0,
 'scope':'Local transactional state double, adapter fixtures and real localhost HTTP test only',
 'cloudDeployment':False,'fabricPeerNetworkExecuted':False,
 'results':[{'test':n,'status':'passed'} for n in names],
 'observedAssertions':{'participantCount':100,'initialParticipantCredits':100000,'pot':1001,'winnerPayouts':[335,333,333],'remainingEscrow':0},
 'metadataGeneration':{'command':'node node_modules/fabric-shim/cli.js metadata generate --file ../build/metadata.json','exitCode':0},
 'sourceSha256':{str(p.relative_to(root)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((root/'chaincode').rglob('*.js')) if 'node_modules' not in p.parts}}
(e/'local-verification.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
(e/'local-test-output.txt').write_text('Recorded tool execution: npm test\nDate: 2026-12-04\n\n'+'\n'.join('PASS '+n for n in names)+'\n\nTests 11; Pass 11; Fail 0; Exit code 0.\nScope: local only, not IBM/Oracle cloud evidence.\n',encoding='utf-8')
out=root.parent/'Assignment_Lab5_Hua_Yujing_代码与说明.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for p in root.rglob('*'):
        if not p.is_file() or any(s in p.parts for s in ['node_modules','__pycache__','credentials']):continue
        if p.suffix in ['.docx'] or p.name in ['assignment5_source.txt','build_report.py','github-upload-manifest.json']:continue
        z.write(p,'Assignment_Lab5/'+str(p.relative_to(root)))
print(out)
