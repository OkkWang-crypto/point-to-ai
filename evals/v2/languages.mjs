import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const file=resolve('Point-to-AI-V2.0.html'),dir=resolve('evals/v2/results');
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1440,height:880},offline:true});
page.setDefaultTimeout(8000);
const $=s=>page.locator('reviewlayer-root').locator(s),sleep=n=>page.waitForTimeout(n);
const tags=['en','de','fr','es','pt-BR','ko','ja','zh-TW','zh-CN'];
const report={browser:browser.version(),errors:[],rows:[],left:[],attrs:[],clipped:[],outside:[],latency:[]};
page.on('pageerror',e=>report.errors.push(e.message));
const snap=async(key,locator=$('#side'))=>locator.screenshot({path:join(dir,key+'.png'),animations:'disabled'});
async function inspect(stage,width=1440){
 const batch=await page.evaluate(async({tags,stage,width})=>{
  const sleep=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const s=document.querySelector('reviewlayer-root').shadowRoot;
  const out=[];
  for(const lang of tags){
   const now=performance.now();
   ReviewLayerSession.setLanguage(lang);
   const script=performance.now()-now;
   await sleep();
   const box=s.querySelector('#side').getBoundingClientRect(),missing=[],attrs=[],clipped=[],outside=[];
   const open=el=>{const r=el.getBoundingClientRect();return r.height>0&&r.width>0&&getComputedStyle(el).visibility==='visible';};
   const audit=el=>el.closest('#side,#pt92Guide,#composer,#ptaiV026Rail,#ptaiSelectionAudit,#pt61ObjectBar,#deleteConfirm,#rlToast,#composerUnsaved,#imagePreview,#unsavedConfirm,#ptaiReviewModeNotice,#rlOverlay');
   const han=t=>lang!=='zh-CN'&&lang!=='zh-TW'&&lang!=='ja'&&/[\u3400-\u9fff]/.test(t);
   const id=el=>el.id||el.className?.toString()||el.dataset.act||el.nodeName;
   const walker=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){
    const n=walker.currentNode,el=n.parentElement,t=n.nodeValue.trim();
    if(!el||!t||el.closest('script,style,textarea,svg,.chip-label,.rl-view-path,.review-note:not([data-translated-summary]),#resultText')||!audit(el)||!open(el))continue;
    if(han(t))missing.push([id(el),t.slice(0,150)]);
    const range=document.createRange();range.selectNodeContents(n);const r=range.getBoundingClientRect();
    const field=el.closest('button,[role=tab],.empty-step,.p70card,.p61summary,.review-card,.g-card,#modeHint,#composer,.rl-export-menu');
    if(!field||!open(field)||el.closest('.review-note,.review-title,.result-body,.sr-only,.p70diagram,.rl-drag-handle'))continue;
    const border=field.getBoundingClientRect();
    if(r.width&&r.height&& (r.left<border.left-2||r.right>border.right+2||r.top<border.top-4||r.bottom>border.bottom+4||el.clientWidth>10&&el.scrollWidth-el.clientWidth>2&&getComputedStyle(el).overflowX==='hidden')){
      clipped.push([id(el),t.slice(0,45),Math.round(r.width),Math.round(border.width),Math.round(r.height),Math.round(border.height)]);
    }
   }
   for (const el of s.querySelectorAll('button,[role=tab],input,textarea,select,[data-rl-tooltip],.p70card,.p61summary,.empty-step,.g-card')){
    if(!audit(el)||!open(el)||el.closest('svg,.sr-only,[data-ptai-audit-waiting]'))continue;
    if(han(el.placeholder))attrs.push(el.placeholder);
    for(const a of ['data-rl-tooltip','aria-label','aria-description','title']){
     const val=el.getAttribute(a);
    if(han(val)&&!(el.closest('#chips,#rlTargetNodes')&&val.includes(' · ')&&!han(val.split(' · ')[0])))attrs.push(val.slice(0,125));
    }
    const r=el.getBoundingClientRect();
    if((el.closest('#side')&&(r.left<box.left-1||r.right>box.right+1)||r.left<-1||r.right>innerWidth+1)&&!el.closest('.review-note,.rl-sr-only,.sr-only,.result-body')&&r.width>3)outside.push([id(el),Math.round(r.left),Math.round(r.right)]);
   }
   const txt=s.querySelector('#pt63Tabs [data-tab=audit]').textContent;
   out.push({stage,lang,width,txt,script,missing,attrs,clipped,outside});
  }
  return out;
 },{tags,stage,width});
 for(const {stage,lang,width,txt,script,missing,attrs,clipped,outside} of batch){
  report.rows.push([stage,lang,width,txt]);report.latency.push(script);
  for(const [name,values] of Object.entries({left:missing,attrs,clipped,outside}))for(const entry of values){
   if(!report[name].some(x=>JSON.stringify(x.slice(3))===JSON.stringify([entry])))report[name].push([stage,lang,width,entry]);
  }
 }
 console.log(stage,width,report.left.length,report.attrs.length,report.clipped.length,report.outside.length);
}
async function lang(code){await page.evaluate(l=>ReviewLayerSession.setLanguage(l),code);await sleep(120)}
try{
 await page.goto(pathToFileURL(file).href,{timeout:30000});await $('#pt57Panel [data-issue]').first().waitFor({timeout:30000});
 await inspect('guide');await $('.g-skip').click();
 for(const tag of tags){
  for(const phase of ['确定审查范围','等待页面字体','核对固定属性','识别组件与布局','核对共享样式与变量','审查组件属性','比对规范与样式来源','整理可调整属性','整理审查结果','审查完成']){
   const label=await page.evaluate(([p,t])=>ReviewLayerI18n.translate(p+' 42%',t),[phase,tag]);
   if(!['zh-CN','zh-TW'].includes(tag))assert.notEqual(label,phase+' 42%',tag+' '+phase);
   assert.ok(label.endsWith('42%'));
  }
 }
 assert.ok((await page.evaluate(()=>ReviewLayerSession.openComposerForElements([...document.querySelectorAll('#demoPage .stats>.card')].slice(0,2)))).ok);
 await $('#pt66AdvancedToggle').click();
 for(const name of ['size','radius','spacing','color','shadow','border','alignment','font']){
  await $('#pt44Properties input[value="'+name+'"]').locator('..').click();
  await inspect('details-'+name);
 }
 await lang('de');await snap('de-editor',$('#composer'));
 await lang('en');await $('#pt46Adopt').click();const suggestion=await $('#note').inputValue();
 assert.match(suggestion,/Font size/);assert.doesNotMatch(suggestion,/[\u3400-\u9fff]/);
 await lang('es');assert.equal(await $('#note').inputValue(),suggestion);
 await lang('zh-CN');await $('#closeComposer').click();await $('#discardUnsaved').click();
 await $('#composer.open').waitFor({state:'hidden'});
 await $('#pt57Panel [data-act=more-properties]').click();
 await inspect('all');
 await $('#pt57Panel [data-direction-toggle]').first().click();
 await inspect('parts');
 await lang('de');await snap('de-audit');
 await lang('zh-CN');
 await $('#pt57Panel [data-act=recommend]').click();await inspect('pending');
 await $('#pt57Panel [data-act=add-opinion]').click();await inspect('added');
 await $('#pt63Tabs [data-tab=opinions]').click();await inspect('list');
 await lang('en');await snap('en-list');await lang('zh-CN');
 await $('#globalAdd').click();await $('#note').fill('设计审查 — User text 👩🏽‍🎨');await inspect('editor');assert.equal(await $('#note').inputValue(),'设计审查 — User text 👩🏽‍🎨');
 await $('#saveBtn').click();await $('#composer.open').waitFor({state:'hidden'});await $('#reviewList [data-del]').last().click();await $('#deleteConfirm').waitFor();await inspect('delete');await $('#cancelDelete').click();
 await page.reload();await sleep(350);
 await $('#pt63Tabs [data-tab=opinions]').click();
 if(await $('#clearAll').isEnabled()){await $('#clearAll').click();await inspect('clear');await $('#confirmDelete').click()}
 await sleep(240);await inspect('empty');
 await lang('fr');await snap('fr-empty');await lang('zh-CN');
 for(const width of [1024,640,560]){
  await page.setViewportSize({width,height:740});await sleep(170);
  await inspect('empty',width);
  await $('#pt63Tabs [data-tab=audit]').click();
  await $('#pt57Panel [data-scope=page]').click();
  await $('#pt57Panel [data-issue]').first().waitFor({timeout:20000});
  await sleep(160);
  await inspect('narrow',width);await lang('es');await snap('es-'+width);await lang('zh-CN');
  await $('#pt63Tabs [data-tab=opinions]').click();
 }
 for(const field of ['errors','left','attrs','clipped','outside'])assert.deepEqual(report[field],[],field);
} catch(e){console.log(e.message);await page.screenshot({path:join(dir,'languages-debug.png')}).catch(()=>{});throw e}
finally{
 writeFileSync(join(dir,'languages.json'),JSON.stringify(report,null,2));
 console.log('scan',report.rows.length,report.errors,report.left.length,report.attrs.length,report.clipped.length,report.outside.length);
 await browser.close();
}
