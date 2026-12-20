// The renderer measures a 64px glass card once. Chromium samples the *live*
// scene through these offsets. No page image, page nodes or page CSS enter JS.
function attachGlass(rail){
 const shadow=rail.getRootNode(),ns='http://www.w3.org/2000/svg';
 const frame=document.createElement('iframe');
 frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.inert=true;
 frame.style.cssText='position:fixed;inset:0 auto auto 0;width:208px;height:256px;opacity:0;pointer-events:none;border:0;z-index:-1';
 frame.title='';frame.id='pt88GlassEngine';
 let observer,svg,field,rim,step=0,prior=0,timeout,stopped=false;
 const make=(tag,props={})=>{
  const node=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(props))node.setAttribute(k,String(v));
  return node;
 };
 // A bezel has identical straight sides. Preserve the end caps pixel-for-pixel
 // when the switch hides the tools or a short window changes the visible height.
 function plate(bytes,w,h){
  const source=document.createElement('canvas');
  source.width=w;source.height=h;
  source.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes),w,h),0,0);
  return height=>{
   const out=document.createElement('canvas');out.width=w;out.height=height;
   const ctx=out.getContext('2d'),edge=Math.min(48,Math.floor(height/2));
   ctx.drawImage(source,0,0,w,edge,0,0,w,edge);
   if(height>2*edge)ctx.drawImage(source,0,h/2,w,1,0,edge,w,height-edge*2);
   ctx.drawImage(source,0,h-edge,w,edge,0,height-edge,w,edge);
   return out.toDataURL();
  };
 }
 function refresh(){
  step=0;
  const h=Math.round(rail.getBoundingClientRect().height*2);
  if(!h||h===prior)return;
  prior=h;
  const image=svg.querySelector('feImage');
  // feImage percentages in a backdrop filter can resolve against the viewport.
  // Size the texture in the rail's local CSS pixels, including half-pixel caps.
  image.setAttribute('height',String(h/2));
  image.setAttribute('href',field(h));
  rail.style.setProperty('--pt88-light','url("'+rim(h)+'")');
  rail.dataset.optics='webgl2';
 }
 function resize(){if(!step)step=requestAnimationFrame(refresh)}
 function release(){
  clearTimeout(timeout);
  frame.contentWindow?.releaseGlass?.();
  frame.remove();
 }
 function plain(reason='timeout'){
  rail.dataset.opticsReason=reason;
  rail.dataset.optics='plain';
  release();
 }
 function prepare({detail}){
  if(stopped)return;
  if(!detail||!Number.isFinite(detail.peak)||detail.peak<1){plain(detail?'low-contrast':'no-context');return}
  const {xy,shine,width,height,scale,peak}=detail;
  field=plate(xy,width,height);rim=plate(shine,width,height);
  svg=make('svg',{width:0,height:0,'aria-hidden':true});
  svg.style.cssText='position:fixed;left:0;top:0;pointer-events:none';
  const filter=make('filter',{id:'pt88Refraction',x:'0%',y:'0%',width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
  filter.append(make('feImage',{x:0,y:0,width:width/2,preserveAspectRatio:'none',result:'field'}),
    make('feDisplacementMap',{in:'SourceGraphic',in2:'field',xChannelSelector:'R',yChannelSelector:'G',scale}));
  const defs=make('defs');defs.append(filter);svg.append(defs);shadow.append(svg);
  rail.dataset.refractionPx=peak.toFixed(2);
  refresh();observer=new ResizeObserver(resize);observer.observe(rail);
  // Release React and its document (including the shared context and all
  // listeners). Subsequent drags, scrolls and dock restores reuse the field.
  queueMicrotask(release);
 }
 function dispose(){
  if(stopped)return;stopped=true;release();observer?.disconnect();svg?.remove();
  if(step)cancelAnimationFrame(step);
  removal.disconnect();window.removeEventListener('pagehide',hide);
 }
 const hide=event=>{if(!event.persisted)dispose()};
 const removal=new MutationObserver(()=>{if(!rail.isConnected)dispose()});
 removal.observe(shadow,{childList:true});
 if(shadow.host.parentElement)removal.observe(shadow.host.parentElement,{childList:true});
 window.addEventListener('pagehide',hide);
 frame.addEventListener('pt88-optics',prepare,{once:true});

 timeout=setTimeout(plain,12000);
 shadow.append(frame);
 try{
  const w=frame.contentWindow,d=w.document,css=d.createElement('style'),mount=d.createElement('main');
  css.textContent='body{margin:0;background:white;overflow:hidden}main{padding:16px;display:grid;grid-template-columns:64px 64px;gap:32px}section{isolation:isolate}';
  d.head.append(css);mount.id='samples';d.body.append(mount);
  calibrate(w,d,w,w);
 }catch(error){console.warn('Point to AI glass initialization',error);plain(error.name)}
}

