import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)(process.env.PTAI_PLAYWRIGHT||'playwright-core');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-webgl']});
const output={chrome:browser.version(),errors:[]};
try{
 for(const [label,file] of [['before','evals/v2/work/preclip.html'],['release','Point-to-AI-V2.0.html']]){
  if(!existsSync(file)&&label==='before')continue;
  const page=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>output.errors.push(e.message));
  await page.goto(pathToFileURL(resolve(file)).href+'#test');
  await page.waitForFunction(()=>window.PointToAIV056?.detectClipping);
  const rows=await page.evaluate(()=>{
   const demo=document.querySelector('#demoPage');
   const cases=[
    ['nested-scroll-y','hidden','auto',0,215,0,0,[]],
    ['nested-scroll-x','hidden','auto',215,0,0,0,[]],
    ['both-axes','clip','scroll',214,211,0,0,[]],
    ['partially-scrolled-out','hidden','auto',0,95,0,0,[]],
    ['after-scrolling','clip','auto',0,245,230,0,[]],
    ['clipped-by-parent','hidden','visible',0,95,0,0,['outer:y']],
    ['scrollport-cut-by-wrapper','hidden','auto',0,88,0,20,['outer:y']],
    ['inner-clip','auto','hidden',88,0,0,0,['inner:x']],
    ['nested-clip-once','hidden','clip',0,135,0,0,['inner:y']],
    ['fully-inside','hidden','hidden',40,45,0,0,[]],
    ['visible-overflow','visible','visible',132,142,0,0,[]]
   ];
   return cases.map(([name,outer,inner,x,y,scroll,offset,expected])=>{
    const node=document.createElement('div');node.style.cssText='position:absolute;top:10px;left:10px;width:100px;height:100px;background:white;overflow:'+outer;
    node.innerHTML='<div style="position:relative;top:'+offset+'px;width:100px;height:100px;overflow:'+inner+'"><div style="position:absolute;left:'+x+'px;top:'+y+'px;width:24px;height:24px;background:red">A</div></div>';
    demo.append(node);
    node.firstChild.scrollTop=scroll;
    const clips=PointToAIV056.detectClipping(node.firstChild.firstChild).clips;
    const actual=clips.filter(c=>c.status==='candidate').map(c=>(c.ancestor===node?'outer':c.ancestor===node.firstChild?'inner':'other')+':'+c.axis);
    node.remove();
    return {name,expected,actual,pass:JSON.stringify(actual)===JSON.stringify(expected)};
   });
  });
  output[label]={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),rows,passed:rows.filter(x=>x.pass).length};
  console.log(label,output[label].passed,rows.length,JSON.stringify(rows.filter(r=>!r.pass)));
  await page.close();
 }
 assert.deepEqual(output.errors,[]);
 assert.equal(output.release.passed,output.release.rows.length);
}finally{
 writeFileSync('evals/v2/results/clipping.json',JSON.stringify(output,null,2));await browser.close();
}
