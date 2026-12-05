const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});const errors=[],checks=[],receipts=[];
 try{const page=await browser.newPage({viewport:{width:1280,height:1000}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:18088');await page.getByRole('button',{name:'Connect local account',exact:true}).click();
 await page.getByText('99 / 100',{exact:true}).waitFor();checks.push('Connected browser to local chain and bytecode; 99 real prefill transactions visible');
 const winner=await page.locator('#fixtureWinner').innerText();await page.locator('#choice').selectOption(winner);
 await page.getByRole('button',{name:'Place bet',exact:true}).click();await page.getByText('100 / 100',{exact:true}).waitFor();
 receipts.push(await page.evaluate(()=>window.lastReceipt));checks.push('100th bet submitted through browser with native test ETH');
 await page.screenshot({path:path.join(root,'evidence/evm-browser-100.png'),fullPage:true});
 await page.getByRole('button',{name:'Request oracle result',exact:true}).click();await page.getByRole('button',{name:'Simulate oracle callback',exact:true}).waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#callback').disabled);receipts.push(await page.evaluate(()=>window.lastReceipt));checks.push('Oracle request confirmed on local EVM');
 await page.getByRole('button',{name:'Simulate oracle callback',exact:true}).click();await page.getByText('0 / 100',{exact:true}).waitFor();
 receipts.push(await page.evaluate(()=>window.lastReceipt));checks.push('Authorized mock callback settles round and advances to round 2');
 const claimable=await page.locator('#claimable').innerText();if(Number(claimable)<=0)throw Error('Missing prize entitlement');checks.push('Nonzero native test ETH claim entitlement displayed');
 await page.getByRole('button',{name:'Claim prize or refund',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#claimable').textContent==='0.0');
 receipts.push(await page.evaluate(()=>window.lastReceipt));checks.push('Prize claimed through browser with successful receipt');
 await page.screenshot({path:path.join(root,'evidence/evm-browser-claimed.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile horizontal overflow');
 await page.screenshot({path:path.join(root,'evidence/evm-browser-mobile.png'),fullPage:true});checks.push('Mobile width 390px has no horizontal overflow');
 if(errors.length)throw Error(errors.join('\n'));checks.push('No browser JavaScript errors');
 if(receipts.some(r=>r.status!==1))throw Error('Unsuccessful receipt');
 const config=await(await page.request.get('http://127.0.0.1:18088/config.json')).json();
 fs.writeFileSync(path.join(root,'evidence/evm-browser-check.json'),JSON.stringify({timestamp:new Date().toISOString(),network:config.mode,chainId:31337,contract:config.address,checks,claimableBeforeClaimETH:claimable,receipts,pageErrors:errors},null,2));
 console.log(checks.length+' browser checks passed; '+receipts.length+' EVM receipts recorded.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
