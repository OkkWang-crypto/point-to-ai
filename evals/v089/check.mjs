import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const dir=resolve('evals/v089/results'),file=resolve('Point-to-AI-V089.html'),url=pathToFileURL(file).href;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:852},locale:'zh-CN',offline:true});
page.setDefaultTimeout(6000);
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),chrome:browser.version(),passed:[],checks:{},errors:[]};
page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)});
page.on('request',r=>{if(/^(https?|file):/.test(r.url())&&r.url().split('#')[0]!==url)report.errors.push(r.url())});
const $=q=>page.locator('reviewlayer-root '+q),rail=$('#ptaiV026Rail'),tip=$('#rlControlTooltip'),side=$('#side');
const panel=$('#pt57Panel'),op=$('#pt63Tabs [data-tab=opinions]'),cards=panel.locator('article[data-issue]'),first=cards.first();
const entry=$('#ptaiSelectionAudit'),measure=$('#ptaiEnterMeasure'),handle=$('#ptaiToolbarHandle'),restore=$('#ptaiToolbarRestore');
const wait=ms=>page.waitForTimeout(ms),path=n=>join(dir,n+'.png'),snap=async (el,n)=>el.screenshot({path:path(n)});
const rest=async()=>{await page.mouse.move(6,699);await wait(250)};
const pass=s=>{console.log('PASS',s);report.passed.push(s)};
const drag=async (x,y,x2,y2)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x2,y2,{steps:13});await page.mouse.up();await wait(230)};
const pressed=async b=>await b.getAttribute('aria-pressed')==='true';
const layers=rail.locator('[data-layer]');
const shape=async el=>el.evaluate(e=>{
 const s=getComputedStyle(e),a=getComputedStyle(e,'::after'),b=getComputedStyle(e,'::before');
 return {text:e.innerText,color:s.color,textColor:getComputedStyle(e.querySelector('span,input')||e).color,edge:s.borderTopColor,fill:s.backgroundImage.slice(0,123),box:[e.offsetWidth,e.offsetHeight],radius:s.borderRadius,size:s.fontSize,shadow:s.boxShadow,icon:[a.width,a.height],corner:[a.bottom,a.right],image:a.backgroundImage!=='none',star:b.backgroundImage!=='none',content:a.content,active:e.getAttribute('aria-pressed'),saved:e.hasAttribute('data-added')};
});
const selected=async (el,key)=>{
 await wait(200); // Read the settled colour after the panel's 140 ms transition.
 const a=await shape(el);report.checks[key]=a;
 assert.equal(a.edge,'rgb(41, 176, 144)',key);assert.equal(a.textColor,a.edge,key);
 assert.deepEqual(a.icon,['16px','10px']);assert.deepEqual(a.corner,['-1px','-1px']);
 assert(a.image&&a.content==='""');assert(!/[✓✔√]/.test(a.text));
};
const size=async (el,w,h)=>{const b=await el.boundingBox();assert.deepEqual([b.width,b.height],[w,h]);return b};
const action=key=>panel.locator('[data-act="'+key+'"]').first();
const inspectRail=async name=>{
 const positions=await rail.evaluate(el=>{
  const box=el.getBoundingClientRect();
  return [...el.querySelectorAll('[data-layer],#pt54Open,[data-action=refresh]')].map(e=>{
   const b=e.getBoundingClientRect(),s=getComputedStyle(e);
   return {name:e.dataset.layer||e.id||e.dataset.action,x:b.x-box.x,y:b.y-box.y,w:b.width,h:b.height,fill:s.backgroundColor,icon:getComputedStyle(e.firstElementChild).backgroundImage.includes('data:image/svg+xml'),title:e.dataset.rlTooltip};
  });
 });
 report.checks[name]=positions;
 assert.deepEqual(positions.map(p=>p.y),[83,119,155,191,227,263,299,356,392,428,464,517,553]);
 assert(positions.every(p=>p.icon&&p.x===8&&p.w===48&&p.h===32&&p.title));
};
async function marquee(nearTop=false){
 const box=await page.locator('[data-label="进行中卡片"]').first().boundingBox(),hit=await $('#ptaiV026Hit').boundingBox();
 const x=box.x-3,y=nearTop?hit.y+4:box.y-3;
 await drag(x,y,box.x+box.width+3,box.y+box.height+3);
 await entry.waitFor();
 const b=await entry.boundingBox(),s=await shape(entry);
 const selected=await page.evaluate(()=>PointToAIRulerDemo.getSelectedElements().map(e=>e.dataset.label));
 const key=nearTop?'selection-edge':'selection';
 report.checks[key]={box,hit,b,style:s,selected};
 await page.screenshot({path:path(key+'-page')});
 await page.screenshot({path:path(key),clip:{x:Math.max(0,Math.floor(Math.min(x,b.x)-32)),y:Math.max(0,Math.floor(Math.min(y,b.y)-22)),width:Math.ceil(Math.max(box.x+box.width,b.x+b.width)-Math.min(x,b.x)+64),height:Math.ceil(Math.max(box.y+box.height,b.y+b.height)-Math.min(y,b.y)+45)}});
 assert(selected.includes('进行中卡片'));assert.deepEqual(s.box,[164,40]);assert.equal(s.text,'立即审查');assert.equal(s.size,'16px');assert(s.shadow.includes('46, 96, 255'));assert.equal(s.radius,'22px');assert(s.fill.includes('linear-gradient'));assert(s.image);assert.deepEqual(s.icon,['20px','20px']);
 assert(b.x>=hit.x&&b.y>=hit.y&&b.x+b.width<=hit.x+hit.width&&b.y+b.height<=hit.y+hit.height);
 if(!nearTop)assert(b.y+b.height<=y);
 else assert(b.y>=box.y+box.height||b.x+b.width<=x||b.x>=box.x+box.width);
 const shared=report.checks.primary;
 for(const k of ['fill','icon','radius'])assert.deepEqual(s[k],shared[k],k);
}
try{
 await page.goto(url,{timeout:30000});await first.waitFor({timeout:30000});await rest();
 await $('#ptaiV026Rail[data-optics]').waitFor({timeout:15000});
 report.checks.optics=await rail.evaluate(el=>({material:el.dataset.optics,peak:+el.dataset.refractionPx,filter:getComputedStyle(el).backdropFilter}));
 assert.equal(report.checks.optics.material,'webgl2');assert(report.checks.optics.peak>5);
 assert.equal(await $('#pt88GlassEngine').count(),0);
 pass('WebGL2 calibration completed and renderer released');
 await page.screenshot({path:path('overview')});await snap(rail,'toolbar-default');await snap(side,'review');
 report.checks.primary=await shape(action('recommend'));
 const home=await size(rail,64,603);await inspectRail('default');assert.equal(await layers.count(),11);
 assert.equal(await rail.locator('.rail-name,.rail-measure-name,#ptaiToolbarCollapse').count(),0);
 for(const b of await layers.all())if(!await pressed(b))await b.click();
 await rest();await snap(rail,'toolbar-selected');await inspectRail('all');await size(rail,64,603);
 assert.deepEqual(report.checks.all.slice(0,7).map(p=>p.fill),['15, 131, 255','39, 228, 241','225, 45, 160','236, 122, 23','95, 51, 255','29, 196, 143','160, 139, 0'].map(v=>'rgba('+v+', 0.12)'));
 pass('64 × 603, all 13 button bounds and seven attribute fills');
 const names=[];
 for(const b of await rail.locator('[data-layer],#pt54Open,[data-action=refresh]').all()){
  await b.hover();await wait(245);await tip.waitFor();
  names.push(await tip.innerText());assert.equal(names.at(-1),await b.getAttribute('data-rl-tooltip'));
  assert.deepEqual(await rail.boundingBox(),home);
  assert.equal(await tip.getAttribute('data-placement'),'right');
  if(names.length===3){
   await wait(1500);assert.deepEqual(await rail.boundingBox(),home);
   await page.screenshot({path:path('tooltip'),clip:{x:0,y:Math.floor(home.y)-10,width:240,height:624}});
  }
 }
 report.checks.tooltips=names;assert.equal(new Set(names).size,13);
 await rest();assert(!await tip.isVisible());
 for(const b of await layers.all())await b.click();
 await rest();await size(rail,64,603);
 pass('13 distinct side tooltips and no hover expansion');
 const choice=v=>first.locator('[data-choice="'+v+'"]');
 await choice('120px').click();await rest();await snap(side,'selected');await selected(choice('120px'),'recommend');
 assert(report.checks.recommend.star);assert.equal(await first.locator('.p70cardValue').innerText(),'118 px');
 await choice('116px').click();await selected(choice('116px'),'alternative');
 await first.locator('[data-custom]').fill('124');await rest();await snap(first,'custom');await selected(first.locator('.p67stepper'),'custom');
 await action('clear').click();await rest();assert.equal((await shape(choice('120px'))).image,false);
 await choice('120px').click();await action('add-opinion').click();await rest();await snap(first,'saved');await selected(choice('120px'),'saved');assert(report.checks.saved.saved);
 await choice('116px').click();await rest();await selected(choice('116px'),'changed');assert(!(await shape(choice('120px'))).image);
 await choice('').click();await selected(choice(''),'original');await action('clear').click();
 pass('recommended, alternative, custom, saved, edited, restored choice and unchanged original reading');
 await op.click();await rest();await snap(rail,'toolbar-normal');
 if(await measure.getAttribute('aria-checked')!=='true')await measure.click();
 await marquee();await entry.hover();await snap(entry,'selection-hover');
 // Leave the panel, wait out most of its original 5s delay, then audit.
 // Results must remain open past that first deadline and still auto-hide later.
 if(!await op.isVisible())await $('#sidebarDockTrigger').click();
 await side.hover({position:{x:15,y:30}});await entry.hover();await wait(3250);
 assert(await op.isVisible());await entry.click();await wait(2050);
 assert(await op.isVisible());assert(await cards.first().isVisible());
 assert(await entry.isHidden());assert.equal(await page.evaluate(()=>PointToAIV089.getReviewState().scope),'selected');
 await snap(side,'selection-review');
 pass('real marquee, 立即审查 action, opens current selection');
 await op.waitFor({state:'hidden',timeout:5500});
 await $('#sidebarDockTrigger').click();await op.waitFor();
 pass('a late selection action restarts pending auto-collapse and the panel can still dock and reopen');
 await op.click();await rest();await marquee(true);
 await page.keyboard.press('Escape');await wait(250);assert(await entry.isHidden());
 pass('top edge placement and Escape');
 await measure.click();await wait(240);await size(rail,64,75);
 await measure.click();await rest();await size(rail,64,603);
 const h=await handle.boundingBox();
 await drag(h.x+18,h.y+10,h.x+145,h.y+38);
 const moved=await size(rail,64,603);assert(moved.x-home.x>100);
 await page.screenshot({path:path('glass-toolbar'),clip:{x:Math.floor(moved.x)-54,y:Math.floor(moved.y)-18,width:205,height:640}});
 await wait(560);await handle.dblclick();await restore.waitFor();assert(await rail.isHidden());await restore.click();await rest();
 assert.deepEqual(await rail.boundingBox(),moved);
 await handle.focus();await page.keyboard.press('Enter');await restore.waitFor();await page.keyboard.press('Enter');await rail.waitFor();
 await page.setViewportSize({width:1100,height:480});await wait(450);
 const short=await rail.boundingBox();assert(short.width===64&&short.height<480&&short.y>=0);
 await rail.locator('[data-action=refresh]').hover();await wait(240);
 assert(await tip.isVisible());await snap(rail,'toolbar-short');
 pass('switch, drag, double-click, keyboard restore and short screen scrolling');
 assert.deepEqual(report.errors,[]);pass('offline Chrome, no errors or additional file requests');
}catch(e){
 report.failure=String(e);await page.screenshot({path:path('last-failure')});console.log('toolbar',await rail.boundingBox());throw e;
}finally{
 writeFileSync(join(dir,'checks.json'),JSON.stringify(report,null,2));await browser.close();
}

