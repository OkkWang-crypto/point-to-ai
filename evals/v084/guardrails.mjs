import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {strict as assert} from 'node:assert';
import {mount,cases,commonCss} from './fixtures.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const input=resolve(process.argv[2]||'Point-to-AI-V084.html');
const browser=await chromium.launch({channel:'chrome',headless:true});
const rows=[],errors=[];
const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN',reducedMotion:'reduce'});
const baseTest=name=>cases().find(t=>t.name===name);
async function reset(){
 await page.goto(pathToFileURL(input).href);
 await page.waitForFunction(()=>window.PointToAIV084?.openPanel&&window.PointToAIRulerDemo?.getUIState().active);
 await page.addStyleTag({content:commonCss});
 await page.mouse.move(1,895);
}
async function check(name,fn){
 try{const evidence=await fn();rows.push({name,status:'pass',evidence});}
 catch(e){console.error(name,e.message.slice(0,330));rows.push({name,status:'fail',reason:e.message.slice(0,700)});}
}
try{
 page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:/,route=>{errors.push('Unexpected HTTP');return route.abort()});
 await reset();
 const samples=[
  ['H078','icon-control','iconOnly','item4'],
  ['G069','checkbox-steady','ariaMismatch','item4'],
  ['H075','button-padding-left','failedImage','fault'],
  ['E043','button-gap','extraMargin','item4'],
  ['F059','button-icon-size','stroke','part4'],
  ['E048','tile-value','missingValue','item4'],
  ['I082','token-pad','hardcode','item4']
 ];
 for(const [rule,fixture,kind,target] of samples)for(const changed of [false,true]){
  await check(rule+(changed?' positive':' exception'),async ()=>{
   await page.evaluate(mount,{...baseTest(fixture),change:null});
   const result=await page.evaluate(async ({rule,kind,changed})=>{
    const root=document.getElementById('demoPage'),last=document.getElementById('item4');
    if(kind==='hardcode')last.style.paddingLeft=changed?'16px':'var(--alias)';
    if(kind==='iconOnly'){
     last.removeAttribute('aria-label');
     if(!changed){
      last.setAttribute('aria-labelledby','label-a');
      last.insertAdjacentHTML('afterend','<span id="label-a" hidden>同步</span>');
     }
    }
    if(kind==='ariaMismatch'){last.checked=true;last.setAttribute('aria-checked',changed?'false':'true');}
    if(kind==='failedImage'){
     const img=new Image(40,40);img.id='fault';root.append(img);
     img.src=changed?'data:image/png;base64,ZmFrZQ==':'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>';
     try{await img.decode();}catch{}
    }
    if(kind==='extraMargin'&&changed)last.querySelector('span').style.marginLeft='4px';
    if(kind==='stroke'){
     for(const path of root.querySelectorAll('path')){path.style.fill='none';path.style.strokeWidth='1px';}
     const path=last.querySelector('path');path.style.strokeWidth='2px';
     if(!changed)path.setAttribute('d','M2 2l6 6l6 -6');
    }
    if(kind==='missingValue'){
     for(const child of root.querySelectorAll('.x2'))child.dataset.type='stat-card';
     last.querySelector('strong').remove();
     if(!changed)last.setAttribute('data-empty','true');
    }
    const before=root.outerHTML;
    const review=PointToAIV084.build([root]);
    const hits=review.componentReview.diagnostics.filter(d=>d.rule===rule);
    return {ids:hits.map(d=>review.elements.get(d.locator)?.id),safe:hits.every(d=>!d.editable&&d.confidence&&d.reason),
     untouched:before===root.outerHTML,details:hits.map(d=>d.reason)};
   },{rule,kind,changed});
   assert.deepEqual(result.ids,changed?[target]:[]);
   assert(result.safe&&result.untouched);
   return result;
  });
 }
 await check('I082 panel can locate without creating an operation',async()=>{
  await page.evaluate(mount,baseTest('legal-frozen-value'));
  await page.evaluate(async()=>{await PointToAIV084.openPanel('page')});
  const root=page.locator('reviewlayer-root');
  const details=root.locator('#pt57Panel details.p84checks');
  await details.locator('summary').click({timeout:3000});
  await details.locator('button',{hasText:'I082'}).click({timeout:3000});
  const draft=await page.evaluate(()=>PointToAIV084.hasUnsubmittedChanges());
  assert.equal(draft,false);
  return await details.innerText();
 });
 await reset();
 await check('Token pass plus incompatible binding never recommends',async()=>{
  await page.evaluate(mount,baseTest('token-6-actual-6'));
  const state=await page.evaluate(async()=>{
   const e=document.getElementById('item4'),bind=JSON.parse(e.dataset.ptaiAntdBindings);
   e.style.setProperty('--other-value','12px');
   e.dataset.ptaiAntdBindings=JSON.stringify([...bind,{...bind[0],variable:'--other-value'}]);
   const review=await PointToAIV084.openPanel('page');
   const loc=review.locators.get(e);
   return {statuses:review.officialRules.filter(x=>x.locator===loc&&x.property===bind[0].property).map(x=>x.status),
    rows:PointToAIV084.getReviewState().groups.filter(g=>g.locs.includes(loc)&&g.targets.some(t=>t.property===bind[0].property)).map(g=>[g.options,g.source])};
  });
  assert.deepEqual(state.statuses,['pass','violation']);
  assert.deepEqual(state.rows,[[[],null]]);
  return state;
 });
 await check('Changed variable, owner and duplicate binding invalidate old recommendation',async()=>{
  await page.evaluate(mount,baseTest('token-height-34'));
  const checks=await page.evaluate(()=>{
   const root=document.getElementById('demoPage'),review=PointToAIV084.build([root]);
   const e=document.getElementById('item4'),proof=review.tasks.find(t=>t.evidence?.rule==='A072-LOCAL-TOKEN'&&t.targets[0].locator===review.locators.get(e)).evidence;
   const operation={property:'height',after:'34px',source:'audit',evidence:{projectToken:proof}};
   const ok=()=>PointToAIV072.authorizedValue(operation,e);
   const values=[ok()];
   e.style.setProperty('--project-spec','38px');values.push(ok());
   e.style.setProperty('--project-spec','34px');
   e.dataset.ptaiAntdComponent='Input';values.push(ok());
   e.dataset.ptaiAntdComponent='Button';
   const bind=JSON.parse(e.dataset.ptaiAntdBindings);
   e.style.setProperty('--other','32px');
   e.dataset.ptaiAntdBindings=JSON.stringify([...bind,{...bind[0],variable:'--other'}]);values.push(ok());
   e.removeAttribute('data-ptai-antd-bindings');values.push(ok());
   return values;
  });
  assert.deepEqual(checks,[true,false,false,false,false]);
  return checks;
 });
 await reset();
 await check('Same live page across breakpoints and replaced DOM nodes',async()=>{
  await page.evaluate(mount,baseTest('exception-responsive-wide'));
  const snapshot=()=>page.evaluate(async()=>{
   const el=document.getElementById('item4');
   const r=await PointToAIV084.openPanel('page');
   return [getComputedStyle(el).height,r.tasks.filter(t=>t.property==='height'&&t.targets.some(x=>x.locator===r.locators.get(el))).length];
  });
  const measurements=[await snapshot()];
  await page.setViewportSize({width:640,height:900});
  await page.waitForTimeout(250);
  measurements.push(await snapshot());
  await page.evaluate(()=>{const node=document.getElementById('item4'),copy=node.cloneNode(true);copy.style.height='36px';node.replaceWith(copy);copy.parentNode.prepend(copy);});
  measurements.push(await snapshot());
  await page.evaluate(()=>document.getElementById('item4').style.removeProperty('height'));
  measurements.push(await snapshot());
  assert.deepEqual(measurements,[['40px',0],['28px',0],['36px',1],['28px',0]]);
  return measurements;
 });
 await page.setViewportSize({width:1440,height:900});
 await reset();
 await check('One page, mixed families, nested controls and two distinct stable variants',async()=>{
  const found=await page.evaluate(()=>{
   const root=document.getElementById('demoPage');
   root.innerHTML='<section id="testArea"></section>';
   const host=root.firstElementChild;
   for(let i=0;i<12;i++){
    const tile=document.createElement('article');
    const compact=i%2===1;
    tile.className='x2';
    tile.innerHTML=`<h3>项目 ${i+1}</h3><strong>${i*100}</strong><button class="x1" data-size="${compact?'sm':'lg'}" id="go${i}" style="height:${i===6||i===9?'36':compact?'28':'40'}px">查看详情</button>`;
    host.append(tile);
   }
   const r=PointToAIV084.build([root]);
   return r.tasks.filter(t=>t.property==='height'&&t.evidence?.comparison==='peer')
    .flatMap(t=>t.targets.map(x=>[r.elements.get(x.locator).id,t.options[0],t.evidence.component.total,!!t.recommendation])).sort();
  });
  assert.deepEqual(found,[['go6','40px',6,false],['go9','28px',6,false]]);
  return found;
 });
 const report={browser:browser.version(),sha256:createHash('sha256').update(readFileSync(input)).digest('hex'),passed:rows.filter(r=>r.status==='pass').length,total:rows.length,errors,rows};
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2));
 console.log(report.passed+'/'+report.total,errors.slice(0,3));
 if(report.passed!==report.total||errors.length)process.exitCode=1;
}finally{await browser.close();}
