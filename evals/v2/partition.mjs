// Run the exact standalone hierarchy implementation, including its family and label helpers.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
const html=readFileSync(process.argv[2]||'Point-to-AI-V2.0.html','utf8');
const code=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/g)].map(m=>m[1]).find(code=>code.includes('window.PTAI61={hierarchy,'));
const context={window:{}};
runInNewContext(code,context,{timeout:1000});
const {hierarchy:tree,family}=context.window.PTAI61;
const groupsCode=readFileSync(new URL('../../src/v085/grouping.js',import.meta.url),'utf8');
assert(html.includes(groupsCode));
const ctx={PTAI61:context.window.PTAI61,unique:a=>[...new Set(a)],sorted:a=>[...new Set(a)].sort(),
 valueAllowed:(task,value)=>task.options.includes(value),verifiedRecommendation:()=>''};
const directionGroups=runInNewContext(groupsCode+'\ndirectionGroups',ctx,{timeout:1000});
function groupsOf(rows){return [...directionGroups(rows)].filter(Boolean).map(x=>x.group);}
const sides=['top','bottom','left','right'];
const families=[
 ...['padding','margin'].map(p=>sides.map(s=>p+'-'+s)),
 ...['width','style','color'].map(p=>sides.map(s=>'border-'+s+'-'+p)),
 ['top-left','top-right','bottom-left','bottom-right'].map(c=>'border-'+c+'-radius'),
 ['row-gap','column-gap']
];
const names=groups=>Array.from(groups,g=>tree.parentName(g.map(i=>i.property)));
const fields=(props,values)=>props.map((property,i)=>({property,actual:values[i]+'px'}));
const report={sha256:createHash('sha256').update(html).digest('hex'),patterns:0,checked:{},examples:[]};
for(const props of families){
 const kind=family(props[0]);report.checked[kind]=0;
 // Every combination of missing longhands, reversed source order and four value patterns.
 for(let mask=1;mask<2**props.length;mask++){
  for(const values of [[8,8,8,8],[4,12,16,20],[4,4,8,8],[16,8,16,8]]){
   const sample=fields(props,values).filter((_,i)=>mask&(1<<i));
   const blocks=tree.partition(sample);
   assert.equal(blocks.flat().length,sample.length);
   for(const item of sample)assert.equal(blocks.flat().filter(t=>t===item).length,1);
   assert.deepEqual(names(blocks),names(tree.partition(sample.slice().reverse())));
   assert(tree.partition(sample,()=>false).every(g=>g.length===1));
   assert(blocks.every(g=>g.every(t=>family(t.property)===kind)));
   for(const block of blocks){
    if(block.length===4)assert(!['padding','margin'].includes(kind));
    if(block.length!==2)continue;
    const pair=block.map(t=>props.indexOf(t.property)).sort().join('');
    assert(['01','23'].includes(pair)||kind==='radius'&&['02','13'].includes(pair));
   }
   if(kind==='margin'||kind==='padding'){
    const count=(mask&3?1:0)+(mask&12?1:0);
    assert.equal(blocks.length,count);
   }
   report.patterns++;report.checked[kind]++;
  }
 }
}
const dimensions=['width','height','min-width','min-height','max-width','max-height','font-size','line-height','top','bottom','left','right'];
assert.equal(tree.partition(fields(dimensions,dimensions.map(()=>8))).length,dimensions.length);
const mixed=families.flatMap(props=>fields(props,[4,12,16,20]));
assert.deepEqual(names(tree.partition(mixed)),['上下内边距','左右内边距','上下外边距','左右外边距','边框线宽','边框样式','边框色','圆角','行列间距']);
// One verified declaration may already own several properties and several instances.
const shorthand={id:'src-group',category:'level',property:'padding-top',options:['8px'],
 targets:['#one','#two'].flatMap(locator=>fields(families[0],[4,12,24,20]).map(f=>({...f,locator})))};
const grouped=groupsOf([shorthand]);
assert.deepEqual(grouped.map(g=>g.label),['上下内边距','左右内边距']);
assert(grouped.every(g=>g.locs.length===2&&g.targets.length===4));
for(const g of grouped)for(const t of g.ts)assert(t.targets.every(x=>x.property===t.property));
const nested=fields(families[5],[4,4,4,4]).map((f,i)=>({...f,id:'inner'+i,category:'level',
 designGroup:'nested:outer:child',targets:[{...f,locator:'#outer'}],options:['12px']}));
const outer=groupsOf(nested);
assert.equal(outer.length,1);
assert.equal(outer[0].parts.length,4);
assert(outer[0].targets.every(t=>t.locator==='#outer'));
assert(groupsOf(nested.map((t,i)=>({...t,designGroup:'nested:outer:child'+i}))).every(g=>g.targets.length===1));
assert(groupsOf(nested.map(t=>({...t,ruleConflict:true}))).every(g=>!g.parts));
report.sharedSourceAndNested=true;
const change=(selector,property,actual,target)=>({target:{property,actual,target},operation:{anchor:{selector},pageId:'view'}});
for(const [entries,expected] of [
 [[change('#x','padding-top','4px','8px'),change('#x','padding-bottom','12px','8px')],'上下内边距 上 4px / 下 12px → 8px'],
 [[change('#x','padding-top','4px','8px'),change('#x','padding-bottom','12px','16px')],'上下内边距 上 4px → 8px，下 12px → 16px'],
 [[change('#x','padding-top','4px','8px'),change('#y','padding-bottom','12px','8px')],'上内边距 4px → 8px\n下内边距 12px → 8px']
]){
 assert.equal(tree.describe(entries),expected);
 report.examples.push(expected);
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2));
console.log(report.patterns+' direction patterns passed, plus cross-family, independent field and export assertions');

