// Entirely inside an isolated, first-party frame in the plugin. The only
// backdrop the library can snapshot here is a set of small calibration cards.
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {GlassCard} from './components/liquid-glass/glass-card';
import {getGlassEngine} from './components/liquid-glass/engine';

const W=64,H=96;
const base={
 bendMode:'bezel',bendDepth:.5,refraction:1.95,dispersion:0,zoom:1,
 clearBlur:0,clearBlurEdge:0,saturation:1,light:0,mirror:0,
 borderAlpha:0,outlineAlpha:0,shadow:0,cursorLight:false,
};
const light={...base,rimShine:.92,light:.62,rim:.65,reflection:.32,inner:.78,caustic:.12,fresnel:.8};
function target(c){
 if(!c)return;
 const ctx=c.getContext('2d'),data=ctx.createImageData(W,H);
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
  data.data[i]=32+3*x;
  data.data[i+1]=32+2*y;
  data.data[i+2]=128;
  data.data[i+3]=255;
 }
 ctx.putImageData(data,0,0);
}
function Calibration(){
 return <>{[{...base,refraction:0},base,light,light].map((optics,i)=>
  <section key={i} style={{position:'relative',width:W,height:H,background:i===2?'#000':'#fff'}}>
   {i<2&&<canvas width={W} height={H} ref={target} style={{position:'absolute',inset:0}}/>}
   <GlassCard material="clear" tint={0} blur={0} optics={optics} className="rounded-[16px]"
    style={{width:W,height:H,position:'relative',borderRadius:16}}/>
  </section>
 )}</>;
}
const finish=(value)=>window.frameElement?.dispatchEvent(new CustomEvent('pt88-optics',{detail:value}));
let root;
window.releaseGlass=()=>{root?.unmount();root=null};
function readCard(host){
 const canvas=host.querySelector('canvas');
 const box=host.getBoundingClientRect(),surface=canvas.getBoundingClientRect();
 const sx=canvas.width/surface.width,sy=canvas.height/surface.height;
 const raster=document.createElement('canvas');raster.width=W*2;raster.height=H*2;
 const c=raster.getContext('2d');
 c.drawImage(canvas,(box.left-surface.left)*sx,(box.top-surface.top)*sy,W*sx,H*sy,0,0,W*2,H*2);
 return c.getImageData(0,0,W*2,H*2).data;
}
function publish(){
 const hosts=Array.from(document.querySelectorAll('[data-glass-ready]'));
 if(hosts.length!==4)return;
 // Subtract the flat reference to recover the actual WebGL sampling offsets,
 // including subpixel coverage. Black and white references isolate the rim.
 const [flat,bent,black,white]=hosts.map(readCard);
 const xy=new Uint8ClampedArray(flat.length),shine=new Uint8ClampedArray(flat.length);
 const scale=36;
 let peak=0;
 for(let i=0;i<flat.length;i+=4){
  const dx=(bent[i]-flat[i])/3,dy=(bent[i+1]-flat[i+1])/2;
  const mask=bent[i+3]/255;
  xy[i]=127.5+255*dx*mask/scale;xy[i+1]=127.5+255*dy*mask/scale;
  xy[i+3]=255;
  if(mask>.9)peak=Math.max(peak,Math.abs(dx),Math.abs(dy));
  const opacity=Math.max(0,255-white[i+1]+black[i+1]);
  if(opacity){
   for(let k=0;k<3;k++)shine[i+k]=255*black[i+k]/opacity;
   shine[i+3]=opacity*black[i+3]/255;
  }
 }
 watch.disconnect();
 finish({xy,shine,width:W*2,height:H*2,scale,peak,views:hosts.length});
}
const watch=new MutationObserver(()=>{
 if(document.querySelectorAll('[data-glass-ready]').length===4){
  watch.disconnect();requestAnimationFrame(publish);
 }
});
const mount=document.getElementById('samples');
if(getGlassEngine()){
 watch.observe(mount,{subtree:true,attributes:true,attributeFilter:['data-glass-ready']});
 root=createRoot(mount);flushSync(()=>root.render(<Calibration/>));
}else finish(null);
window.addEventListener('pagehide',()=>{watch.disconnect();window.releaseGlass()},{once:true});

