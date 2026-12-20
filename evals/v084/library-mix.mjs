// Dense pages combine real library widgets, nested components, legitimate variants and one local override per group.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {assets} from './fixtures.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const input=resolve(process.argv[2]||'Point-to-AI-V084.html');
const file=name=>{
 const local=resolve(process.env.PTAI_FIXTURES||'.cache/ptai-fixtures',name);
 if(createHash('sha256').update(readFileSync(local)).digest('hex')!==assets[name][1])throw Error('Dependency integrity: '+name);
 return local;
};
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[],errors=[];
try{
 for(const library of ['bootstrap','bulma','element-plus']){
  const page=await browser.newPage({viewport:{width:1560,height:1020},reducedMotion:'reduce'});
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https?:/,route=>{errors.push('unexpected HTTP');return route.abort()});
  await page.goto(pathToFileURL(input).href);
  await page.waitForFunction(()=>window.PointToAIV070?.openPanel);
  await page.mouse.move(2,1008);
  await page.addStyleTag({path:file(library==='element-plus'?'element-plus.css':library+'.min.css')});
  if(library==='element-plus')for(const f of ['vue.global.prod.js','element-plus.js'])await page.addScriptTag({path:file(f)});
  const rows=await page.evaluate(async library=>{
   const host=document.querySelector('#demoPage');host.replaceChildren();
   const fixtures=[];
   const wrap=(family,selector,property,content,part=null)=>{
    const row=document.createElement('section');
    row.style.cssText='display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;padding:16px';
    host.append(row);
    if(typeof content==='function'){
     const app=Vue.createApp({render:()=>Array.from({length:6},(_,i)=>content(i===5,'任务 '+(i+1)))});
     app.use(ElementPlus);app.mount(row);
    }else{
     for(let i=0;i<6;i++)row.insertAdjacentHTML('beforeend',content[i===5?1:0].replaceAll('LABEL','任务 '+(i+1)));
    }
    fixtures.push({family,selector,property,row,part});
   };
   const pad='padding-left',size='font-size',radius='border-bottom-left-radius';
   if(library==='bootstrap'){
    wrap('badge','.badge',size,['primary','secondary'].map(v=>`<span class="badge text-bg-${v}">LABEL</span>`));
    wrap('alert','.alert',pad,['info','warning'].map(v=>`<div role="alert" class="alert alert-${v}">LABEL</div>`));
    wrap('card','.card',radius,['',' shadow-sm'].map(v=>`<div class="card${v}"><div class="card-body"><h5 class="card-title">LABEL</h5><a href="#details" class="card-link">详情</a></div></div>`));
    wrap('select','select',pad,['',' form-select-lg'].map(v=>`<select class="form-select${v}"><option>LABEL</option></select>`));
    wrap('tab','button',pad,['false','true'].map(v=>`<nav class="nav nav-tabs"><button class="nav-link" role="tab" aria-selected="${v}">LABEL</button></nav>`));
    wrap('list-item','li',pad,['',' active'].map(v=>`<ul class="list-group"><li class="list-group-item${v}">LABEL</li></ul>`));
   }else if(library==='bulma'){
    wrap('tag','.tag',size,['is-light','is-danger is-medium'].map(v=>`<span class="tag ${v}">LABEL</span>`));
    wrap('card','.card',radius,['',' has-background-light'].map(v=>`<div class="card${v}"><div class="card-content"><p class="title">LABEL</p></div></div>`));
    wrap('alert','.notification',pad,['primary','success'].map(v=>`<div role="alert" class="notification is-${v}">LABEL</div>`));
    wrap('textarea','textarea',pad,['',' is-small'].map(v=>`<textarea class="textarea${v}">LABEL</textarea>`));
    wrap('select','select',pad,['',' is-small'].map(v=>`<div class="select${v}"><select><option>LABEL</option></select></div>`));
    wrap('link','a',size,['',' is-active'].map(v=>`<aside class="menu"><ul class="menu-list"><li><a href="#details" class="entry${v}">LABEL</a></li></ul></aside>`));
   }else{
    const {h}=Vue,{ElTag,ElCard,ElInput,ElAlert,ElLink,ElButton}=ElementPlus;
    wrap('tag','.el-tag',pad,(different,label)=>h(ElTag,{size:different?'large':'small',type:different?'warning':'primary'},()=>label));
    wrap('card','.el-card',radius,(different,label)=>h(ElCard,{shadow:different?'never':'hover',header:label},()=>h('div',{},'统计数据')));
    wrap('alert','.el-alert',pad,(different,label)=>h(ElAlert,{type:different?'error':'info',title:label,closable:false}));
    wrap('textarea','textarea',pad,(different,label)=>h(ElInput,{type:'textarea',placeholder:label,disabled:different}));
    wrap('text-input','input',pad,(different,label)=>h(ElInput,{size:different?'large':'default',placeholder:label}),'.el-input__wrapper');
    wrap('link','.el-link',size,(different,label)=>h(ElLink,{href:'#details',type:different?'danger':'primary'},()=>label));
    wrap('button','button',pad,(different,label)=>h(ElButton,{type:'primary',plain:different},()=>label));
    await Vue.nextTick();
   }
   await document.fonts.ready;
   const odd=[1,3,0,2,4];
   for(const [index,f] of fixtures.entries()){
    const nodes=[...f.row.querySelectorAll(f.selector)];
    if(nodes.length!==6)throw Error(library+'/'+f.family+' rendered '+nodes.length);
    const probes=f.part?[...f.row.querySelectorAll(f.part)]:nodes;
    f.nodes=nodes;f.probes=probes;f.odd=odd[index%5];
    probes[f.odd].style.setProperty(f.property,f.property==='font-size'?'23px':'28px');
   }
   await new Promise(done=>setTimeout(done,500));
   const snapshot=host.innerHTML;
   const review=PointToAIV070.build([host]);
   if(host.innerHTML!==snapshot)throw Error('DOM mutated');
   return fixtures.map(f=>{
    const recognized=f.nodes.map(n=>review.componentReview?.instances.find(r=>r.locator===review.locators.get(n))?.family??review.tierMeta.get(review.locators.get(n))?.componentFamily);
    const measurements=f.probes.map(n=>getComputedStyle(n).getPropertyValue(f.property));
    const tasks=f.probes.map(n=>review.tasks.filter(t=>t.targets.some(x=>x.locator===review.locators.get(n)&&x.property===f.property)));
    const hits=tasks.map((arr,i)=>arr.length?i:-1).filter(i=>i!==-1);
    const proof=tasks[f.odd].map(t=>t.evidence?.component?.rule).filter(Boolean);
    const recommended=tasks.flat().filter(t=>['grid','project'].includes(t.recommendation?.confidence)).length;
    const pass=recognized.every(x=>x===f.family)&&hits.length===1&&hits[0]===f.odd&&proof.length>0&&!recommended;
    return {library,family:f.family,selector:f.selector,part:f.part,property:f.property,expected:f.odd,recognized,measurements,hits,proof,recommended,pass};
   });
  },library);
  for(const r of rows)if(!r.pass)console.log(r.library,r.family,r.recognized[0],r.hits,r.measurements.join(' '),r.recommended,r.proof);
  results.push(...rows);await page.close();
 }
 const report={browser:browser.version(),sha256:createHash('sha256').update(readFileSync(input)).digest('hex'),errors,passed:results.filter(t=>t.pass).length,total:results.length,results};
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2));
 console.log(report.passed+'/'+report.total,errors.slice(0,3));
 if(report.passed!==report.total||errors.length)process.exitCode=1;
}finally{await browser.close();}
