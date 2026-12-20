import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const file=resolve('Point-to-AI-V089.html'),url=pathToFileURL(file).href,dir=resolve('evals/v089/results');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:852},offline:true,locale:'zh-CN',reducedMotion:'reduce'});
const out={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),chrome:browser.version(),passed:[],errors:[],actions:{},fonts:{}};
page.setDefaultTimeout(7000);
page.on('pageerror',e=>out.errors.push(e.message));
page.on('request',r=>{if(/^(https?|file):/.test(r.url())&&r.url().split('#')[0]!==url)out.errors.push(r.url())});
const pass=key=>{out.passed.push(key);console.log('PASS',key)};
const $=q=>page.locator('reviewlayer-root '+q),rail=$('#ptaiV026Rail'),switcher=$('#ptaiEnterMeasure'),dock=$('#ptaiToolbarRestore'),grab=$('#ptaiToolbarHandle');
const side=$('#side'),op=$('#pt63Tabs [data-tab=opinions]'),audit=$('#pt63Tabs [data-tab=audit]'),notice=$('#ptaiReviewModeNotice');
const panel=$('#pt57Panel'),first=panel.locator('article[data-issue]').first(),review=()=>page.evaluate(()=>PointToAIV089.getReviewState());
const path=name=>join(dir,name+'.png'),wait=ms=>page.waitForTimeout(ms);
const rest=async()=>{await page.mouse.move(6,702);await wait(160)};
const snap=async(name,el=side)=>{await rest();await el.screenshot({path:path(name)})};
const action=async (name,on,isDock=false)=>{
 await wait(130);
 const s=await side.evaluate(el=>{
  const sr=el.getRootNode(),rail=sr.getElementById('ptaiV026Rail'),message=sr.getElementById('ptaiReviewModeNotice');
  const style=getComputedStyle(message),b=message.getBoundingClientRect();
  return {active:PointToAIRulerDemo.getUIState().active,tab:el.dataset.pt63Tab,
   toggle:sr.getElementById('ptaiEnterMeasure').getAttribute('aria-checked'),
   layer:sr.getElementById('ptaiV026Layer').classList.contains('on'),
   height:rail.offsetHeight,width:rail.offsetWidth,docked:!!sr.getElementById('ptaiToolbarRestore').offsetWidth,
   tabActive:el.querySelector('#pt63Tabs [aria-selected=true]').dataset.tab,
   text:message.innerText,top:b.top,center:b.left+b.width/2,size:style.fontSize,ink:style.color,paper:style.backgroundColor,
   count:sr.querySelectorAll('#ptaiReviewModeNotice:not([hidden])').length};
 });
 out.actions[name]=s;
 assert.deepEqual([s.active,s.toggle,s.layer,s.docked],[on,String(on),on,isDock]);
 assert.equal(s.tab,on?'audit':'opinions');assert.equal(s.tabActive,s.tab);
 assert.deepEqual([s.width,s.height],isDock?[0,0]:[64,on?603:75]);
 assert.equal(s.count,1);assert.equal(s.text,on?'设计审查模式已开启':'设计审查模式已关闭');
 assert(Math.abs(s.center-720)<.1&&s.top===16);
 assert.deepEqual([s.size,s.ink,s.paper],['16px','rgb(0, 0, 0)','rgb(255, 255, 255)']);
};
const type=async (key,selector,weight)=>{
 const a=await $(selector).first().evaluate(e=>{
  const c=getComputedStyle(e);return {weight:c.fontWeight,face:c.fontFamily,size:c.fontSize,ink:c.color};
 });
 out.fonts[key]=a;assert.equal(+a.weight,weight,key);
};
async function radius(){
 assert.equal(await side.evaluate(e=>{const c=getComputedStyle(e);return [c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomRightRadius,c.borderBottomLeftRadius].join('/')}),'16px/16px/16px/16px');
}
try{
 await page.goto(url,{timeout:30000});await first.waitFor({timeout:30000});await rest();
 await radius();assert(await notice.isHidden());
 await type('filter','#pt57Panel [data-attr=size]',500);
 await type('filter-number','#pt57Panel [data-attr=size] small',500);
 await type('active-filter','#pt57Panel [data-attr=all]',600);
 await type('scope','#pt57Panel [data-scope=page]',600);
 await type('category','#pt57Panel [data-toggle-category=size]',600);
 await type('audit-title','#pt57Panel .p70cardTitle',600);
 await type('direction','#pt57Panel [data-direction-toggle]',500);
 await type('reading','#pt57Panel .p70cardValue',500);
 await type('choice','#pt57Panel [data-choice=""]',500);
 await type('recommend','#pt57Panel [data-act=recommend]',700);
 pass('文字层级与面板圆角');
 const group=panel.locator('[data-audit-category=insets]'),state=await review();
 out.sections=await panel.locator('[data-toggle-category]').evaluateAll(list=>list.map(el=>{
  const icon=el.querySelector('[data-audit-icon]'),label=el.lastElementChild;
  const sr=el.getRootNode(),source=sr.querySelector('[data-layer="'+icon.dataset.auditIcon+'"]');
  return {name:el.innerText.trim(),match:getComputedStyle(icon).backgroundImage===getComputedStyle(source).getPropertyValue('--glyph').trim(),
   alpha:getComputedStyle(icon).opacity,gap:label.getBoundingClientRect().x-icon.getBoundingClientRect().right};
 }));
 assert(out.sections.every(i=>i.match&&i.alpha==='0.6'&&i.gap===8),JSON.stringify(out.sections));
 assert.equal(await group.count(),1);assert.equal(await group.locator('h3').count(),1);
 const cards=group.locator('.p70cards > [data-issue]'),n=await cards.count();
 assert.equal(n,Number(state.attributes.padding.label)+Number(state.attributes.margin.label));
 assert.equal(await panel.locator('[data-issue]').count(),state.groups.length);
 await panel.locator('[data-toggle-category=size]').click();await panel.locator('[data-toggle-category=spacing]').click();
 await snap('groups');
 const toggle=group.locator('[data-toggle-category]');
 await toggle.click();assert(!await cards.first().isVisible());await toggle.click();assert(await cards.first().isVisible());
 for(const kind of ['padding','margin']){
  await panel.locator('[data-attr="'+kind+'"]').click();
  assert.equal(await panel.locator('[data-issue]').count(),Number(state.attributes[kind].label));
  assert((await review()).groups.every(g=>g.targets.every(t=>t.property.startsWith(kind+'-'))));
 }
 pass('共用工具栏原图标，60% 不透明度、8px 间隔，内外边距单层显示和独立筛选');
 await panel.locator('[data-attr=padding]').click();
 const detailed=panel.locator('article[data-compound]').first(),detail=detailed.locator('[data-direction-toggle]');
 assert.equal(await detail.innerText(),'分别调整');
 await detailed.locator('[data-custom]').fill('8');await detail.click();
 const children=detailed.locator('[data-direction-input]');
 assert.equal(await children.count(),2);assert.deepEqual(await children.evaluateAll(es=>es.map(e=>e.value)),['8','8']);
 await children.last().fill('16');await snap('directions');
 await detail.click();assert.equal(await detail.innerText(),'分别调整');assert.equal(await detailed.locator('[data-split-summary]').innerText(),'上 8px · 下 16px');
 pass('分别调整、上下统一数值和独立编辑');
 await page.evaluate(()=>{
  const e=document.querySelector('reviewlayer-root').shadowRoot.getElementById('ptaiReviewModeNotice');
  window.timing=[];
  new MutationObserver(()=>{window.timing.push([performance.now(),e.hidden])}).observe(e,{attributes:true,attributeFilter:['hidden']});
 });
 await switcher.click();await action('off',false);await rest();await page.screenshot({path:path('mode-off')});await radius();
 await notice.waitFor({state:'hidden',timeout:5000});
 out.duration=await page.evaluate(()=>window.timing[1][0]-window.timing[0][0]);
 assert(out.duration>2900&&out.duration<3450);
 await audit.click();await action('viaTab',true);await rest();await page.screenshot({path:path('mode-on')});
 assert.equal(await detailed.locator('[data-split-summary]').innerText(),'上 8px · 下 16px');
 await panel.locator('[data-act=clear]').click();
 pass('开关关闭、切换修改意见、通知时长、点击审查 Tab 恢复和草稿保留');
 await switcher.click();await action('offAgain',false);await switcher.click();await action('viaSwitch',true);
 await grab.dblclick();await action('hide',false,true);await audit.click();await action('dockedTab',true);
 await grab.dblclick();await action('hideAgain',false,true);await dock.click();await action('viaDock',true);
 await page.keyboard.press('Alt+m');await action('shortcut',false);await op.focus();await page.keyboard.press('End');await action('keyboard',true);
 pass('直接开启、双击手柄、从停靠状态点 Tab 或恢复、键盘操作与快速连点');
 await panel.locator('[data-attr=size]').click();await first.locator('[data-choice="120px"]').click();
 await panel.locator('[data-act=add-opinion]').click();await op.click();
 await $('#rlToast[data-audit-feedback]').waitFor({state:'hidden',timeout:18000});
 await type('opinion-title','#reviewList .review-title',600);await type('opinion-body','#reviewList .review-note',400);
 if(await $('#toggleResult').getAttribute('aria-expanded')!=='true')await $('#toggleResult').click();
 const regen=$('#makeChatGPT');await regen.waitFor();await snap('instructions');
 const icon=await side.evaluate(el=>{
  const s=getComputedStyle(el.querySelector('[data-act=run]'),'::after'),b=getComputedStyle(el.querySelector('#makeChatGPT'),'::before');
  return {same:b.backgroundImage===s.backgroundImage&&b.backgroundImage!=='none',a:s.width,b:b.width};
 });
 out.refresh=icon;assert.deepEqual(icon,{same:true,a:'20px',b:'16px'});
 await regen.click();await wait(350);assert.equal(await $('#count').innerText(),'1');
 pass('指令刷新与审查刷新共用同一资源，实际重新生成保留意见');
 await $('#globalAdd').click();await $('#note').waitFor();await type('editor-input','#note',500);
 await type('editor-title','#composer .composer-title',700);
 await snap('composer',$('#composer'));
 await $('#closeComposer').click();
 await $('#reviewList .review-card').first().hover();
 await $('#reviewList [data-del]').first().click();await $('#deleteConfirm').waitFor();
 await type('delete-title','#deleteConfirm h3',700);
 await type('delete-button','#confirmDelete',600);
 await snap('delete-confirm',$('#deleteConfirm'));
 await $('#cancelDelete').click();assert.equal(await $('#count').innerText(),'1');
 pass('编辑器输入框与已保存意见各用控件与正文字重，确认框标题和操作层级一致，取消保留意见');
 assert.deepEqual(out.errors,[]);
}catch(e){
 console.error(String(e).slice(0,510));out.failure=String(e).slice(0,1100);await page.screenshot({path:path('debug')});throw e;
}finally{
 writeFileSync(join(dir,'interaction.json'),JSON.stringify(out,null,2));await browser.close();
}

