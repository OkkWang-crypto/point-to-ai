import {createServer} from 'node:http';
import {readFileSync, mkdirSync, copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {launchExtension,setActionActive} from './chrome-test.mjs';
const output='evals/v2/results/store';
mkdirSync(output,{recursive:true});
const extension=resolve('Point-to-AI-V2.0-Chrome');
copyFileSync(extension+'/icons/icon-128.png',output+'/icon-128.png');
const fixture=readFileSync('evals/v2/host.html','utf8').replace('id="demoPage"','id="workspace"').replace('id="pageWrap"','id="client"');
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.end(fixture.replace('</head>','<style>.app{padding-inline:78px 412px;grid-template-columns:minmax(0,1fr)}.page{padding-inline:16px}.stats>.card{padding-inline:12px}.page .topbar{flex-direction:column;align-items:start}</style></head>'));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const {context,worker,id,cdp}=await launchExtension(extension,{viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});
const page=context.pages()[0]||await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(9000);
const $=s=>page.locator('reviewlayer-root').locator(s);
const snap=async name=>{
 await page.mouse.move(446,27);await page.waitForTimeout(450);
 const pic=await page.screenshot({path:output+'/'+name+'.png'});
 assert.deepEqual([pic.readUInt32BE(16),pic.readUInt32BE(20)],[1280,800]);console.log('PASS',name);
};
try{
 await worker.evaluate(()=>chrome.storage.local.set({'point-to-ai:first-use:v1':'done','point-to-ai:language':'zh-CN'}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/workspace');
 await setActionActive(cdp,worker,id,page,true);
 await $('#ptaiEnterMeasure').click();
 await $('#pt57Panel [data-issue]').first().waitFor({timeout:20000});
 await page.waitForTimeout(3200);
 const card=await page.locator('[data-label="进行中卡片"]').boundingBox();
 await page.mouse.move(card.x-2,card.y-2);await page.mouse.down();
 await page.mouse.move(card.x+card.width+2,card.y+card.height+2,{steps:8});await page.mouse.up();
 await $('#ptaiSelectionAudit').waitFor();await snap('01-select');
 await $('#ptaiSelectionAudit').click();
 await $('#pt57Panel [data-issue]').first().waitFor();
 await $('#pt57Panel [data-scope=page]').click();
 const issue=$('#pt57Panel [data-issue]').filter({hasText:'最小高度'}).first();
 await issue.locator('[data-recommended]').first().click();await snap('02-review');
 await $('#pt57Panel [data-act=add-opinion]').click();
 await $('#pt63Tabs [data-tab=opinions]').click();await $('#globalAdd').click();
 await $('#note').fill('统计卡的标题和数字左对齐，保留各卡片的状态色。');
 await $('#saveBtn').click();await $('#reviewList .review-card').nth(1).waitFor();
 await snap('03-feedback');
 assert.deepEqual(errors,[]);
}finally{await context.close();server.close()}
