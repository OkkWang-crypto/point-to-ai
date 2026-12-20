
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const file=resolve('Point-to-AI-V2.0.html'),url=pathToFileURL(file).href,dir=resolve('evals/v2/results/tour');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const out={chrome:browser.version(),sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),errors:[],passed:[]};
const pass=name=>{out.passed.push(name);console.log('PASS',name)};
async function exercise(layout){
const page=await browser.newPage({viewport:{width:1440,height:852},locale:'zh-CN',offline:true,reducedMotion:layout?'reduce':'no-preference'});
page.setDefaultTimeout(5500);
page.on('pageerror',e=>{out.errors.push(e.message);console.log('Error:',e.message)});
page.on('request',r=>{if(/^(file|https?):/.test(r.url())&&r.url().split('#')[0]!==url)out.errors.push(r.url())});
const root=page.locator('reviewlayer-root'),el=sel=>root.locator(sel),guide=el('#pt92Guide'),side=el('#side'),panel=el('#pt57Panel'),help=el('#pt92Help');
const next=el('.g-next'),back=el('.g-back'),skip=el('.g-skip'),card=el('.g-card'),cta=el('#ptaiSelectionAudit');
const check=async(step,phase)=>{await el('#pt92Guide[data-step="'+step+'"]'+(phase?'[data-phase="'+phase+'"]':'')).waitFor();};
const wait=ms=>page.waitForTimeout(ms);
const snap=async(key,ms=240)=>{await wait(ms);await page.screenshot({path:join(dir,key+'.png')})};
const dump=async()=>console.log(await page.evaluate(()=>{const root=document.querySelector('reviewlayer-root')?.shadowRoot,q=s=>root?.querySelector(s),kind=s=>{const el=q(s);if(!el)return null;const r=el.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),getComputedStyle(el).pointerEvents]};return {session:window.ReviewLayerSession?.getStatus(),text:q('.g-card')?.innerText,phase:q('#pt92Guide')?.dataset.phase,tab:q('#side')?.dataset.pt63Tab,checked:q('#ptaiEnterMeasure')?.getAttribute('aria-checked'),hit:kind('#ptaiV026Hit'),card:kind('.g-card'),cta:kind('#ptaiSelectionAudit'),origin:kind('.g-focus'),action:kind('.g-action'),panel:kind('#pt57Panel'),issues:root?.querySelectorAll('#pt57Panel [data-issue]').length,op:window.ReviewLayerSession?.getOpinionCount(),foot:q('#pt57Panel .foot')?.innerText,body:q('#pt57Panel .body')?.innerText.slice(0,115)}}));
const drag=async(x,y,X,Y)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(X,Y,{steps:12});await page.mouse.up()};
const seen=()=>page.evaluate(()=>localStorage.getItem('point-to-ai:first-use:v1'));
try{
 await page.goto(url);await check(1);
 await panel.locator('article[data-issue]').first().waitFor();
 if(!layout){
 await snap('step-1');
 assert.equal(await seen(),'shown');pass('First run displays the two real tabs');
 await next.click();await check(2,'drag');await snap('step-2',1550);
 const box=await page.locator('#demoPage .stats>.card').nth(1).boundingBox();
 assert.equal(await el('.g-cursor').isVisible(),true);
 await drag(box.x-6,box.y-6,box.x+box.width+6,box.y+box.height+6);
 await check(2,'ready');await cta.waitFor();await snap('selected');pass('Real drag exposes the native review action');
 await cta.click();await check(3);await panel.locator('[data-ptai-audit-waiting]').waitFor({state:'hidden'});await snap('step-3');
 assert.equal(await panel.locator('[data-scope=selected]').getAttribute('aria-selected'),'true');
 out.selectionGroups=await panel.locator('article[data-issue]').count();assert.ok(out.selectionGroups>0);
 pass('Current selection has '+out.selectionGroups+' groups');
 const save=panel.locator('[data-act=add-opinion]'),recommend=panel.locator('[data-act=recommend]');
 if(await recommend.isVisible()&&await recommend.isEnabled())await recommend.click();
 else await panel.locator('button[data-recommended]:enabled').first().click();
 await check(3,'pending');await snap('pending');assert.equal(await save.isEnabled(),true);assert.equal(await page.evaluate(()=>ReviewLayerSession.getOpinionCount()),0);
 assert.ok(await panel.locator('[data-choice][aria-pressed=true]:not([data-added])').count()>0);
 pass('Choices remain pending until the actual add action');
 await save.click();await check(3,'saved');await snap('added');
 assert.ok(await page.evaluate(()=>ReviewLayerSession.getOpinionCount())>0);
 assert.ok(await panel.locator('[data-choice][data-added]').count()>0);
 await next.click();await check(4,'list');await snap('step-4',3300);
 assert.equal(await side.getAttribute('data-pt63-tab'),'opinions');
 pass('Real review results saved and visible in Changes');
 await next.click();await guide.waitFor({state:'hidden'});assert.equal(await seen(),'done');
 assert.ok(await page.evaluate(()=>ReviewLayerSession.getOpinionCount())>0);
 pass('Done preserves the user’s changes');
 await page.reload();await wait(1100);assert.equal(await guide.isVisible(),false);pass('No repeat on reload');
 await help.click();await check(1);await next.click();await check(2);await next.click();await check(2,'ready');
 await next.click();await check(3);await back.click();await check(2);await back.click();await check(1);
 await skip.click();await guide.waitFor({state:'hidden'});assert.equal(await seen(),'skipped');
 pass('Help, example selection, back and skip');
 await page.reload();await wait(650);assert.equal(await guide.isVisible(),false);
 await page.emulateMedia({reducedMotion:'reduce'});
 await help.click();await next.click();await check(2);
 await drag(181,201,192,212);await check(2,'retry');
 assert.equal(await el('.g-cursor').evaluate(e=>getComputedStyle(e).animationName),'none');
 await next.click();await check(2,'ready');await page.keyboard.press('Escape');await guide.waitFor({state:'hidden'});
 assert.ok(await cta.isVisible());pass('Retry after an empty marquee, reduced motion and Escape preserve the selection');
 await page.evaluate(()=>localStorage.removeItem('point-to-ai:first-use:v1'));
 await page.reload();await wait(650);assert.equal(await guide.isVisible(),false);pass('Existing feedback suppresses first-use prompts');
 return;
 }
 await el('#pt63Tabs [data-tab=opinions]').click();await check(4,'write');
 await snap('empty');await back.click();await check(1);
 await el('#pt63Tabs [data-tab=audit]').click();await check(2);
 await page.mouse.move(905,531);await wait(5300);
 assert.equal(await el('#pt63Tabs').isVisible(),true);pass('Manual tab navigation, empty view and no idle collapse');
 await page.keyboard.press('Escape');
 await help.click();await el('#pt63Tabs [data-tab=opinions]').click();await check(4);
 await el('#globalAdd').click();await el('#composer.open').waitFor();
 await guide.waitFor({state:'hidden'});pass('Opening the editor dismisses the guide');
 await page.reload();await wait(700);await help.click();await check(1);
 for (const language of ['en','zh-TW','ja','ko','de','fr','es','pt-BR','zh-CN']){
   await page.evaluate(lang=>ReviewLayerSession.setLanguage(lang),language);await wait(140);
   const title=await el('#pt92Title').innerText();
   if(language!=='zh-CN')assert.notEqual(title,'欢迎使用 Point to AI');
   if(language==='en')await snap('english');
 }
 pass('Guide follows all nine preview locales');
 out.layouts=[];
 for(const [width,height] of [[1280,720],[1024,700],[768,640],[560,680],[390,844]]){
   await page.setViewportSize({width,height});
   await wait(380);
   if(!await guide.isVisible())await help.click();
   for(let i=1;i<=4;i++){
    await wait(200);
    const geometry=await page.evaluate(()=>{const root=document.querySelector('reviewlayer-root').shadowRoot,el=s=>root.querySelector(s),box=s=>{const r=el(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};return {phase:el('#pt92Guide').dataset.phase,card:box('.g-card'),focus:box('.g-focus'),help:box('#pt92Help'),logo:box('.side-head-left h2'),mode:box('.mode-control'),side:box('#side'),target:box('.g-action'),overflow:el('.g-inner').scrollWidth-el('.g-inner').clientWidth};});
    out.layouts.push({width,height,...geometry});
    if(i===1)console.log('Viewport',width,geometry.help,geometry.logo,geometry.mode,geometry.side);
    assert.ok(geometry.help[0]+geometry.help[2]<=geometry.mode[0],'Help overlaps the switch');
    if(i===3&&width>=560)assert.ok(geometry.card[0]+geometry.card[2]<geometry.side[0],'Panel obscured');
    const [x,y,w,h]=geometry.card;assert.ok(x>=0&&x+w<=width+1&&y>=0&&y+h<=height+1&&h>0&&geometry.overflow<=1,JSON.stringify(geometry));
    if(width===390||width===768||width===560)await snap('width-'+width+'-'+i,10);
    await next.click();
    if(i===2&&await el('#pt92Guide[data-phase=ready]').isVisible()){await next.click();await check(3)}
    if(i===2)await panel.locator('[data-ptai-audit-waiting]').waitFor({state:'hidden'});
   }
   await guide.waitFor({state:'hidden'});
 }
 pass('All four cards stay in the viewport at five more window sizes');
 assert.deepEqual(out.errors,[]);
} catch(e){await snap('failure',0);await dump();throw e}
finally{await page.context().close()}
}
try{if(!process.argv.includes('--layouts'))await exercise(false);await exercise(true)}
finally{writeFileSync(join(dir,'results.json'),JSON.stringify(out,null,2));await browser.close()}
