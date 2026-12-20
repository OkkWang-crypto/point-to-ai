import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {launchExtension,setActionActive} from './chrome-test.mjs';
import {pathToFileURL} from 'node:url';
const server=createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 if(req.url==='/strict')res.setHeader('Content-Security-Policy',"script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:");
 res.end('<!doctype html><html><body style="background:repeating-linear-gradient(45deg,#eef 0,#eef 14px,#9badde 15px,#9badde 17px)"><main><h1>Ordinary page</h1><button>Button</button></main></body></html>');
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const origin='http://127.0.0.1:'+server.address().port;
const rows=[];let session;
try{
 const disabled=process.argv.includes('--fallback');
 session=await launchExtension(resolve('Point-to-AI-V2.0-Chrome'),{viewport:{width:1440,height:860},args:['--enable-unsafe-extension-debugging',...(disabled?['--disable-webgl']:[])]});
 const {worker,context,id,cdp}=session;
 await worker.evaluate(()=>chrome.storage.local.set({'point-to-ai:first-use:v1':'done'}));
 for(const name of ['normal','strict','html']){
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const debug=await context.newCDPSession(page);
  debug.on('Runtime.exceptionThrown',({exceptionDetails:e})=>errors.push(e.exception?.description?.slice(0,210)||e.text));
  debug.on('Runtime.consoleAPICalled',e=>{if(['error','warning'].includes(e.type))console.log(name,e.args.map(a=>a.description||a.value).join(' ').slice(0,160))});
  await debug.send('Runtime.enable');
  if(name!=='html'){await page.goto(origin+'/'+name);await setActionActive(cdp,worker,id,page,true)}
  else await page.goto(pathToFileURL(resolve('Point-to-AI-V2.0.html')).href+'#test');
  const gl=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(gl)gl.getExtension('WEBGL_lose_context')?.loseContext();return !!gl});
  const rail=page.locator('reviewlayer-root #ptaiV026Rail');
  await rail.waitFor({state:'attached',timeout:5000});
  await page.waitForFunction(()=>{const r=document.querySelector('reviewlayer-root')?.shadowRoot;return r?.querySelector('#ptaiV026Rail')?.dataset.optics&&!r.getElementById('pt88GlassEngine')},null,{timeout:15500});
  const info=await rail.evaluate(el=>({mode:el.dataset.optics,refraction:el.dataset.refractionPx,why:el.dataset.opticsReason,cards:el.getRootNode().querySelectorAll('#pt88GlassEngine').length}));
  rows.push({name,gl,...info,errors});console.log(rows.at(-1));
  await page.close();
 }
 assert.ok(rows.every(r=>r.gl?r.mode==='webgl2'&&Number(r.refraction)>1&&!r.cards&&!r.errors.length:r.mode==='plain'&&!r.errors.length));
}finally{writeFileSync('evals/v2/results/optics'+(process.argv.includes('--fallback')?'-fallback':'')+'.json',JSON.stringify(rows,null,2));await session?.context.close();server.close()}
