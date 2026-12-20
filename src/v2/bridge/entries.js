function entry(el,isText=false,node=null,bounds=null){const element=isText?node.parentElement:el;const own=bounds||entryBounds(element,node);const s=getComputedStyle(element);return{key:(isText?'t':'e')+keyFor(isText?node:el),element:isText?null:el,parentEl:isText?element:el.parentElement,styleEl:element,textNode:node,rect:own,depth:depth(element)+(isText?1:0),kind:isText?'text':kind(el),name:isText?friendly(null,node.textContent):friendly(el),virtual:isText,css:s}}
function relevant(e){const tag=e.tagName.toLowerCase(),s=getComputedStyle(e);if(e.hasAttribute('data-label')||e.hasAttribute('data-review-id'))return true;if(['svg','path','rect','circle','polygon','line','polyline','img','button','p','h1','h2','h3','h4','span','label','a','strong','small','input','textarea','select','section'].includes(tag))return true;if(['flex','inline-flex','grid','inline-grid'].includes(s.display))return true;return !!(s.borderTopWidth!=='0px'||!isTransparent(s.backgroundColor)||s.boxShadow!=='none')}
const orderEntries=(a,b)=>a.depth-b.depth||a.rect.top-b.rect.top||a.rect.left-b.rect.left;
function* visibleText(el){
 if(['svg','script','style','textarea'].includes(el.localName))return;
 for(const node of el.childNodes){
  if(node.nodeType!==Node.TEXT_NODE||!node.textContent.trim())continue;
  const rect=entryBounds(el,node);
  if(rect.width>=4&&rect.height>=4)yield {node,rect};
 }
}
function collect(roots,box=null){
 const targets=[],text=[],viewport=wrap.getBoundingClientRect(),visited=new Set();
 function visit(el){
  if(visited.has(el)||el===page||el===ptaiHost||el.parentElement?.closest('svg'))return;
  const rect=el.getBoundingClientRect();
  // A partially enclosed parent must not prevent its fully enclosed children from being selected.
  if(box&&(!inside(rect,box)||rect.width>2400||rect.height>3200)||!visible(el,viewport,rect))return;
  visited.add(el);
  const eligible=rect.width<=2400&&rect.height<=3200&&relevant(el);
  if(eligible)targets.push(entry(el,false,null,rectObj(rect)));
  if(!box||eligible)for(const reading of visibleText(el)){
   if(!box||inside(reading.rect,box))text.push(entry(null,true,reading.node,reading.rect));
  }
 }
 for(const root of roots){
  if(!root?.isConnected||!page.contains(root))continue;
  if(root!==page)visit(root);
  if(root.localName!=='svg')for(const element of root.querySelectorAll('*'))visit(element);
 }
 return {targets:targets.sort(orderEntries),text:text.sort(orderEntries)};
}
