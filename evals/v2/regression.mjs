// Run the existing offline suites on the same standalone artifact. Adapt old
// controls to the combined filter and the distinct pending / committed states.
import {readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
const temp=mkdtempSync(join(tmpdir(),'pointai-v2-'));
const cases=[
 ['states','v090/states.mjs','090'],['verify','v086/verify.mjs','086'],['interaction','v089/interaction.mjs','089'],
 ['cards','v087/cards.mjs','087'],['check','v089/check.mjs','089']
];
for(const [suite,file,version,subdir=''] of cases){
 if(process.argv[2]&&!process.argv.slice(2).includes(suite))continue;
 let source=readFileSync(resolve('evals',file),'utf8')
  .replace('../chrome-test.mjs',pathToFileURL(resolve('evals/chrome-test.mjs')).href)
  .replaceAll('V'+version+'.html','V2.0.html').replaceAll('PointToAIV'+version,'PointToAIV2')
  .replaceAll('evals/v'+version+'/results','evals/v2/results/ui').replaceAll("'"+version+"-","'090-")
  ;
 if(suite!=='states')source=source.replaceAll('data-attr=padding','data-attr=insets');
 if(suite==='cards'){
  source=source.replaceAll("filter('padding')","filter('insets')").replaceAll("filter('margin')","filter('insets')")
   .replace('await tab.hover();await page.waitForTimeout(220);',
   `await tab.hover();
    await page.waitForFunction(node=>node.matches(':hover')&&getComputedStyle(node.closest('#side'),'::after').opacity==='0.56',
     await tab.elementHandle(),{timeout:3000});`);
 }
 if(suite==='verify'){
  const expected={253:249,285:281,313:309,321:317,323:319,350:346,354:350};
  source=source.replace(/const geometry=\{[\s\S]*?\n\};/,g=>g.replace(/(\[\d+,)(\d+),/g,(_,p,y)=>p+(expected[y]??y)+','));
 }
 if(suite==='interaction'){
  source=source.replace('Number(state.attributes.padding.label)+Number(state.attributes.margin.label)','Number(state.attributes.insets.label)')
   .replace(/ for\(const kind of \['padding','margin'\]\)[\s\S]*?await panel.locator\('\[data-attr=insets\]'\).click\(\);/,
   ` assert.equal(await panel.locator('[data-attr=padding],[data-attr=margin]').count(),0);
     assert.equal((await toggle.innerText()).trim(),'边距');
     await panel.locator('[data-attr=insets]').click();
     assert.equal(await panel.locator('[data-issue]').count(),n);
     assert.deepEqual(new Set((await review()).groups.flatMap(g=>g.targets.map(t=>t.property.split('-')[0]))),new Set(['padding','margin']));
     pass('边距筛选与分组共用名称和计数，60% 图标和 8px 间隔');`);
 }
 if(suite==='check'){
  source=source.replace("assert.equal(a.edge,'rgb(41, 176, 144)',key);",`if(key!=='saved'){
   assert.equal(a.edge,'rgb(68, 0, 255)',key);assert(!a.saved&&!a.image);
   if(key==='recommend')assert((await el.locator('span').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('linear-gradient'));
   return;
  }
  assert.equal(a.edge,'rgb(41, 176, 144)',key);`)
  .replace("assert(!(await shape(choice('120px'))).image);","assert((await shape(choice('120px'))).image);");
 }
 source=source.replaceAll("await page.goto(", "await page.addInitScript(()=>{try{localStorage.setItem('point-to-ai:first-use:v1','done')}catch{}});await page.goto(").replace("blob:[^","data:[^");
 const script=join(temp,suite+'.mjs');
 writeFileSync(script,source);
 console.log('SUITE',suite);
 const result=spawnSync(process.execPath,[script],{stdio:'inherit',env:{...process.env,PTAI_REPORT_DIR:resolve('evals/v2/results/ui',subdir)}});
 if(result.error)throw result.error;
 if(result.status!==0)process.exitCode=1;
}
