import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const dir=resolve('evals/v087/results'),html=resolve('Point-to-AI-V087.html');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
const page=await browser.newPage({viewport:{width:1440,height:852},locale:'zh-CN',offline:true});
const root=page.locator('reviewlayer-root'),side=root.locator('#side'),panel=side.locator('#pt57Panel');
const op=side.locator('[data-tab=opinions]'),au=side.locator('[data-tab=audit]'),count=op.locator('#count');
const allCards=panel.locator('[data-issue]'),min=allCards.first(),data=()=>page.evaluate(()=>PointToAIV087.getReviewState());
const button=name=>panel.locator('[data-act="'+name+'"]'),filter=name=>panel.locator('[data-attr="'+name+'"]').click();
page.setDefaultTimeout(8500);
const result={sha256:createHash('sha256').update(readFileSync(html)).digest('hex'),chrome:browser.version(),passed:[],errors:[],readings:{},layouts:{}};
const passed=msg=>{result.passed.push(msg);console.log('PASS',msg)};
page.on('pageerror',e=>result.errors.push(e.message));
page.on('request',r=>{if(r.url().startsWith('http'))result.errors.push(r.url())});
const rest=async()=>{await page.mouse.move(8,670);await page.waitForTimeout(260)};
const snap=async key=>{await rest();await side.screenshot({path:join(dir,'087-'+key+'.png')})};
const readings=()=>allCards.evaluateAll(cards=>cards.map(c=>{
 const value=c.querySelector('.p70cardValue'),header=c.querySelector('.p87heading');
 const tooltip=value?.dataset.rlTooltip||value?.title;
 if(!value||!value.offsetWidth||tooltip!==value.textContent||header.innerText.includes('→'))throw Error('Invalid measurement '+JSON.stringify([value?.outerHTML,value?.offsetWidth,header.innerText]));
 return [c.dataset.issue,c.querySelector('.p70cardTitle span').textContent,value.textContent,c.querySelector('.p70diagram').outerHTML];
}));
const validate=async(name,original)=>{
 const current=await readings();
 assert.equal(current.length,original.length);
 for(let i=0;i<current.length;i++)assert.deepEqual(current[i],original[i],name+' '+i);
 result.readings[name]={groups:current.length,originals:current.map(a=>a[2])};
};
const checkCards=async name=>{
 const report=await panel.evaluate(p=>{
  const errors=[],kinds={};let n=0;
  for(const card of p.querySelectorAll('.p70card')){
   if(!card.offsetWidth)continue;
   const head=card.querySelector('.p70cardLocate'),diagram=head.querySelector('.p70diagram'),kind=diagram?.dataset.kind;
   const title=head.querySelector('.p70cardTitle');
   const label=title.innerText.slice(0,24);
   const text=title.querySelector('span');
   if(card.hasAttribute('data-issue')&&text.scrollWidth>text.clientWidth+1)errors.push([label,'truncated',text.scrollWidth,text.clientWidth]);
   if(!diagram||!diagram.offsetWidth||Number(getComputedStyle(diagram).opacity)===0||getComputedStyle(diagram).visibility!=='visible')errors.push([label,'missing']);
   const rect=e=>e.getBoundingClientRect(),hasOverlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+.6&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.6;
   const slots=[diagram,title,card.querySelector(':scope>.p87heading>[data-direction-toggle]'),head.querySelector('.p70cardValues'),head.querySelector('.p70cardLocateAction')].filter(Boolean);
   for(const [i,item] of slots.entries()){
    const box=rect(item);
    if(box.width<1||box.left<rect(card).left-.5||box.right>rect(card).right+.5)errors.push([label,'outside',item.className]);
    for(const other of slots.slice(0,i))if(hasOverlap(box,rect(other)))errors.push([label,'overlap',item.className,other.className]);
   }
   kinds[kind]=(kinds[kind]||0)+1;n++;
  }
  return {n,kinds,errors};
 });
 result.layouts[name]=report;
 assert(report.n>0);assert.deepEqual(report.errors,[]);
};
const cardStyle=async e=>e.evaluate(node=>{
 const s=getComputedStyle(node),r=node.getBoundingClientRect(),d=node.closest('#side').getBoundingClientRect();
 const t=node.querySelector('.p70cardTitle,.review-title'),f=getComputedStyle(t);
 return {left:r.x-d.x,width:r.width,height:r.height,radius:s.borderRadius,fill:s.backgroundColor,edge:s.border,shadow:s.boxShadow,title:[t.getBoundingClientRect().x-d.x,f.fontSize,f.fontWeight,f.lineHeight,f.color]};
});
const chrome=()=>side.evaluate(s=>{
 const r=s.getBoundingClientRect(),before=getComputedStyle(s,'::before'),after=getComputedStyle(s,'::after');
 const coords=['.side-head','.side-head h2','#count','#modeToggle','#sidebarToggle','#pt63Tabs','[data-tab=opinions]','[data-tab=audit]'].map(k=>{
  const a=s.querySelector(k).getBoundingClientRect();return [k,a.x-r.x,a.y-r.y,a.width,a.height];
 });
 return {coords,source:before.borderImageSource,transform:before.transform,hoverTransform:after.transform,opacity:after.opacity,same:after.borderImageSource===before.borderImageSource};
});
const hoverTab=async(tab,other)=>{
 await tab.hover();await page.waitForTimeout(220);
 const a=await chrome();assert(a.same);assert.equal(a.opacity,'0.56');
 assert.notEqual(a.transform,a.hoverTransform);
 assert.equal(await other.getAttribute('aria-selected'),'true');
 await rest();assert.equal((await chrome()).opacity,'0');
};
try{
 await page.goto(pathToFileURL(html).href,{timeout:30000});
 await min.waitFor({timeout:30000});await rest();
 const original=await readings();assert.equal(original[0][2],'118 px');assert.equal(original[1][2],'10 × 10 px');
 const base=await chrome(),normal=await cardStyle(min);
 await checkCards('all');await hoverTab(op,au);
 await min.locator('.p70cardLocate').hover();await page.waitForTimeout(250);
 const hover=await cardStyle(min);assert.notEqual(hover.edge,normal.edge);
 await min.locator('.p70cardLocateAction').click();await rest();
 const active=await cardStyle(min);assert.notEqual(active.edge,normal.edge);
 result.style={normal,hover,active};
 await au.focus();await page.keyboard.press('Home');await op.locator('#count').waitFor();await snap('empty');
 const second=await chrome();
 assert.deepEqual(base.coords,second.coords);assert.equal(base.source,second.source);
 assert.notEqual(base.transform,second.transform);
 await hoverTab(au,op);
 await op.focus();await page.keyboard.press('End');await min.waitFor();
 assert.equal(await side.locator('#count').count(),1);
 passed('same SVG and layout, symmetric hover, Home / End and counter');
 await min.locator('[data-choice="120px"]').click();
 assert.equal(await min.locator('[data-choice="120px"]').getAttribute('aria-pressed'),'true');
 assert(await page.evaluate(()=>PointToAIV087.hasAuditPreview()));
 await validate('choice',original);
 await min.locator('[data-custom]').fill('124');
 await validate('typed',original);
 await min.locator('[data-step="1"]').click();
 assert.notEqual(await min.locator('[data-custom]').inputValue(),'124');
 await validate('step',original);
 await min.locator('[data-choice=""]').click();await validate('reset',original);
 await panel.locator('[data-asset-dimension=width]').first().fill('16');
 await validate('asset-width',original);
 await button('clear').click();await button('recommend').click();
 assert((await data()).staged>0);
 await validate('batch',original);
 await button('clear').click();await validate('clear',original);
 passed('stable originals after choices, steps, custom, reset, dimensions and batch');
 await filter('padding');const before=await readings(),pair=panel.locator('[data-compound]').first();
 await pair.locator('[data-custom]').fill('8');await validate('unified',before);
 await pair.locator('[data-direction-toggle]').click();
 await pair.locator('[data-direction-input]').nth(1).fill('16');
 await validate('split',before);assert(await pair.locator('[data-split-summary]').isHidden());
 await pair.locator('[data-direction-toggle]').click();
 assert.equal(await pair.locator('[data-split-summary]').innerText(),'上 8px · 下 16px');
 await validate('collapsed',before);
 await op.click();await au.click();await validate('tabs',before);
 await pair.locator('[data-direction-toggle]').click();
 assert.deepEqual(await pair.locator('[data-direction-input]').evaluateAll(is=>is.map(i=>i.value)),['8','16']);
 await pair.locator('[data-direction-toggle]').click();await button('clear').click();
 await filter('radius');await checkCards('radius');await snap('radius');
 await filter('margin');await checkCards('margin');await snap('margin');
 await filter('padding');
 const manual=panel.locator('details[data-manual-adjust]');
 if(await manual.count()){
  if(!(await manual.evaluate(e=>e.open)))await manual.locator('>summary').click();
  await checkCards('padding-manual');
  await manual.locator('>summary').click();
 }
 await filter('all');await validate('filters',original);
 passed('split, collapse, filter restores, typed illustrations and manual rows');
 await min.locator('[data-choice="120px"]').click();await button('add-opinion').click();
 await validate('submit',original);
 await op.click();await root.locator('#rlToast[data-audit-feedback]').waitFor({state:'hidden',timeout:18000});await rest();
 const first=side.locator('.review-card').first();
 assert.equal(await count.innerText(),'1');assert.deepEqual(await cardStyle(first),normal);
 await first.locator('.card-row').hover();await page.waitForTimeout(220);
 assert.deepEqual(await cardStyle(first),hover);
 await first.locator('.card-row').click();await rest();
 const current=await cardStyle(first);assert.deepEqual(current,active);
 assert.match(await first.locator('.review-note').innerText(),/118px.*120px/);
 passed('normal, hovered and selected card style parity and saved change');
 await side.locator('#globalAdd').click();
 const note='在所有页面统一标题的字号和间距，保留次级标题与正文的层级差异。';
 await root.locator('#note').fill(note);await root.locator('#saveBtn').click();
 const global=side.locator('.review-card').filter({hasText:'关联全局'}).first();await global.waitFor();
 assert.equal(await count.innerText(),'2');
 await global.locator('[data-edit]').click();await root.locator('#note').fill(note+' 窄屏下允许换行，保持操作区可见。');await root.locator('#saveBtn').click();
 await global.locator('.card-row').click();await snap('opinions-list');
 assert.match(await global.innerText(),/窄屏下允许/);
 await global.locator('[data-del]').click();await root.locator('#cancelDelete').click();assert.equal(await count.innerText(),'2');
 await global.locator('[data-del]').click();await root.locator('#confirmDelete').click();await page.waitForTimeout(180);assert.equal(await count.innerText(),'1');
 passed('opinion create, edit, long text, cancel and confirm deletion');
 await root.locator('#rlToast').waitFor({state:'hidden',timeout:18000});
 await au.click();await min.waitFor();
 for(const width of [1440,700,660,620,550]){
  await page.setViewportSize({width,height:852});await rest();await checkCards('width-'+width);
  if(width===550||width===660){
   await filter('padding');await snap('padding-width-'+width);await filter('all');
   await op.click();await snap('opinions-width-'+width);
   assert(await first.locator('.review-title').evaluate(t=>t.scrollWidth<=t.clientWidth+1));
   await au.click();await min.waitFor();
  }
 }
 passed('all headers at five viewport widths');
 assert.deepEqual(result.errors,[]);
}catch(e){
 result.failure=e.stack;console.log(e.stack.slice(0,986));
 await page.screenshot({path:join(dir,'cards-error.png')});process.exitCode=1;
}finally{writeFileSync(join(dir,'cards.json'),JSON.stringify(result,null,2));await browser.close()}

