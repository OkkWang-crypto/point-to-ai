import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {launchExtension,setActionActive} from './chrome-test.mjs';
const out=resolve(process.env.PTAI_REPORT_DIR||'evals/v2/results');
mkdirSync(out,{recursive:true});
const chromeMode=process.argv.includes('--extension'),mode=chromeMode?'extension':'html';
const html=resolve('Point-to-AI-V2.0.html'),ext=resolve('Point-to-AI-V2.0-Chrome');
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const options={locale:'zh-CN',viewport:{width:1440,height:900},reducedMotion:'reduce'};
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 res.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>页面示例</title><body><main id="testHost"></main></body></html>');
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
let session,browser,context;
const rows=[],errors=[];
async function test(name,fn){
 const page=await context.newPage();
 try{
  page.setDefaultTimeout(5500);
  page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',e=>errors.push(name+' '+e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(origin))errors.push('nonlocal request');});
  await page.goto(chromeMode?origin+'/'+name:pathToFileURL(html).href+'#'+name);
  if(!chromeMode)await page.waitForFunction(()=>window.PointToAIV2?.openPanel);
  await page.mouse.move(2,850);
  await page.evaluate((name)=>{
   const host=document.getElementById('demoPage')||document.getElementById('testHost');
   const refs=['导出报表','创建看板','查看进度','复制项目','保存设置'];
   if(['multi','uneven-set'].includes(name))refs.push('新建文档','打开预览');
   host.innerHTML='<div style="margin:48px 150px;display:grid;gap:14px;justify-items:start;font-family:sans-serif"><h2>项目操作</h2>'+refs.map((label,i)=>{
    let padding=i===4?'4px 20px 12px 24px':'8px 16px';
    if(name==='single')padding=i===4?'4px 16px 8px':'8px 16px';
    if(name==='different')padding=i===4?'4px 16px 24px':'8px 16px 12px';
    if(name==='multi'||name==='weak')padding=i===3||i===4?'4px 16px 12px':'8px 16px';
    if(name==='uneven-set')padding=i===4?'4px 16px 12px':i===3?'4px 16px 8px':'8px 16px';
    const radius=i===4?({corners:'12px','single-corner':'12px 12px 12px 16px','corner-columns':'12px 16px 16px 12px'}[name]||'8px'):'8px';
    const gap=name==='gap'&&i===4?'12px 16px':'8px';
    const border=name==='borders'&&i===4?'3px dashed #aabbcc':'1px solid #2457b9';
    return `<button id="cta${i}" style="box-sizing:border-box;display:${name==='gap'?'inline-grid':'inline-flex'};align-items:center;gap:${gap};color:white;font:500 14px/20px sans-serif;background:#295bc9;padding:${padding};border:${border};border-radius:${radius}"><span>${label}</span><span aria-hidden="true">›</span></button>`;
   }).join('')+'</div>';
   if(name==='limits')Object.assign(document.getElementById('cta4').style,{minWidth:'56px',maxWidth:'240px',minHeight:'24px',maxHeight:'84px'});
   if(name==='locked'){
    const button=document.getElementById('cta4');
    button.style.setProperty('--lock-radius','6px');
    Object.assign(button.dataset,{ptaiAntdComponent:'Button',ptaiAntdVersion:'6.7.0',ptaiAntdBindings:JSON.stringify(['top-left','top-right','bottom-left','bottom-right'].map(c=>({property:'border-'+c+'-radius',variable:'--lock-radius',token:'borderRadius'})))});
   }
  },name);
  if(chromeMode)assert((await setActionActive(session.cdp,session.worker,session.id,page,true)).active);
  const root=page.locator('reviewlayer-root'),panel=root.locator('#pt57Panel');
  const api=async (action,property='padding',selected=true)=>{
   const args=[action,property,selected];
   const reply=await (chromeMode?session.worker:page).evaluate(async({url,args,useWorker})=>{
    const run=async(action,property,selected)=>{
     try{
      const engine=PointToAIV2;
      if(action==='open'){
       if(selected){
        const b=document.getElementById('cta4').getBoundingClientRect();
        PointToAIRulerDemo.activate();
        PointToAIRulerDemo.chooseArea(b.left-2,b.top-2,b.right+2,b.bottom+2);
       }
       const r=await engine.openPanel(selected?'selected':'page');
       if(!r)throw Error(JSON.stringify(engine.getAuditTaskState()));
       engine.selectAttribute(property);
      }
      if(action==='filter')engine.selectAttribute(property);
      if(action==='export'){
       const requests=ReviewLayerSession.handoff().requests.filter(r=>r.atomicOperations?.some(op=>op.page===ReviewLayerSession.getViewKey()));
       return {text:requests.map(r=>r.request).join('\n'),ops:requests.flatMap(r=>r.atomicOperations||[]).map(op=>[op.target.selector,op.property,op.after,op.authorization.scope]).sort()};
      }
      return engine.getReviewState();
     }catch(e){return {failed:e.stack};}
    };
    if(!useWorker)return run(...args);
    const tabId=(await chrome.tabs.query({})).find(t=>t.url===url).id;
    const [r]=await chrome.scripting.executeScript({target:{tabId},func:run,args});
    return r.result;
   },{url:page.url(),args,useWorker:chromeMode});
   assert(reply&&!reply.failed,reply?.failed);return reply;
  };
  const values=async(properties,id=4)=>page.locator('#cta'+id).evaluate((el,props)=>props.map(p=>getComputedStyle(el).getPropertyValue(p)),properties);
  const padding=()=>values(['padding-top','padding-bottom','padding-left','padding-right']);
  const card=label=>panel.locator('[data-issue]').filter({has:page.locator('.p70cardTitle',{hasText:label})}).first();
  const capture=async key=>{
   if(!chromeMode)return;
   await page.waitForTimeout(130);
   await panel.screenshot({path:join(out,key+'.png')});
  };
  const evidence=await fn({api,panel,page,values,padding,card,capture});
  rows.push({name,pass:true,evidence});console.log('PASS',name);
 }catch(e){
  rows.push({name,pass:false,error:e.message.slice(0,650)});console.error('FAIL',name,e.message.slice(0,290));
  await page.locator('reviewlayer-root #pt57Panel').screenshot({path:join(out,'failure-'+mode+'-'+name+'.png'),timeout:1000}).catch(()=>{});
 }finally{await page.close();}
}
try{
 if(chromeMode){session=await launchExtension(ext,options);await session.worker.evaluate(()=>chrome.storage.local.set({'point-to-ai:first-use:v1':'done','point-to-ai:language':'zh-CN'}));context=session.context;browser=context.browser();}
 else{browser=await chromium.launch({channel:'chrome',headless:true});context=await browser.newContext(options);}
 await test('parent-child',async({api,panel,page,card,padding,values,capture})=>{
  const initial=await api('open');
  assert.deepEqual(initial.groups.map(g=>g.label),['上下内边距','左右内边距']);
  const vertical=card('上下内边距'),toggle=vertical.locator('[data-direction-toggle]');
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await panel.locator('[data-part-row]:visible').count(),0);
  await capture('01-grouped');
  await vertical.locator('[data-choice="8px"]').click();
  assert.deepEqual(await padding(),['8px','8px','24px','20px']);
  assert.match(await panel.locator('[data-act=add-opinion]').innerText(),/（1）/);
  await toggle.focus();await page.keyboard.press('Enter');
  const inputs=vertical.locator('[data-direction-input]');
  assert.deepEqual(await inputs.evaluateAll(ns=>ns.map(n=>n.value)),['8','8']);
  await inputs.nth(1).fill('16');
  assert.deepEqual(await padding(),['8px','16px','24px','20px']);
  assert.equal(await vertical.locator('[data-choice="8px"]').getAttribute('aria-pressed'),'false');
  await capture('02-separate');
  await toggle.click();
  assert.match(await vertical.innerText(),/上 8px · 下 16px/);
  await api('filter','margin');await api('filter','padding');
  await toggle.click();
  assert.deepEqual(await inputs.evaluateAll(ns=>ns.map(n=>n.value)),['8','16']);
  await vertical.locator('[data-choice="8px"]').click();
  assert.deepEqual(await padding(),['8px','8px','24px','20px']);
  await inputs.nth(1).fill('16');
  await panel.locator('[data-act=add-opinion]').click();
  const bundle=await api('export');
  assert.deepEqual(bundle.ops,[['#cta4','padding-bottom','16px','selected'],['#cta4','padding-top','8px','selected']]);
  assert.match(bundle.text,/上下内边距/);
  assert.deepEqual(await values(['padding-top','padding-bottom'],0),['8px','8px']);
  await vertical.locator('[data-direction-reset]').nth(1).click();
  await panel.locator('[data-act=add-opinion]').click();
  assert.deepEqual((await api('export')).ops,[['#cta4','padding-top','8px','selected']]);
  return bundle;
 });
 await test('manual',async({api,panel,values,capture})=>{
  await api('open','margin');
  const group=panel.locator('[data-manual-adjust]');
  if(!await group.evaluate(e=>e.open))await group.locator('>summary').click();
  const entries=group.locator('[data-manual-parent]:visible').filter({hasText:'外边距'});
  assert.equal(await group.locator('[data-manual-parent]:visible').filter({hasText:'内边距'}).count(),2);
  assert.equal(await entries.count(),2);
  const slots=panel.locator('.v85inside>summary');
  assert.match(await slots.innerText(),/内部元素（2）/);
  await slots.click();assert.equal(await entries.count(),6);
  await slots.click();assert.equal(await entries.count(),2);
  const row=entries.first();
  await row.locator('[data-part=all]').fill('8');
  await row.locator('[data-direction-toggle]').click();
  await row.locator('[data-direction-input][data-part="0"]').fill('-4');
  assert.deepEqual(await values(['margin-top','margin-bottom','margin-left','margin-right']),['-4px','8px','0px','0px']);
  await capture('03-manual');
  await row.locator('[data-direction-toggle]').click();
  assert.match(await row.locator('[data-manual-reading]').innerText(),/上 -4px · 下 8px/);
  await api('filter','padding');
  assert.match(await panel.locator('[data-act=add-opinion]').innerText(),/（1）/);
  await api('filter','margin');
  await row.locator('[data-part=all]').fill('12');
  assert.deepEqual(await values(['margin-top','margin-bottom']),['12px','12px']);
  await panel.locator('[data-act=add-opinion]').click();
  const r=await api('export');assert.equal(r.ops.length,2);assert.match(r.text,/上下外边距/);
  return r;
 });
 await test('manual-padding',async({api,panel,padding,values,capture})=>{
  await api('open');
  await panel.locator('[data-manual-adjust]>summary').click();
  const row=panel.locator('[data-manual-parent]:visible').first();
  const parent=row.locator('[data-part=all]');
  await parent.fill('8');
  assert.deepEqual(await padding(),['8px','8px','24px','20px']);
  await capture('05-unified');
  await row.locator('[data-direction-toggle]').click();
  await row.locator('[data-direction-input][data-part="0"]').fill('12');
  assert.equal(await parent.getAttribute('placeholder'),'混合');
  assert.deepEqual(await padding(),['12px','8px','24px','20px']);
  await row.locator('[data-direction-reset]').first().click();
  assert.deepEqual(await padding(),['4px','8px','24px','20px']);
  await row.locator('[data-direction-toggle]').click();
  await panel.locator('[data-manual-parent]:visible').nth(1).locator('[data-part=all]').fill('16');
  assert.deepEqual(await padding(),['4px','8px','16px','16px']);
  assert.deepEqual(await values(['padding-top','padding-left'],1),['8px','16px']);
  await panel.locator('[data-act=add-opinion]').click();
  const r=await api('export');
  assert.deepEqual(r.ops.map(o=>o[1]),['padding-bottom','padding-left','padding-right']);
  return r;
 });
 await test('limits',async({api,panel,values,capture})=>{
  await api('open','size');
  const first=panel.locator('.p72manualTarget').first();
  if(!await first.isVisible())await panel.locator('[data-manual-adjust]>summary').click();
  const visible=first.locator('[data-manual-value]:visible');
  assert.equal(await visible.count(),2);
  assert.equal(await first.locator('[data-direction-toggle]:visible').count(),0);
  await first.locator('.v85limits>summary').first().click();
  assert.equal(await visible.count(),6);
  await visible.nth(2).fill('64');
  assert.deepEqual(await values(['min-width','min-height','max-width','max-height']),['64px','24px','240px','84px']);
  await capture('06-limits');
 });
 await test('validation',async({api,panel,card,padding})=>{
  await api('open');
  const vertical=card('上下内边距');
  await vertical.locator('[data-custom]').fill('8');
  await vertical.locator('[data-direction-toggle]').click();
  const input=vertical.locator('[data-direction-input]').first();
  await input.fill('7');
  assert(await panel.locator('[data-act=add-opinion]').isDisabled());
  assert.equal(await input.getAttribute('aria-invalid'),'true');
  await input.fill('12');
  assert.deepEqual(await padding(),['12px','8px','24px','20px']);
  await vertical.locator('[data-part-row]').first().locator('[data-step="1"]').click();
  assert.deepEqual(await padding(),['16px','8px','24px','20px']);
  await panel.locator('[data-act=clear]').click();
  assert.deepEqual(await padding(),['4px','12px','24px','20px']);
  assert.equal((await api('state')).staged,0);
 });
 await test('corners',async({api,card,panel,values})=>{
  const r=await api('open','radius');
  assert.equal(r.groups.length,1);assert.equal(r.groups[0].parts.length,4);
  const corners=card('圆角');await corners.locator('[data-choice="8px"]').click();
  await corners.locator('[data-direction-toggle]').click();
  await corners.locator('[data-direction-input]').nth(2).fill('16');
  assert.deepEqual(await values(['border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius']),['8px','8px','16px','8px']);
  await panel.locator('[data-act=add-opinion]').click();
  assert.equal((await api('export')).ops.length,4);
 });
 await test('gap',async({api,card,values})=>{
  const r=await api('open','spacing');
  const c=card('行列间距');
  assert(r.groups.some(g=>g.label==='行列间距'));
  await c.locator('[data-choice="8px"]').click();await c.locator('[data-direction-toggle]').click();
  await c.locator('[data-direction-input]').last().fill('20');
  assert.deepEqual(await values(['row-gap','column-gap']),['8px','20px']);
 });
 await test('corner-columns',async({api,card,values})=>{
  const r=await api('open','radius');
  assert.deepEqual(r.groups.map(g=>g.label).sort(),['左侧圆角','右侧圆角'].sort());
  await card('右侧圆角').locator('[data-choice="8px"]').click();
  assert.deepEqual(await values(['border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius']),['12px','8px','12px','8px']);
 });
 await test('single-corner',async({api,card,values})=>{
  const r=await api('open','radius');
  assert.equal(r.groups.length,1);
  const c=card('圆角');
  await c.locator('[data-choice="8px"]').click();
  assert.deepEqual(await values(['border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius']),['8px','8px','8px','8px']);
 });
 await test('borders',async({api,panel,card,values,capture})=>{
  const r=await api('open','border');
  assert.deepEqual(r.groups.map(g=>g.label).sort(),['边框色','边框线宽','边框样式'].sort());
  const width=card('边框线宽');await width.locator('[data-choice="1px"]').click();
  await width.locator('[data-direction-toggle]').click();
  await width.locator('[data-direction-input]').first().fill('2');
  assert.deepEqual(await values(['border-top-width','border-bottom-width','border-right-width','border-left-width']),['2px','1px','1px','1px']);
  assert.deepEqual(await values(['border-left-style','border-left-color']),['dashed','rgb(170, 187, 204)']);
  await capture('04-border');
  await panel.locator('[data-act=add-opinion]').click();
  assert.equal((await api('export')).ops.length,4);
 });
 await test('manual-border',async({api,panel,values})=>{
  await api('open','border');
  const group=name=>panel.locator('[data-manual-parent]:visible').filter({hasText:name}).first();
  const color=group('边框色'),style=group('边框样式');
  await color.locator('[data-part=all]').fill('#112233');
  await style.locator('[data-part=all]').fill('dotted');
  await color.locator('[data-direction-toggle]').click();
  await color.locator('[data-direction-input][data-part="3"]').fill('#334455');
  assert.deepEqual(await values(['border-top-color','border-bottom-color','border-right-color','border-left-color']),['rgb(17, 34, 51)','rgb(17, 34, 51)','rgb(51, 68, 85)','rgb(17, 34, 51)']);
  assert.deepEqual(await values(['border-left-style','border-right-style','border-top-width']),['dotted','dotted','1px']);
  await panel.locator('[data-act=add-opinion]').click();
  assert.equal((await api('export')).ops.length,8);
 });
 await test('locked',async({api,panel,card})=>{
  await api('open','radius');
  const c=card('圆角');
  assert.equal(await c.locator('[data-custom]').count(),0);
  assert.match(await panel.locator('[data-manual-lock]').first().textContent(),/项目令牌 · 6px/);
  await c.locator('[data-direction-toggle]').click();
  assert.equal(await c.locator('[data-direction-input]').count(),0);
  assert.equal(await c.locator('[data-direction-fixed]').count(),4);
  await c.locator('[data-direction-fixed]').first().click();
  await panel.locator('[data-act=add-opinion]').click();
  const r=await api('export');assert.equal(r.ops.length,1);assert.equal(r.ops[0][2],'6px');
 });
 await test('single',async({api,panel})=>{
  const r=await api('open');assert.equal(r.groups.length,1);
  assert.equal(r.groups[0].label,'上内边距');
  assert.equal(await panel.locator('article[data-issue] [data-direction-toggle]').count(),0);
 });
 await test('different',async({api})=>{
  const r=await api('open');
  assert.equal(r.groups.length,2);assert(r.groups.every(g=>!g.parts));
  assert.deepEqual(r.groups.flatMap(x=>x.options).sort(),['12px','8px']);
 });
 await test('weak',async({api})=>{
  const r=await api('open','padding',false);
  assert.equal(r.groups.some(g=>g.label==='上下内边距'&&g.options.includes('8px')),false);
 });
 await test('multi',async({api,panel,page,values})=>{
  const r=await api('open','padding',false);
  // The standalone demo also has a wrapper with 22px padding and an independent
  // grid finding. Select by button evidence, then prove no wrapper was changed.
  const entries=r.groups.filter(g=>g.label==='上下内边距'&&g.evidence?.label==='按钮');
  assert.equal(entries.length,1);assert.equal(entries[0].locs.length,2);
  assert.deepEqual(entries[0].parts.map(p=>p.property),['padding-top','padding-bottom']);
  const wrapper=()=>page.locator(chromeMode?'#testHost':'#demoPage').evaluate(el=>getComputedStyle(el).padding);
  const before=await wrapper();
  await panel.locator('[data-issue="'+entries[0].id+'"] [data-choice="8px"]').click();
  await panel.locator('[data-act=add-opinion]').click();
  const ops=(await api('export')).ops;assert.equal(ops.length,4);
  assert.deepEqual([...new Set(ops.map(o=>o[0]))].sort(),['#cta3','#cta4']);
  assert.deepEqual(await values(['padding-left','padding-right'],4),['16px','16px']);
  assert.equal(await wrapper(),before);
  return {ops,wrapperPadding:before};
 });
 await test('uneven-set',async({api,panel,values})=>{
  const r=await api('open','padding',false);
  const group=r.groups.find(g=>g.label==='上下内边距'&&g.evidence?.label==='按钮');assert.equal(group.locs.length,1);
  await panel.locator('[data-issue="'+group.id+'"] [data-choice="8px"]').click();
  assert.deepEqual(await values(['padding-top','padding-bottom'],3),['4px','8px']);
  assert.deepEqual(await values(['padding-top','padding-bottom'],4),['8px','8px']);
 });
 const report={mode,chrome:browser.version(),sha256:createHash('sha256').update(readFileSync(chromeMode?join(ext,'content.js'):html)).digest('hex'),rows,errors};
 writeFileSync(join(out,mode+'.json'),JSON.stringify(report,null,2));
 console.log(rows.filter(r=>r.pass).length+'/'+rows.length,errors.slice(0,3));
 if(rows.some(r=>!r.pass)||errors.length)process.exitCode=1;
}finally{await context?.close();if(!session)await browser?.close();server.close();}

