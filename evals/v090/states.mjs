import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const dir=resolve('evals/v090/results'),file=resolve('Point-to-AI-V090.html'),url=pathToFileURL(file).href;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const out={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),chrome:browser.version(),passed:[],checks:{},errors:[]};
const page=await browser.newPage({viewport:{width:1440,height:852},locale:'zh-CN',offline:true,reducedMotion:'reduce'});
page.setDefaultTimeout(12000);
page.on('pageerror',e=>out.errors.push(e.message));
page.on('request',r=>{if(/^(https?|file):/.test(r.url())&&r.url().split('#')[0]!==url)out.errors.push(r.url())});
const side=page.locator('reviewlayer-root #side'),panel=side.locator('#pt57Panel');
const $=s=>panel.locator(s),act=a=>$('[data-act="'+a+'"]'),filter=k=>$('[data-attr="'+k+'"]');
const state=()=>page.evaluate(()=>PointToAIV090.getReviewState());
const pass=s=>{console.log('PASS',s);out.passed.push(s)};
const name=k=>join(dir,k+'.png');
const snap=async k=>{await page.mouse.move(1074,50);await page.waitForTimeout(200);await side.screenshot({path:name(k)})};
const cards=$('article[data-issue]'),first=cards.first(),choice=v=>first.locator('[data-choice="'+v+'"]');
const green='rgb(41, 176, 144)',purple='rgb(68, 0, 255)';
async function appearance(el,key){
 const a=await el.evaluate(e=>{
  const s=getComputedStyle(e),txt=getComputedStyle(e.querySelector('span,input')||e),a=getComputedStyle(e,'::after');
  return {border:s.borderTopColor,text:txt.color,gradient:txt.backgroundImage.includes('linear-gradient'),clip:txt.backgroundClip,
   saved:e.hasAttribute('data-added'),pending:e.getAttribute('aria-pressed')==='true'||e.hasAttribute('data-selected'),corner:a.backgroundImage!=='none'&&a.width==='16px'&&a.height==='10px'};
 });
 out.checks[key]=a;return a;
}
async function pending(el,key,gradient=false){
 const a=await appearance(el,key);
 assert(a.pending&&!a.saved&&!a.corner,key);assert.equal(a.border,purple,key);
 if(gradient)assert(a.gradient&&a.clip==='text',key);else assert.equal(a.text,purple,key);
}
async function saved(el,key){
 const a=await appearance(el,key);assert(a.saved&&a.corner&&!a.gradient,key);
 assert.equal(a.border,green,key);assert.equal(a.text,green,key);
}
async function steps(input,key,minus,plus){
 const a=await input.evaluate(e=>[e.previousElementSibling,e.nextElementSibling].map(b=>[b.disabled,getComputedStyle(b).opacity]));
 out.checks[key]={field:await input.inputValue(),states:a};
 assert.deepEqual(a,[minus,plus].map(enabled=>[!enabled,enabled?'1':'0.4']),key);
}
const trigger=async(input,n)=>input.locator('..').locator('[data-step="'+n+'"]').click();
async function checkInsets(key){
 const s=await state(),expected=s.groups.filter(g=>g.targets.some(t=>/^(padding|margin)-/.test(t.property)));
 const counts=[...new Set(expected.flatMap(g=>g.targets.map(t=>t.property.split('-')[0])))].sort();
 assert.deepEqual(counts,['margin','padding']);
 assert.equal(await $('[data-attr=padding],[data-attr=margin]').count(),0);
 assert.equal(await filter('insets').count(),1);assert.equal(await filter('insets').locator('small').innerText(),String(expected.length));
 assert.equal((await filter('insets').innerText()).replace(/\s+/g,''),'边距'+expected.length);
 const section=$('[data-audit-category=insets]');
 assert.equal(await section.locator('h3').count(),1);assert.equal((await section.locator('h3').innerText()).trim(),'边距');
 assert.equal(await section.locator('.p70cards>[data-issue]').count(),expected.length);
 await filter('insets').click();
 const ids=(await state()).groups.map(g=>g.id).sort();
 assert.deepEqual(ids,expected.map(g=>g.id).sort());assert.equal(await $('[data-toggle-category]').count(),0);
 out.checks[key]=ids.length;
 await snap(key);
}
try{
 await page.goto(url,{timeout:30000});await first.waitFor({timeout:30000});
 await snap('main');await checkInsets('page-insets');assert.equal(out.checks['page-insets'],17);
 pass('整个页面合并 10 组内边距和 7 组外边距，标签与标题一致');
 const manual=$('[data-manual-adjust]');
 if(!(await manual.evaluate(e=>e.open)))await manual.locator('>summary').click();
 const owner=manual.locator('.p72manualTarget').first();
 const names=await owner.locator(':scope > .p72manualFields .v85name').allTextContents();
 assert(names.some(x=>x.includes('内边距'))&&names.some(x=>x.includes('外边距')),names);
 const m=owner.locator('[data-manual-parent]').filter({hasText:'上下外边距'}).first().locator('[data-part=all]');
 await m.fill('0');await steps(m,'manual-zero',false,true);
 await m.fill('-4');await steps(m,'signed-margin',true,true);await trigger(m,1);assert.equal(await m.inputValue(),'0');
 await steps(m,'back-to-zero',false,true);await act('clear').click();
 pass('主动调整按元素合并两类边距，保留合法负外边距和零值限制');
 const regular=first.locator('[data-custom]');
 await steps(regular,'blank',false,false);
 await regular.focus();await page.keyboard.press('ArrowUp');assert.equal(await regular.inputValue(),'');
 await regular.fill('0');await steps(regular,'zero',false,true);await page.keyboard.press('ArrowDown');assert.equal(await regular.inputValue(),'0');
 await snap('zero');await trigger(regular,1);assert.equal(await regular.inputValue(),'4');await steps(regular,'positive',true,true);
 await trigger(regular,-1);assert.equal(await regular.inputValue(),'0');await steps(regular,'zero-again',false,true);
 await regular.fill('');await steps(regular,'cleared',false,false);
 const margin=cards.filter({has:page.locator('.p70cardTitle span',{hasText:'外边距'})}).first().locator('[data-custom]');
 await margin.fill('0');await steps(margin,'margin-zero',false,true);await margin.fill('');
 pass('自定义空值、零值、正值、清空、键盘及外边距减号边界');
 await regular.fill('8');await pending(regular.locator('..'),'custom-draft');
 await first.locator('[data-direction-toggle]').click();
 const parts=first.locator('[data-direction-input]');
 await parts.first().fill('0');await steps(parts.first(),'part-zero',false,true);
 await steps(regular,'mixed',false,false);
 await parts.first().fill('');await steps(parts.first(),'part-cleared',false,false);
 await parts.first().fill('12');await steps(parts.first(),'part-live',true,true);
 await pending(parts.first().locator('..'),'part-draft');await snap('separate');
 await act('clear').click();await filter('all').click();
 pass('分别调整同步混合值、清空及单边输入状态');
 const asset=$('[data-asset-dimension=width]').first();
 await asset.fill('');await steps(asset,'asset-cleared',false,false);
 await asset.fill('0');await steps(asset,'asset-zero',false,true);
 // The demo uses the project's icon sizes [16, 20, 24, 32].
 await asset.fill('16');await steps(asset,'asset-min',false,true);
 await trigger(asset,1);assert.equal(await asset.inputValue(),'20');await steps(asset,'asset-positive',true,true);
 await asset.fill('32');await steps(asset,'asset-max',true,false);
 await act('clear').click();await act('recommend').click();await snap('draft');
 await pending(choice('120px'),'adopted',true);
 const drafted=$('[data-choice][aria-pressed=true]');
 const bad=await drafted.evaluateAll(els=>els.filter(e=>getComputedStyle(e).borderTopColor!=='rgb(68, 0, 255)'||getComputedStyle(e.querySelector('span')).backgroundClip!=='text').length);
 assert.equal(bad,0);assert(await drafted.count()>1);assert.equal(await $('[data-added]').count(),0);
 assert.equal(await side.locator('#count').innerText(),'0');out.checks.adoptedCount=await drafted.count();
 pass('图标尺寸加减状态，批量采用推荐值保留渐变与紫色选框');
 await act('add-opinion').click();await snap('committed');
 await saved(choice('120px'),'committed');assert.equal(await side.locator('#count').innerText(),'1');
 assert.equal(await $('[data-choice][data-added]').count(),out.checks.adoptedCount);
 await choice('116px').click();await snap('editing');
 await saved(choice('120px'),'previous-opinion');await pending(choice('116px'),'editable');
 await act('clear').click();await saved(choice('120px'),'restored');
 assert.equal((await appearance(choice('116px'),'reverted')).pending,false);
 await choice('116px').click();await act('add-opinion').click();await snap('updated');
 await saved(choice('116px'),'updated');assert.equal((await appearance(choice('120px'),'replaced')).saved,false);
 assert.equal(await first.locator('.p70cardValue').innerText(),'118 px');
 assert.equal(await side.locator('#count').innerText(),'1');
 pass('添加后才变绿，已保存和试选可区分，复原与更新同步，原值始终保留');
 await first.locator('[data-custom]').fill('124');await pending(first.locator('.p67stepper'),'custom-edit');
 await act('add-opinion').click();await saved(first.locator('.p67stepper'),'custom-saved');
 await trigger(first.locator('[data-custom]'),1);await pending(first.locator('.p67stepper'),'custom-again');
 await act('clear').click();await saved(first.locator('.p67stepper'),'custom-restored');
 pass('自定义数值提交、继续调整和放弃草稿');
 await page.evaluate(async()=>{
  const rect=document.querySelector('[data-label="进行中卡片"]').getBoundingClientRect();
  PointToAIRulerDemo.chooseArea(rect.left-2,rect.top-2,rect.right+2,rect.bottom+2);
  await PointToAIV090.openPanel('selected');
 });
 await first.waitFor();assert.equal((await state()).scope,'selected');await snap('current-selection');
 await checkInsets('selected-insets');
 assert.deepEqual(out.errors,[]);pass('当前选区同一边距入口，保留两类属性，离线无异常');
} catch(e){
 out.failure=String(e);await page.screenshot({path:name('state-error')}).catch(()=>{});throw e;
} finally{
 writeFileSync(join(dir,'states.json'),JSON.stringify(out,null,2));await browser.close();
}
