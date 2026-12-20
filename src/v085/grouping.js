const directionModel=PTAI61.hierarchy;
function authority(task){
 const proof=task.evidence;
 if(task.designGroup?.startsWith('nested:'))return ['nested',task.designGroup,proof?.outer,proof?.inner,proof?.innerRadius];
 if(proof?.rule==='A072-LOCAL-TOKEN')return ['token',proof.component,proof.part,proof.state,proof.variable,proof.token,proof.expected];
 const rule=task.matrixRecommendation||task.recommendation;
 if(rule?.confidence==='project')return ['project',rule.source,rule.value];
 if(proof?.comparison==='peer'){
  const c=proof.component;
  return ['peer',c.group,c.slot,c.state,c.rule,c.value];
 }
 return [task.category,task.status,task.comparisonContract?.kind||''];
}
function sharedOptions(ts){
 return unique(ts[0].options||[]).filter(value=>ts.every(t=>t.options?.includes(value)&&valueAllowed(t,value,'tag')));
}
function combinedRecommendation(ts){
 const rec=ts[0].recommendation;
 return rec&&ts.every(t=>t.recommendation?.value===rec.value&&t.recommendation?.confidence===rec.confidence)?rec:null;
}
function compatibleSides(ts){
 if(ts.some(t=>t.rootCauseConflict||t.ruleConflict||!t.options?.length))return false;
 if(new Set(ts.map(t=>JSON.stringify(authority(t)))).size!==1)return false;
 if(ts.some(t=>t.targets.some(x=>x.outsideValues?.size)))return false;
 if(sharedOptions(ts).length)return true;
 // Grid candidates can differ on opposite sides. A legal common custom value is still possible.
 if(!ts.every(t=>t.category==='scale'))return false;
 const step=(result.profile.gridUnit||1)+'px';
 return ts.every(t=>valueAllowed(t,step,'custom'));
}
function* directionGroups(tasks){
 // Resolve directions within each element before merging truly equivalent instances.
 // A missing side in one instance can never be borrowed from another instance.
 const owners=new Map(),joined=new Map();
 for(const task of tasks){
  for(const target of task.targets){
   yield;
   const id=JSON.stringify([target.locator,target.context,task.levelKey,task.scopeKey]);
   if(!owners.has(id))owners.set(id,[]);
   // A verified CSS shorthand can already arrive as one task with several
   // longhands. Its first property is not the identity of the other targets.
   owners.get(id).push({...task,property:target.property||task.property,targets:[target],actual:target.actual??task.actual});
  }
 }
 for(const rows of owners.values()){
  yield;
  for(const block of directionModel.partition(rows,compatibleSides)){
   const key=JSON.stringify(block.map(t=>[t.property,t.actual,t.levelKey,t.status,t.category,t.decisionKey,
    t.designGroup||t.comparisonScope||t.id,t.scopeKey,t.targets[0].context,
    authority(t),sorted(t.options||[]),t.recommendation,t.conflictingTargets,t.rootCauseConflict]));
   if(!joined.has(key))joined.set(key,[]);
   joined.get(key).push(block);
  }
 }
 for(const blocks of joined.values()){
  yield;
  const parts=blocks[0].map((sample,i)=>{
   const originals=blocks.map(block=>block[i]);
   const grouped=new Map();
   for(const t of originals){
    if(!grouped.has(t.id))grouped.set(t.id,{...t,targets:[]});
    grouped.get(t.id).targets.push(...t.targets);
   }
   const ts=[...grouped.values()];
   return {property:sample.property,ts,targets:ts.flatMap(t=>t.targets)};
  });
  const ts=parts.flatMap(p=>p.ts),targets=ts.flatMap(t=>t.targets);
  const properties=parts.map(p=>p.property);
  const first=ts.length===1?ts[0]:{...ts[0],options:sharedOptions(ts),recommendation:combinedRecommendation(ts)};
  const g={first,ts,targets,locs:sorted(targets.map(t=>t.locator)),level:first.levelKey||'基础控件',
   label:directionModel.parentName(properties),parts:parts.length>1?parts:null};
  g.recommendedValue=verifiedRecommendation(g);
  yield {group:g};
 }
}
function* groupSteps(tasks){
 const normal=[],directional=[];
 for(const task of tasks){
  const compound=!task.assetSize&&task.category!=='relation'&&directionModel.has(task.property);
  (compound?directional:normal).push(task);
 }
 const groups=yield* scalarGroups(normal);
 for(const item of directionGroups(directional)){
  if(!item){yield;continue;}
  item.group.id=groups.length;
  groups.push(item.group);
 }
 const order=g=>g.label.startsWith('上下')?0:g.label.startsWith('左右')?1:2;
 return groups.sort((a,b)=>rank(a.level)-rank(b.level)||a.level.localeCompare(b.level,'zh-CN')||
  order(a)-order(b)||a.label.localeCompare(b.label,'zh-CN'));
}
