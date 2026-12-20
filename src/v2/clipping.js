function detectClipping(e){
 if(!visible(e)||!supported(e))return {status:'not_verified',clips:[]};
 // A parent clips the part that can reach it. An inner scrollport has
 // already masked its offscreen contents before an outer card is painted.
 const r=rect(e),clips=[],epsilon=S.getProfile().renderTolerancePx;
 if(css(e).position==='fixed')return {status:'not_verified',clips};
 let x0=r.left,y0=r.top,x1=r.right,y1=r.bottom;
 for(let p=e.parentElement;inside(p);p=p.parentElement){
  const s=css(p);
  if(s.display==='contents')continue;
  if(s.clipPath!=='none'||s.maskImage&&s.maskImage!=='none')return {status:'not_verified',clips};
  if(s.overflowX==='visible'&&s.overflowY==='visible')continue;
  const f=rect(p),left=f.left+p.clientLeft,top=f.top+p.clientTop;
  const nx0=Math.max(x0,left),nx1=Math.min(x1,left+p.clientWidth);
  const ny0=Math.max(y0,top),ny1=Math.min(y1,top+p.clientHeight);
  const w=x1-x0-Math.max(0,nx1-nx0),h=y1-y0-Math.max(0,ny1-ny0);
  for(const [axis,overflow,outside] of [['x',s.overflowX,w],['y',s.overflowY,h]]){
   if(overflow==='visible'||outside<=epsilon)continue;
   const scroll=overflow==='auto'||overflow==='scroll'||overflow==='overlay';
   clips.push({ancestor:p,axis,outside,overflow,scrollable:scroll,status:scroll?'not_applicable':'candidate',
    reason:scroll?'滚动区域外内容可能正常可达':'可能有意裁切，需确认'});
  }
  if(s.overflowX!=='visible'){x0=nx0;x1=nx1}
  if(s.overflowY!=='visible'){y0=ny0;y1=ny1}
  if(x1<=x0||y1<=y0)break;
 }
 return {status:clips.some(c=>c.status==='candidate')?'candidate':clips.length?'not_applicable':'observed',clips};
}
