import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {launchExtension,setActionActive,sleep} from './chrome-test.mjs';
const extension=resolve(process.argv[2]||'Point-to-AI-V2.0-Chrome');
const fixture=readFileSync(resolve('evals/v2/host.html'),'utf8')
 .replace('id="demoPage"','id="clientWorkspace"').replace('id="pageWrap"','id="clientPage"');
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 res.setHeader('Content-Security-Policy',"script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:");
 res.end(fixture);
});
await new Promise(resolveServer=>server.listen(0,'127.0.0.1',resolveServer));
const origin='http://127.0.0.1:'+server.address().port;
const {context:chrome,cdp,id,worker}=await launchExtension(extension,{reducedMotion:'reduce',acceptDownloads:true});
const errors=[];
try{
 const page=chrome.pages()[0]||await chrome.newPage();
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',event=>{if(event.type()==='error')console.log('page console',event.text().slice(0,500));});
 page.setDefaultTimeout(6000);await page.goto(origin+'/main');
 assert.equal(await page.locator('reviewlayer-root').count(),0);
 const initial=await setActionActive(cdp,worker,id,page,true);
 assert.equal(initial.active,true);
 await page.locator('#pt92Guide .g-skip').click({timeout:8000});
 console.log("TOUR",await page.locator('#ptaiV026Rail').evaluate(e=>e.dataset.optics));
 // Test evaluation stays in the isolated world, like production toolbar actions.
 const execute=async(tab, name, value)=>{
  const tabId=await worker.evaluate(async url=>(await chrome.tabs.query({})).find(entry=>entry.url===url)?.id,tab.url());
  const [response]=await worker.evaluate(({tabId,name,value})=>chrome.scripting.executeScript({target:{tabId},
   func:async (name,value)=>{
    if(name==='status')return {service:ReviewLayerSession.getStatus(),ruler:PointToAIRulerDemo.getUIState().active,version:PointToAIV2.version};
    if(name==='selection'){
     const shadow=document.querySelector('reviewlayer-root').shadowRoot;
     const inspect=id=>{
      const el=shadow.getElementById(id);
      return {bounds:el.getBoundingClientRect().toJSON(),display:getComputedStyle(el).display};
     };
     return {selected:PointToAIRulerDemo.getSelectedElements().map(el=>el.dataset.label||el.tagName),hit:inspect('ptaiV026Hit'),rail:inspect('ptaiV026Rail')};
    }
    if(name==='scope'){
     const panel=PointToAIV070.getReviewState();
     return {scope:panel.scope,items:panel.groups.length,groups:panel.groups.map(group=>group.label),
      status:document.querySelector('reviewlayer-root').shadowRoot.getElementById('pt57Panel').innerText.slice(0,1800),
      original:getComputedStyle(document.querySelector('[data-label="全部任务卡片"]')).minHeight};
    }
    if(name==='composer')return ReviewLayerSession.openComposerForElements([document.querySelector(value)]);
    if(name==='handoff'){
     const bundle=ReviewLayerSession.handoff();
     const snapshot=new DOMParser().parseFromString(bundle.html,'text/html');
     return {requests:bundle.requests.map(item=>({scope:item.scope,text:item.request,view:item.view,
      changes:item.atomicOperations?.map(op=>({selector:op.target.selector,unique:snapshot.querySelectorAll(op.target.selector).length}))||[]})),version:PointToAIV2.version};
    }
    if(name==='show')return ReviewLayerSession.setActive(Boolean(value));
   },args:[name,value]}),{tabId,name,value:value??null});
  return response.result;
 };
 const root=page.locator('reviewlayer-root');
 const panel=root.locator('#pt57Panel');
 const published=await execute(page,'status');
 assert.equal(published.version,'2.0');
 assert.equal(published.ruler,false);
 assert.equal(await page.locator('#demoPage').count(),0);
 assert.equal(await page.locator('#pageWrap').count(),0);
 assert.equal(await root.locator('#pointAiLanguageBar').count(),0);
 assert.equal(await page.locator('#pointAiLanguageBar').count(),0);
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
 console.log('PASS Chrome MV3 install and activation on an ordinary page, no language overlay');

 const popup=await chrome.newPage();
 await popup.setViewportSize({width:304,height:600});
 await popup.goto('chrome-extension://'+id+'/popup.html');
 assert.equal(await popup.locator('input[name="language"]').count(),9);
 for(const code of ['en','zh-TW','ja','ko','de','fr','es','pt-BR','zh-CN']){
  await popup.locator('input[name=language][value="'+code+'"]').click({timeout:10000});
  await popup.waitForFunction(code=>document.documentElement.lang===code,code);
  assert.deepEqual(await popup.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[304,600],code);
  assert.equal(await popup.locator('#powerToggle').isDisabled(),true,'Extension URLs cannot receive the injected scripts');
  await root.evaluate((el,code)=>{
   if(!el.shadowRoot)throw new Error('Extension lost its shadow root.');
  },code);
  for(let i=0;i<60&&(await execute(page,'status')).service.language!==code;i++)await new Promise(resolve=>setTimeout(resolve,40));
  assert.equal((await execute(page,'status')).service.language,code);
  if(code==='en')assert.equal(await root.locator('#pt63Tabs [data-tab=audit]').textContent(),'Design review');
 }
 await popup.close();
 console.log('PASS released nine-language popup changes the already-open page live');

 await page.bringToFront();
 await root.locator('#ptaiEnterMeasure').click();
 assert.equal((await execute(page,'status')).ruler,true);
 const card=await page.locator('[data-label="进行中卡片"]').boundingBox();
 const at=await page.evaluate(({x,y})=>document.elementFromPoint(x-2,y-2)?.tagName,card);
 await page.mouse.move(card.x-2,card.y-2);
 await page.mouse.down();
 await page.mouse.move(card.x+card.width+2,card.y+card.height+2,{steps:7});
 await page.mouse.up();
 const selection=await execute(page,'selection');
 if(!selection.selected.length)console.log(JSON.stringify({card,at,selection,errors}));
 assert.ok(selection.selected.includes('进行中卡片'),JSON.stringify(selection));
 await root.locator('#ptaiSelectionAudit').click({timeout:5000});
 assert.equal((await execute(page,'scope')).scope,'selected');
 await panel.getByRole('tab',{name:'整个页面',exact:true}).click();
 console.log('PASS measurement selection opens the current-selection audit on the host page');
 const issue=panel.locator('article[data-issue]').filter({hasText:'最小高度'}).first();
 await issue.waitFor({state:'visible',timeout:5500}).catch(async error=>{console.log('audit diagnostic',JSON.stringify(await execute(page,'scope')));throw error;});
 const readMinHeights=()=>page.locator('[data-label]').evaluateAll(elements=>elements.map(element=>getComputedStyle(element).minHeight));
 const beforePreview=await readMinHeights();
 await issue.locator('[data-recommended]').first().click();
 assert.notDeepEqual(await readMinHeights(),beforePreview,'Choosing a recommendation did not update the host page');
 await panel.locator('[data-act=add-opinion]').click();
 await root.getByRole('tab',{name:'修改意见',exact:true}).click();
 assert.deepEqual(await execute(page,'composer','[data-review-id=rl-node-14]'),{ok:true,count:1});
 await root.locator('#note').fill('测试同一张卡片手写意见');
 await root.locator('#saveBtn').click();
 const mixed=await execute(page,'handoff');
 assert.ok(mixed.requests.some(item=>item.text==='测试同一张卡片手写意见'));
 assert.ok(mixed.requests.some(item=>item.changes.length>0&&item.changes.every(op=>op.unique===1)));
 console.log('PASS live preview plus audit and written opinions compile together with exact export locators');

 // V092 removed reference-library harvesting. Assert explicit changes only.
 const history=await chrome.newPage();
 await history.goto(origin+'/history');
 assert.equal((await setActionActive(cdp,worker,id,history,true)).active,true);
 assert.ok(!await history.locator('#pt92Guide').isVisible());
 assert.ok(!await worker.evaluate(async()=>Object.keys(await chrome.storage.local.get(null)).some(k=>k.includes('ptai-v053-reference:'))));
 const delivered=await execute(page,'handoff');
 assert.equal(delivered.requests.length,mixed.requests.length);
 await page.bringToFront();
 await page.waitForTimeout(450);
 console.log("OPTICS",await root.locator('#ptaiV026Rail').evaluate(e=>[e.dataset.optics,e.dataset.refractionPx]));
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
 assert.deepEqual(await history.evaluate(()=>Object.keys(localStorage)),[]);
 console.log('PASS no silent collection on other pages, original selections preserved');

 await page.reload();
 assert.equal((await setActionActive(cdp,worker,id,page,true)).active,true);
 const reloaded=await execute(page,'handoff');
 assert.equal(reloaded.requests.length,delivered.requests.length);
 const away=await execute(page,'show',false);
 assert.equal(away.active,false);
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('reviewlayer-root')).display==='none');
 const local=await chrome.newPage();
 local.on('pageerror',err=>errors.push(err.message));
 await local.goto(pathToFileURL(resolve('evals/v2/host.html')).href);
 assert.equal((await setActionActive(cdp,worker,id,local,true)).active,true);
 await local.locator('reviewlayer-root #side').waitFor({state:'visible'});
 assert.equal(await local.locator('reviewlayer-root #pointAiLanguageBar').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS reload, toolbar off switch, and local HTML activation');
}finally{
 await chrome.close();
 server.close();
}
