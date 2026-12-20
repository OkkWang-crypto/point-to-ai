function measurableAssets(scope){
 const candidates=[...(scope.matches(assetSelector)?[scope]:[]),...scope.querySelectorAll(assetSelector)];
 const viewport=wrap.getBoundingClientRect();
 return candidates.filter(element=>isMeasurableAsset(element)&&visible(element,viewport));
}
const assetControl='button,[role=button],[role=combobox],[data-ptai-component=select],label,a[href],summary';
const containsPoint=(rect,x,y)=>x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
function assetAt(x,y,element,stack,viewport){
 const assets=new Set();
 for(const node of stack){
  const asset=node.closest('svg')||node.closest(assetSelector);
  if(isMeasurableAsset(asset))assets.add(asset);
 }
 // Icons inside a control can have pointer-events:none and be absent from the hit stack.
 const control=element.closest(assetControl);
 if(control)for(const asset of control.querySelectorAll(assetSelector))assets.add(asset);
 for(const wrapper of [element,element.parentElement]){
  if(!wrapper||wrapper===page||wrapper.childElementCount>16)continue;
  for(const child of wrapper.children)if(isMeasurableAsset(child))assets.add(child);
 }
 let match=null,width=Infinity;
 for(const asset of assets){
  const rect=asset.getBoundingClientRect();
  if(rect.width<width&&containsPoint(rect,x,y)&&visible(asset,viewport,rect)){
   match=asset;width=rect.width;
  }
 }
 return match;
}
function pick(x,y){
 hit.style.pointerEvents='none';
 const stack=document.elementsFromPoint(x,y);
 hit.style.pointerEvents='auto';
 const viewport=wrap.getBoundingClientRect();
 const hitElement=stack.find(el=>el!==page&&visible(el,viewport));
 if(!hitElement)return null;
 if(mode.opts.assetSize){
  const asset=assetAt(x,y,hitElement,stack,viewport);
  if(asset)return entry(asset);
 }
 let closest=null;
 for(let el=hitElement;el&&el!==page;el=el.parentElement){
  const rect=el.getBoundingClientRect();
  if(!visible(el,viewport,rect))continue;
  // Prefer text only when the pointer sits inside the rendered glyph bounds.
  for(const {node,rect:bounds} of visibleText(el))if(containsPoint(bounds,x,y))return entry(null,true,node,bounds);
  if(!closest&&rect.width<=2400&&rect.height<=3200&&relevant(el))closest=entry(el,false,null,rectObj(rect));
 }
 return closest;
}
