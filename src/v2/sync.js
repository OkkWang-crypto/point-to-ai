
let queued=0,previous='';
function requestLayout(){
 if(!queued)queued=requestAnimationFrame(()=>{
  queued=0;
  const key=controls.map(node=>[node.className,node.hidden,node.getAttribute('aria-checked')].join(':')).join('|');
  if(previous!==key){
   previous=key;
   root.dispatchEvent(new Event('ptai:panel-sync'));
  }
  sync();
 });
}
const byId=id=>root.getElementById(id);
const controls=['ptaiEnterMeasure','pt54Panel','pt55Panel','pt56Panel','pt57Panel','pt59Panel','side','modeToggle','composer','ptaiSelectionAudit'].map(byId).filter(Boolean);
const changes=new MutationObserver(requestLayout);
for(const node of controls)changes.observe(node,{attributes:true,attributeFilter:['class','hidden','aria-checked','lang']});
const toolbar=byId('ptaiV026Rail');
if(toolbar)changes.observe(toolbar,{attributes:true,attributeFilter:['style','class']});
root.addEventListener('pointerup',requestLayout);
window.addEventListener('point-to-ai:ruler-selection-changed',requestLayout);
window.addEventListener('point-to-ai:project-opinions-changed',requestLayout);
window.addEventListener('resize',requestLayout);
window.addEventListener('scroll',()=>{if(bar.style.display==='flex'||R.getSelectedElements().length)requestLayout()},true);
window.addEventListener('pagehide',e=>{if(!e.persisted){changes.disconnect();cancelAnimationFrame(queued)}});
requestLayout();
