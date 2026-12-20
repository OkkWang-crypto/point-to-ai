import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const html=resolve('Point-to-AI-V086.html'),temp=mkdtempSync(join(tmpdir(),'pt86-offline-'));
const solo=join(temp,basename(html)),dir=resolve(process.env.PTAI_REPORT_DIR||'evals/v086/results');
copyFileSync(html,solo);mkdirSync(dir,{recursive:true});
const url=pathToFileURL(solo).href;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:852},reducedMotion:'reduce',locale:'zh-CN',offline:true});
page.setDefaultTimeout(7500);
const results={chrome:browser.version(),sha256:createHash('sha256').update(readFileSync(html)).digest('hex'),errors:[],requests:[],passed:[],layout:{},assets:{},viewports:[]};
page.on('pageerror',e=>results.errors.push(String(e)));
page.on('request',r=>{if(/^(https?|file):/.test(r.url())&&r.url().split('#')[0]!==url)results.requests.push(r.url().slice(0,180))});
const side=page.locator('reviewlayer-root #side'),panel=side.locator('#pt57Panel');
const first=s=>panel.locator(s).first(),click=s=>first(s).click();
const ready=()=>first('article[data-issue]').waitFor({timeout:30000});
const review=()=>page.evaluate(()=>PointToAIV086.getReviewState());
const pass=s=>{results.passed.push(s);console.log('PASS',s)};
const geometry={
 '#side':[0,0,400,836],'.side-head h2':[16,20,115,28],'#modeHint':[271,23,32,20],
 '#modeToggle':[311,21,44,24],'#sidebarToggle':[362,1,37,67],'#pt63Tabs':[1,69,398,36],
 '#count':[128,77,24,20],'#pt57Panel':[1,105,398,730],'.p62scope':[17,121,314,36],
 '[data-scope=page]':[19,123,155,32],'[data-act=run]':[347,121,36,36],'[data-attr=all]':[17,173,78,28],
 '.p61summary':[17,253,366,20],'.p70auditCategory h3':[17,285,366,24],'.p70card':[16,313,366,77],
 '.p70cardTitle':[66,321,null,20],'.p70cardCount':[130,323,18,16],'.p70cardLocateAction':[349,323,16,16],
 '[data-choice=""]':[24,350,54,32],'[data-choice="120px"]':[82,350,72,32],'[data-choice="116px"]':[158,350,72,32],
 '.p67stepper':[234,350,140,32],'[data-step="-1"]':[238,354,24,24],'[data-step="1"]':[346,354,24,24],
 '#pt57Panel>.foot':[1,759,398,77],'[data-act=add-opinion]':[17,776,175,40],'[data-act=recommend]':[208,776,175,40]
};
const icons={
 surface:['#side','::before',400,767.5],fold:['#sidebarToggle','::after',37,67],
 switch:['#modeToggle .rl-mode-paint-on',null,49,34],refresh:['[data-act=run]','::after',32,32],
 chevron:['[data-toggle-category]','::after',13.5,7.5],locate:['.p70cardLocateAction','::after',17.5,17.5],
 minus:['[data-step="-1"]','::after',13.5,1.5],plus:['[data-step="1"]','::after',14.3,14.3],
 spark:['[data-choice][data-recommended]','::before',12,12],star:['[data-act=recommend]','::after',20,20],
 delete:['[data-act=clear]','::before',15,16]
};
try{
 await page.goto(url,{timeout:30000});await ready();await page.mouse.move(10,675);await page.waitForTimeout(360);
 results.layout=await side.evaluate((s,geometry)=>{
  const r=s.getBoundingClientRect(),data={};
  for(const [key,wanted] of Object.entries(geometry)){
   const a=(key==='#side'?s:s.querySelector(key)).getBoundingClientRect();
   const value=[a.x-r.x,a.y-r.y,a.width,a.height];
   data[key]={value,wanted,delta:Math.max(...value.map((v,i)=>wanted[i]==null?0:Math.abs(v-wanted[i])))};
  }
  return data;
 },geometry);
 const diff=Object.entries(results.layout).filter(([k,v])=>v.delta>1);
 assert.deepEqual(diff,[]);pass('27 desktop bounds');
 results.assets=await side.evaluate(async(s,icons)=>{
  const checks={};
  for(const [name,[selector,pseudo,w,h]] of Object.entries(icons)){
   const e=selector==='#side'?s:s.querySelector(selector);
   const css=getComputedStyle(e,pseudo);
   const src=getComputedStyle(s).getPropertyValue('--pt86-'+name).match(/url\("(blob:[^"]+)"\)/)?.[1];
   if(!src)throw Error(name+' has no local URL');
   const img=new Image();img.src=src;await img.decode();
   const applied=(name==='surface'?css.borderImageSource:css.backgroundImage).includes(src);
   checks[name]={applied,decoded:[img.naturalWidth,img.naturalHeight],expected:[w,h],box:[css.width,css.height],visible:css.visibility==='visible'&&css.display!=='none'&&parseFloat(css.width)>0&&parseFloat(css.height)>0};
  }
  return checks;
 },icons);
 for(const [name,a] of Object.entries(results.assets))assert(a.applied&&a.visible&&a.decoded.every((x,i)=>Math.abs(x-a.expected[i])<=1),name+' '+JSON.stringify(a));
 assert.deepEqual(results.requests,[]);pass('11 SVGs offline');
 assert.match(await first('.p70cardValues').innerText(),/118 px/);
 assert(await first('[data-act=add-opinion]').isDisabled());
 const cat='[data-toggle-category=size]';
 await click(cat);assert.equal(await first(cat).getAttribute('aria-expanded'),'false');
 await click(cat);assert.equal(await first(cat).getAttribute('aria-expanded'),'true');
 await click('[data-act=more-properties]');assert(await first('#pt73ExtraProperties').isVisible());
 await click('[data-act=more-properties]');assert(await first('#pt73ExtraProperties').isHidden());pass('category and property filters');
 await click('[data-attr=padding]');
 const pair=first('article[data-issue][data-compound]'),id=await pair.getAttribute('data-issue');
 assert.equal(await pair.locator('[data-direction-toggle]').getAttribute('aria-expanded'),'false');
 await pair.locator('[data-custom]').first().fill('8');
 await pair.locator('[data-direction-toggle]').click();
 const children=pair.locator('[data-direction-input]');
 assert.deepEqual(await children.evaluateAll(nodes=>nodes.map(n=>n.value)),['8','8']);
 await children.nth(1).fill('16');
 results.parts=(await review()).groups.find(g=>g.id===Number(id)).parts;
 assert.deepEqual(results.parts.map(p=>[p.property,[...new Set(p.values)]]),[['padding-top',['8px']],['padding-bottom',['16px']]]);
 await side.screenshot({path:join(dir,'086-details.png')});pass('grouped edit and separate values');
 await click('[data-act=clear]');assert.equal((await review()).staged,0);
 await click('[data-attr=all]');await click('[data-act=recommend]');
 results.recommended=(await review()).staged;assert(results.recommended>0);
 await click('[data-act=clear]');assert.equal((await review()).staged,0);pass('recommend and clear');
 await click('[data-choice="120px"]');
 assert(await first('[data-act=add-opinion]').isEnabled());
 await click('[data-act=add-opinion]');
 results.saved=await page.evaluate(()=>ReviewLayerSession.handoff().requests.flatMap(r=>(r.atomicOperations||[]).map(o=>[o.property,o.after])));
 assert(results.saved.some(([p,v])=>p==='min-height'&&v==='120px'));
 assert(Number(await side.locator('#count').innerText())>0);
 await side.locator('[data-tab=opinions]').click();assert(await panel.isHidden());
 await side.locator('[data-tab=audit]').click();await ready();pass('submit, opinion count and tabs');
 await click('[data-act=run]');await ready();await page.waitForFunction(()=>!PointToAIV086.hasRunningAudit());
 results.refresh=await page.evaluate(()=>PointToAIV086.getAuditTaskState().status);
 assert((await review()).groups.length>0);
 await side.locator('#sidebarToggle').click();
 assert(await side.evaluate(x=>x.classList.contains('sidebar-collapsed')));
 await side.locator('#sidebarToggle').click();
 assert.equal(await side.getAttribute('data-pt63-tab'),'opinions');
 await side.locator('[data-tab=audit]').click();await ready();pass('refresh and collapse');
 await click('[data-scope=selected]');
 await page.waitForFunction(()=>PointToAIV086.getReviewState().scope==='selected'&&!PointToAIV086.hasRunningAudit());
 assert.equal(await first('[data-scope=selected]').getAttribute('aria-selected'),'true');
 await click('[data-scope=page]');
 await page.waitForFunction(()=>PointToAIV086.getReviewState().scope==='page'&&!PointToAIV086.hasRunningAudit());
 await ready();assert.equal(await first('[data-scope=page]').getAttribute('aria-selected'),'true');
 pass('selection and page scopes');
 await page.mouse.move(10,380);
 await page.locator('reviewlayer-root #rlToast[data-audit-feedback]').waitFor({state:'hidden',timeout:15000});
 for(const [width,height] of [[1100,740],[700,740],[620,660],[550,550],[1440,852]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(320);
  const check=await panel.evaluate(e=>{
   const s=e.closest('#side'),r=s.getBoundingClientRect();
   const row={width:r.width,height:r.height,overflow:[],inside:r.right<=innerWidth+1&&r.bottom<=innerHeight+1};
   for(const n of e.querySelectorAll('.head,.body,.foot,.p62choices,.p70card,.p70scopeLine,.p67filters')){
    if(n.scrollWidth>n.clientWidth+1)row.overflow.push([n.className,n.scrollWidth,n.clientWidth]);
   }
   return row;
  });
  results.viewports.push({...check,viewport:[width,height]});
  if(width===550||width===700)await side.screenshot({path:join(dir,'086-width-'+width+'.png')});
 }
 assert(results.viewports.every(row=>row.inside&&!row.overflow.length),JSON.stringify(results.viewports).slice(0,900));pass('viewport changes');
 assert.deepEqual(results.errors,[]);assert.deepEqual(results.requests,[]);pass('no errors or external requests');
}catch(e){
 results.failed=e.stack;console.error(e.stack.slice(0,1100));
 await page.screenshot({path:join(temp,'failure.png')}).catch(()=>{});
 console.error(temp);process.exitCode=1;
}finally{
 writeFileSync(join(dir,'verification.json'),JSON.stringify(results,null,2));await browser.close();
}
