import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {assets,commonCss,cases,mount} from '../v084/fixtures.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const cache=resolve(process.env.PTAI_FIXTURES||'evals/v2/work/fixtures');
const input=resolve(process.argv[2]||'Point-to-AI-V2.0.html');
const report=process.argv[3];
const filter=new RegExp(process.env.PTAI_FILTER||'.');
const queue=cases().filter(t=>filter.test(t.name));
if(!queue.length)throw Error('No matching scenarios');
if(queue.some(t=>t.library)){
 mkdirSync(cache,{recursive:true});
 for(const [file,[path,digest]] of Object.entries(assets)){
  const local=join(cache,file);
  if(!existsSync(local)||createHash('sha256').update(readFileSync(local)).digest('hex')!==digest){
   for(const url of ['https://unpkg.com/','https://cdn.jsdelivr.net/npm/']){
    try{execFileSync('curl',['-fsSL','--max-time','180',url+path,'-o',local])}catch{continue}
    if(createHash('sha256').update(readFileSync(local)).digest('hex')===digest)break;
   }
  }
  if(createHash('sha256').update(readFileSync(local)).digest('hex')!==digest)throw Error('Dependency integrity: '+file);
 }
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-webgl']});
const outputs=[],errors=[];
const source=pathToFileURL(input).href;
const summarize=rows=>{
 const counts={cases:rows.length,pass:rows.filter(x=>!x.problems.length).length,expected:0,missed:0,negative:0,falseAlarms:0,recommendations:0,wrong:0,correctPairs:0,pairs:0,positivePairs:0,matchedPairs:0,predictedPairs:0,families:0,classified:0};
 for(const row of rows)for(const k of Object.keys(row.metrics))counts[k]+=row.metrics[k];
 const ratio=(a,b)=>b?+(a/b).toFixed(5):null;
 return {...counts,pairAccuracy:ratio(counts.correctPairs,counts.pairs),pairRecall:ratio(counts.matchedPairs,counts.positivePairs),pairPrecision:ratio(counts.matchedPairs,counts.predictedPairs),familyAccuracy:ratio(counts.classified,counts.families),missRate:ratio(counts.missed,counts.expected),falsePositiveRate:ratio(counts.falseAlarms,counts.negative),wrongRecommendationRate:ratio(counts.wrong,counts.recommendations)};
};
async function run(t){
 const page=await browser.newPage({viewport:{width:t.viewport||1440,height:900},locale:'zh-CN',reducedMotion:'reduce'});
 try{
  page.on('pageerror',error=>errors.push([t.name,error.message]));
  await page.route(/^https?:/,route=>{errors.push([t.name,'unexpected network request']);return route.abort()});
  await page.goto(source+"#rules",{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PointToAIV070?.openPanel&&window.PointToAIRulerDemo?.getUIState().active,null,{timeout:8000});
  await page.mouse.move(1,890);
  if(t.library){
   await page.addStyleTag({path:join(cache,t.library==='element-plus'?'element-plus.css':t.library+'.min.css')});
   if(t.library==='element-plus'){
    await page.addScriptTag({path:join(cache,'vue.global.prod.js')});
    await page.addScriptTag({path:join(cache,'element-plus.js')});
   }
  }
  await page.addStyleTag({content:commonCss});
  const mounted=await page.evaluate(mount,t);
  if(t.library)await page.waitForTimeout(380);
  const result=await page.evaluate(async ({t,mounted})=>{
   const E=PointToAIV070;
   if(t.selected){
    const box=document.getElementById('item'+mounted.odd).getBoundingClientRect();
    PointToAIRulerDemo.chooseArea(box.left-2,box.top-2,box.right+2,box.bottom+2);
   }
   const ui=t.selected||t.project||t.mode==='dynamic'||t.name==='button-height';
   const review=ui?await E.openPanel(t.selected?'selected':'page'):E.build([document.getElementById('demoPage')]);
   if(!review)throw Error(JSON.stringify(E.getAuditTaskState()));
   const peers=review.componentReview?.instances||[];
   const probes=mounted.ids.map((id,i)=>{
    const el=document.getElementById(id),root=document.getElementById('item'+i);
    const loc=review.locators.get(el),node=peers.find(x=>x.locator===PointToAIRuntime.path(root));
    const legacy=review.tierMeta.get(review.locators.get(root));
    const tasks=review.tasks.filter(a=>a.targets.some(x=>x.locator===loc&&x.property===t.property));
    const groups=ui?E.getReviewState().groups.filter(g=>g.targets?.some(x=>x.locator===loc&&x.property===t.property)):null;
    return {id,actual:getComputedStyle(el).getPropertyValue(t.property),family:review.componentReview?node?.family:legacy?.componentFamily,group:review.componentReview?node?.group:legacy?.componentGroup,
     hit:ui?!!groups.length:!!tasks.length,evidence:tasks.map(a=>a.evidence?.component).filter(Boolean),recs:tasks.map(a=>a.recommendation).filter(Boolean),
     cards:groups?.length,visible:el.getBoundingClientRect().width>0&&!el.hidden};
   });
   const uiGroups=ui?E.getReviewState().groups.filter(g=>g.locs.some(loc=>review.elements.get(loc)?.id?.startsWith('item'))):[];
   return {probes,uiGroups:uiGroups.map(g=>g.label),scope:ui?E.getReviewState().scope:null,partial:review.coverage.partial};
  },{t,mounted});
  const p=result.probes;
  const problems=[],metrics={expected:0,missed:0,negative:0,falseAlarms:0,recommendations:0,wrong:0,pairs:0,positivePairs:0,matchedPairs:0,predictedPairs:0,correctPairs:0,families:0,classified:0};
  const majority=p.find((_,i)=>i!==mounted.odd).actual;
  if(t.change&&!t.all&&p[mounted.odd].actual===majority)problems.push('fixture did not render deviation');
  for(const [i,item] of p.entries()){
   if(!item.visible)continue;
   const want=!!t.change&&(t.all||i===mounted.odd);
   const expectedFamily=i===mounted.odd&&t.mode==='different-role'?'tab':t.family;
   if(t.mode!=='unknown'&&t.mode!=='animation'){
    metrics.families++;
    if(item.family===expectedFamily)metrics.classified++;else problems.push(item.id+' family '+item.family);
   }
   if(want){
    metrics.expected++;
    if(!item.hit){metrics.missed++;problems.push(item.id+' missed');}
    else if(!t.project&&!item.evidence.some(e=>e.confidence&&e.rule&&e.basis?.length))problems.push('missing evidence');
   }else{
    metrics.negative++;
    if(item.hit){metrics.falseAlarms++;problems.push(item.id+' false alarm');}
   }
   const recommended=item.recs.filter(x=>x.confidence==='project'||x.confidence==='grid');
   if(t.project&&want&&!recommended.some(x=>x.value===t.baseline))problems.push('missing project value');
   for(const rec of recommended){
    metrics.recommendations++;
    if(!want||!t.project||rec.value!==t.baseline){metrics.wrong++;problems.push(item.id+' wrong recommendation');}
   }
   if(t.selected&&result.scope!=='selected')problems.push('escaped selection');
   if(t.mode==='unknown'||t.mode==='animation'||t.mode==='excluded'||t.selected)continue;
   for(let j=0;j<i;j++){
    if(!p[j].visible)continue;
    const same=!(t.separate&&(i===mounted.odd||j===mounted.odd));
    const predicted=Boolean(item.group&&p[j].group===item.group);
    metrics.pairs++;
    if(same)metrics.positivePairs++;
    if(predicted)metrics.predictedPairs++;
    if(same&&predicted)metrics.matchedPairs++;
    if(same===predicted)metrics.correctPairs++;
   }
  }
  if(metrics.correctPairs!==metrics.pairs)problems.push('peer partition');
  if(t.project&&t.change&&result.uiGroups.filter(g=>g.includes(t.property==='height'?'高度':'圆角')).length!==1)problems.push('decision split');
  return {name:t.name,library:t.library||'custom',property:t.property,expected:t.change?(t.all?'all':mounted.odd):null,problems:[...new Set(problems)],metrics,...result};
 }finally{await page.close();}
}
try{
 const jobs=queue.values();
 await Promise.all(Array.from({length:Math.min(3,queue.length)},async ()=>{
  for(const test of jobs){
   const row=await run(test);
   outputs.push(row);
   if(row.problems.length)console.log(row.name,row.problems.join(', '));
   if(outputs.length%20===0)console.log(outputs.length+'/'+queue.length);
  }
 }));
 const order=new Map(queue.map((t,i)=>[t.name,i]));
 outputs.sort((a,b)=>order.get(a.name)-order.get(b.name));
 const result={browser:browser.version(),sha256:createHash('sha256').update(readFileSync(input)).digest('hex'),summary:summarize(outputs),libraries:{},errors,results:outputs};
 for(const library of new Set(outputs.map(t=>t.library)))result.libraries[library]=summarize(outputs.filter(t=>t.library===library));
 console.log(JSON.stringify(result.summary),errors.slice(0,3));
 if(report)writeFileSync(report,JSON.stringify(result,null,2));
 if(errors.length||result.summary.pass!==outputs.length)process.exitCode=1;
}finally{await browser.close();}

