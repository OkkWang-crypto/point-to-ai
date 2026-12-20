import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {launchExtension,setActionActive} from './chrome-test.mjs';
import {commonCss,mount,cases} from '../v084/fixtures.mjs';
const folder=resolve(process.argv[2]||'Point-to-AI-V2.0-Chrome');
const css=library=>readFileSync(resolve(process.env.PTAI_FIXTURES||'.cache/ptai-fixtures',library),'utf8');
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Local test</title><style>body{margin:32px}'+commonCss+'</style><main id="testhost"></main></html>');
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const origin='http://127.0.0.1:'+server.address().port;
const result=[],errors=[];
let session;
try{
 session=await launchExtension(folder,{viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const {context,cdp,worker,id}=session;await worker.evaluate(()=>chrome.storage.local.set({'point-to-ai:first-use:v1':'done','point-to-ai:language':'zh-CN'}));
 const api=async (page,action,arg=null)=>{
  const tabId=await worker.evaluate(async url=>(await chrome.tabs.query({})).find(t=>t.url===url).id,page.url());
  const [reply]=await worker.evaluate(({tabId,action,arg})=>chrome.scripting.executeScript({target:{tabId},args:[action,arg],func:async function(action,arg){
   const e=globalThis.PointToAIV2;
   if(!e)return {error:'Local rule engine missing'};
   if(action==='audit'){
    if(arg.selected){
     const r=document.querySelector('#item4').getBoundingClientRect();
     PointToAIRulerDemo.activate();
     PointToAIRulerDemo.chooseArea(r.left-2,r.top-2,r.right+2,r.bottom+2);
    }
    const review=await e.openPanel(arg.selected?'selected':'page');
    if(!review)return {error:e.getAuditTaskState()};
    const groups=e.getReviewState().groups.filter(g=>g.targets.some(x=>x.property===arg.property));
    return {groups:groups.map(g=>({id:g.id,locs:g.locs.map(loc=>review.elements.get(loc)?.id),options:g.options,source:g.source,evidence:g.evidence})),
      scope:e.getReviewState().scope,version:review.version,count:review.componentReview.instances.length};
   }
   if(action==='export'){
    const bundle=ReviewLayerSession.handoff();
    return bundle.requests.flatMap(r=>r.atomicOperations||[]).map(op=>({page:op.page,current:op.page===ReviewLayerSession.getViewKey(),after:op.after,property:op.property,scope:op.authorization.scope,
     target:op.target.selector,proof:op.evidence.componentReview?.rule||op.evidence.projectToken?.token}));
   }
   if(action==='state')return {running:e.hasRunningAudit(),draft:e.hasUnsubmittedChanges(),stored:e.getReviewState().remembered};
  }}),{tabId,action,arg});
  if(!reply?.result||reply.result.error)throw Error(JSON.stringify(reply));
  return reply.result;
 };
 const wanted=['button-height','single-area-pad','nested-title','token-pad','optional-value','button-gap','button-padding-right','exception-disabled','exception-combination','exception-dark','exception-size','token-6-actual-6','token-6-actual-10','token-height-34','token-8-actual-12','bootstrap-button-default','bulma-text-input-compact','element-plus-button-default'];
 let previous=[];
 for(const name of wanted){
  const test=cases().find(t=>t.name===name);
  assert(test,name);
  const page=await context.newPage();
  try{
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))errors.push('network '+r.url())});
   await page.goto(origin+'/'+name);
   if(test.library)await page.addStyleTag({content:css(test.library==='element-plus'?'element-plus.css':test.library+'.min.css')});
   if(test.library==='element-plus')for(const filename of ['vue.global.prod.js','element-plus.js'])await page.addScriptTag({content:css(filename)});
   await page.evaluate(mount,test);
   await page.mouse.move(1340,820);
   if(test.library)await page.waitForTimeout(400);
   const snapshot=()=>page.evaluate(()=>[document.body.innerHTML,document.body.className,document.documentElement.getAttribute('style'),JSON.stringify(localStorage)]);
   const before=await snapshot();
   assert((await setActionActive(cdp,worker,id,page,true)).active);
   const root=page.locator('reviewlayer-root');
   const status=await api(page,'audit',test);
   assert.equal(status.version,'2.0');
   assert.equal(status.scope,test.selected?'selected':'page');
   assert.deepEqual(await snapshot(),before,'audit changed host in '+name);
   const nodes=status.groups.flatMap(g=>g.locs).sort();
   const expected=test.change?test.all?['item0','item1','item2','item3','item4']:[test.part?'part4':'item4']:[];
   assert.deepEqual([...new Set(nodes)],expected,name+' '+JSON.stringify(status.groups).slice(0,350));
   if(test.change){
    const group=status.groups[0];
    assert.equal(status.groups.length,1,name);
    if(test.project)assert.equal(group.source.value,test.baseline);
    else assert(group.evidence?.confidence&&group.evidence?.basis.length);
    if(['single-area-pad','token-6-actual-10','token-height-34','nested-title'].includes(name)){
     const card=root.locator('[data-issue="'+group.id+'"]');
     await card.locator('[data-locate]').click();
     if(!test.project)await card.locator('summary').click();
     if(process.env.PTAI_CAPTURE&&name==='single-area-pad')await page.screenshot({path:process.env.PTAI_CAPTURE});
     await card.locator('[data-choice="'+test.baseline+'"]').click();
     await root.locator('#pt57Panel [data-act=add-opinion]').click();
     const exported=await api(page,'export');
     const ops=exported.filter(x=>x.current);
     for(const entry of previous)assert(exported.some(x=>x.page===entry.page&&x.target===entry.target&&x.property===entry.property&&x.after===entry.after),'saved edit lost');
     assert.equal(exported.length,ops.length+previous.length);
     previous=exported;
     assert.equal(ops.length,test.all?(test.property==='height'?5:20):1,name);
     assert(ops.every(x=>x.proof&&x.after===test.baseline&&x.scope===status.scope));
     if(test.selected)assert.equal(ops[0].target,'#item4');
    }
   }
   if(name==='button-height'){
    await page.evaluate(()=>document.querySelector('#item4').style.height='32px');
    assert.equal((await api(page,'audit',test)).groups.length,0);
    await setActionActive(cdp,worker,id,page,false);
    await setActionActive(cdp,worker,id,page,true);
    assert.equal(await root.count(),1);
   }
   console.log('PASS',name);
   result.push({name,status:'pass'});
  }catch(error){result.push({name,status:'fail',reason:error.message});console.error('FAIL',name,error.message.slice(0,340));}
  finally{await page.close();}
 }
 const report={browser:context.browser().version(),passed:result.filter(t=>t.status==='pass').length,total:result.length,errors,result};
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2));
 console.log(report.passed+'/'+report.total,errors.slice(0,3));
 if(report.passed!==report.total||errors.length)process.exitCode=1;
}finally{await session?.context.close();server.close();}


