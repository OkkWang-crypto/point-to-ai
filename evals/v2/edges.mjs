import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {launchExtension,setActionActive} from './chrome-test.mjs';
const folder='evals/v2/results',path=resolve('Point-to-AI-V2.0-Chrome');
const host=readFileSync('evals/v2/host.html','utf8').replace('id="demoPage"','id="clientWorkspace"').replace('id="pageWrap"','id="clientPage"');
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 res.setHeader('Content-Security-Policy',"script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'");
 res.end(host);
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url='http://127.0.0.1:'+server.address().port+'/workspace#now';
const rows=[],errors=[],issues=[];
const pass=s=>{console.log('PASS',s);rows.push(s)};
const {context,worker,id,cdp}=await launchExtension(path,{viewport:{width:1280,height:800},reducedMotion:'reduce'});
const page=context.pages()[0]||await context.newPage();
page.setDefaultTimeout(7500);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(e.type()==='error'){issues.push(e.text().slice(0,120));console.log(issues.at(-1))}});
const $=s=>page.locator('reviewlayer-root').locator(s);
const wait=n=>page.waitForTimeout(n);
const shot=async name=>{await wait(200);await page.screenshot({path:folder+'/'+name+'.png'})};
const img=path+'/icons/icon-128.png';
let menu;
const send=async active=>await menu.evaluate(async({url,active})=>{
 const tabId=(await chrome.tabs.query({})).find(t=>t.url===url)?.id;
 return chrome.runtime.sendMessage({type:'point-to-ai:set-active',tabId,active})
},{url,active});
try{
 await page.goto(url);
 await page.evaluate(()=>{window.eventsSeen=[];for(const evt of ['keydown','click','mouseout','pointerout'])document.addEventListener(evt,e=>{if(e.target.id==='checkHost')eventsSeen.push(evt)});
 const b=document.createElement('button');b.id='checkHost';b.style.cssText='position:fixed;left:6px;top:14px;z-index:999999';b.textContent='Host';document.body.append(b)});
 const before=await page.evaluate(()=>[document.body.style.cssText,document.documentElement.style.cssText,document.body.className,document.documentElement.className]);
 await setActionActive(cdp,worker,id,page,true);
 menu=await context.newPage();
 await menu.goto('chrome-extension://'+id+'/popup.html');
 await page.bringToFront();
 await $('#pt92Guide .g-skip').click();
 assert.equal((await send(false)).active,false);
 await page.locator('#checkHost').click();await page.keyboard.press('a');await page.mouse.move(600,320);
 const seen=await page.evaluate(()=>eventsSeen);
 for(const e of ['click','keydown','mouseout','pointerout'])assert.ok(seen.includes(e),e);
 assert.deepEqual(await page.evaluate(()=>[document.body.style.cssText,document.documentElement.style.cssText,document.body.className,document.documentElement.className]),before);
 await page.evaluate(()=>document.getElementById('checkHost').remove());
 pass('Host click, keydown and hover exits delivered immediately when disabled. Host classes and inline styles unchanged.');
 for(let n=0;n<4;n++){
  const a=await Promise.all([send(true),send(false),send(true)]);
  assert.ok(a.every(r=>r.installed&&!r.unavailable));assert.equal(await page.locator('reviewlayer-root').count(),1);
 }
 assert.ok((await send(true)).active);
 pass('Rapid switching retains one root and a working session');
 await $('#pt63Tabs [data-tab=opinions]').click();
 await $('#globalAdd').click();await $('#note').fill('   ');assert.ok(await $('#saveBtn').isDisabled());
 const typed='保留此条草稿 💡 '+'longword'.repeat(90);
 await $('#note').fill(typed);
 await $('#note').evaluate(e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,isComposing:true,bubbles:true,composed:true})));
 assert.ok(await $('#composer.open').isVisible());
 const attempt=await send(false);assert.ok(attempt.pending);await $('#unsavedModal[open]').waitFor();
 await page.keyboard.press('Escape');assert.equal(await $('#note').inputValue(),typed);
 await $('#closeComposer').click();await $('#continueUnsaved').click();assert.equal(await $('#note').inputValue(),typed);
 pass('Empty and long input, IME, close with pending edits, Escape and resume');
 await $('#note').fill('列表顶部的按钮请统一高度，保留原来的文字和颜色。');
 const upload=$('#imageInput');
 for(const f of [{name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('abc')},{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad data')}]){
  await upload.setInputFiles(f);await wait(120);assert.equal(await $('#attachments .attachment').count(),0);
 }
 pass('Invalid file type and broken image rejected');
 await upload.setInputFiles(img);
 const thumb=$('#attachments .attachment img');
 await thumb.first().waitFor();await thumb.first().evaluate(i=>i.decode());
 await thumb.first().click();await $('#imagePreview[open] img').evaluate(i=>i.decode());
 await shot('image-preview');await $('#closeImagePreview').click();
 await $('#note').evaluate((el,bytes)=>{
  const x=new DataTransfer();x.items.add(new File([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],'paste.png',{type:'image/png'}));
  el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:x}));
 },readFileSync(img).toString('base64'));
 await thumb.nth(1).waitFor();await $('#attachments .attachment button').first().click();
 assert.equal(await thumb.count(),1);
 await $('#saveBtn').click();await $('#reviewList [data-edit]').first().waitFor({state:'attached'});await wait(340);
 pass('PNG upload, decode, preview, paste, remove and save on restricted host');
 await page.reload();await setActionActive(cdp,worker,id,page,true);
 assert.equal(await $('#pt92Guide').isVisible(),false);
 await $('#pt63Tabs [data-tab=opinions]').click();await $('#reviewList .review-card').first().hover();
 await $('#reviewList [data-edit]').first().click();await thumb.first().evaluate(i=>i.decode());assert.equal(await thumb.first().getAttribute('alt'),'paste.png');
 await $('#note').fill('discard me');await $('#closeComposer').click();await $('#discardUnsaved').click();
 await $('#reviewList .review-card').first().hover();await $('#reviewList [data-del]').first().click();await $('#confirmDelete').click();await $('#reviewList .review-card').waitFor({state:'hidden'});
 pass('Reload restores the saved image. Discard and confirmed deletion work.');
 assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
} catch(e){console.log('toast',await $('#rlToast').textContent({timeout:1200}).catch(()=>''));await shot('edges-failure');throw e}
finally{
 writeFileSync(folder+'/edges.json',JSON.stringify({rows,errors,issues},null,2));
 await context.close();server.close();
}
