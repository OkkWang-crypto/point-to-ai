
 // Look only at visible, ordinary controls. No demo selectors, text or page mutations.
 function example(){
  const rect=bounds(hit),dock=bounds(side),tools=bounds(rail);
  if(rect.width<90||rect.height<80||window.PointToAIRulerDemo.getSelectedElements().length)return null;
  for(const y of [.32,.52,.18,.68,.85])for(const x of [.4,.25,.6,.1,.75]){
   const elements=document.elementsFromPoint(rect.left+rect.width*x,rect.top+rect.height*y);
   for(const el of elements){
    if(el===ptaiHost||!ptaiPage.contains(el)||!el.matches('button,a[href],article,section,li,figure,[role=button],[role=listitem],[class*="card" i]'))continue;
    const r=bounds(el);
    if(r.width<48||r.height<24||r.width>rect.width*.65||r.height>rect.height*.55)continue;
    if(r.left<rect.left+10||r.right>rect.right-10||r.top<rect.top+10||r.bottom>rect.bottom-10)continue;
    if(!overlap(r,dock,12)&&!overlap(r,tools,12)&&visible(el))return r;
   }
  }
  return null;
 }
