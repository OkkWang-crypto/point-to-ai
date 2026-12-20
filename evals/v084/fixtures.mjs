// Test inputs and labels live outside the extension. IDs identify probes, never component families.
export const assets = {
  'bootstrap.min.css': ['bootstrap@5.3.3/dist/css/bootstrap.min.css', '3c8f27e6009ccfd710a905e6dcf12d0ee3c6f2ac7da05b0572d3e0d12e736fc8'],
  'bulma.min.css': ['bulma@1.0.2/css/bulma.min.css', '79faf1c934ef289d90d7f043f29f5d645b5311c8a5f9c333c5978bffb85d3b68'],
  'vue.global.prod.js': ['vue@3.5.13/dist/vue.global.prod.js', 'c459ba7cc8db65c982589fa5d64c7ff478877e8e5b0fd75683207cec6a4e89e8'],
  'element-plus.js': ['element-plus@2.9.3/dist/index.full.min.js', '722c85065276f25eed6bc93f5d5f423c61349cbce98dd741820549103e9c210c'],
  'element-plus.css': ['element-plus@2.9.3/dist/index.css', 'e1913cca9e65d8292f7136dcd1d331f28b8e2ebbd2623174ca4b0948c53b03de']
};
export const commonCss = `
#testArea {display:flex;box-sizing:border-box;align-items:flex-start;flex-wrap:wrap;gap:24px;padding:24px;--space:16px;--alias:var(--space)}
#testArea .x1 {display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border:0 solid transparent;background:#2462d8;color:white;border-radius:8px;height:32px;padding:0 16px;gap:8px;min-width:80px;font:500 14px/20px sans-serif}
#testArea .x2 {box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:16px;width:164px;border-radius:8px;background:white;border:1px solid #ccc}
#testArea .x2 h3,#testArea .x2 .n1 {font:500 14px/20px sans-serif;margin:0}
#testArea .x2 strong,#testArea .x2 .n2 {font:600 20px/24px sans-serif;margin:0}
#testArea .x2 small {font:400 12px/16px sans-serif}
#testArea .x3 {box-sizing:border-box;width:136px;height:32px;padding:4px 12px;border-radius:8px;border:1px solid #ddd;background:white;font:400 14px/20px sans-serif}
#testArea .x4 {display:flex;align-items:center;gap:8px;padding:12px 16px;background:white;min-height:48px}
#testArea .x5 {display:flex;flex-direction:column;gap:8px;align-items:flex-start;padding:8px}
#testArea .x6 {display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:12px;color:#17388f;background:#edf2ff;font:400 12px/16px sans-serif}
#testArea .x7 {display:flex;flex-direction:column;gap:12px;align-items:start}
#testArea .svg {height:16px;width:16px;flex:none}
#testArea .responsive {height:40px}
@media (max-width:720px) {#testArea .x1.responsive{height:28px;padding:0 8px}}
`;

export function cases(){
 const tests=[];
 function add(name,kind,spec={}) {
   tests.push({name,kind,family:kind,property:'height',baseline:'32px',...spec});
 }
 const check=(name,kind,property,baseline,change,spec={})=>add(name,kind,{property,baseline,change,...spec});
 for(const [property,base,odd] of [
  ['height','32px','36px'],['padding-left','16px','24px'],['padding-right','16px','0px'],
  ['border-top-left-radius','8px','12px'],['font-size','14px','16px'],['font-weight','500','700'],
  ['line-height','20px','24px'],['letter-spacing','normal','2px'],['background-color','rgb(36, 98, 216)','#2468d8'],
  ['color','rgb(255, 255, 255)','#e0edff'],['opacity','1','0.7'],['box-shadow','none','0px 4px 8px rgba(0,0,0,.15)']
 ]){
  for(const kind of ['button','role-button','wrapper-button'])check(kind+'-'+property,kind,property,base,odd,{family:'button'});
 }
 for(const key of ['single-area','dynamic','anonymous','token','alias','duplicate','plain']){
  check(key+'-pad','button','padding-left','16px','24px',{mode:key,selected:key==='single-area'});
 }
 check('button-gap','with-icon','column-gap','8px','16px',{family:'button'});
 check('button-icon-size','with-icon','width','16px','20px',{family:'button',part:'svg'});
 check('button-label','with-icon','font-size','14px','16px',{family:'button',part:'span'});
 check('icon-control','icon-button','height','32px','36px');
 for(const kind of ['text-input','search-input','select','number-input','textarea','tab','checkbox','switch']){
  const property=kind==='textarea'?'padding-left':'height';
  check(kind+'-delta',kind,property,kind==='textarea'?'12px':'32px',kind==='textarea'?'20px':'36px');
  add(kind+'-steady',kind,{property,baseline:kind==='textarea'?'12px':'32px'});
 }
 for(const kind of ['article','tile','nested','optional','wide','nameless','different-content']){
  const family=kind==='article'?'card':'stat-card';
  check(kind+'-padding',kind,'padding-left','16px','24px',{family});
  check(kind+'-title',kind,'font-size','14px','16px',{family,part:kind==='nameless'?'.n1':'h3'});
  check(kind+'-value',kind,'font-weight','600','400',{family,part:kind==='nameless'?'.n2':'strong'});
 }
 for(const [kind,prop,normal,odd] of [
  ['list-item','padding-left','16px','20px'],['form-item','row-gap','8px','16px'],
  ['tag','padding-right','8px','12px'],['table-cell','padding-top','8px','16px'],
  ['link','font-size','14px','16px'],['menu-item','padding-right','16px','24px']
 ]){
  check(kind+'-delta',kind,prop,normal,odd);
  add(kind+'-steady',kind,{property:prop,baseline:normal});
 }
 for(const mode of ['disabled','selected','busy','compact','size','variant','dark','breakpoint','combination','density','new-owner','tie','animation','different-role','excluded','unknown','hidden','line-normalized','color-normalized','responsive','responsive-wide','wrapped-text','two-only','danger','long-text','optional-icon']){
  const spec={mode,separate:!['tie','line-normalized','color-normalized','responsive','responsive-wide','wrapped-text','long-text','two-only','optional-icon','excluded'].includes(mode),viewport:mode==='responsive'?620:1440};
  if(['variant','danger','dark','color-normalized'].includes(mode))spec.property='background-color';
  if(['line-normalized'].includes(mode))spec.property='line-height';
  if(mode==='optional-icon')spec.property='padding-left';
  add('exception-'+mode,'button',spec);
 }
 for(const state of ['disabled','checked','error','busy','selected','readonly']){
  const kind=state==='checked'?'checkbox':state==='readonly'?'text-input':'button';
  check('same-state-'+state,kind,'height','32px','36px',{state});
 }
 for(const library of ['bootstrap','bulma','element-plus']){
  for(const kind of ['button','text-input']){
   for(const mode of ['default','compact','disabled']){
    check([library,kind,mode].join('-'),kind,'font-size',null,'23px',{library,mode});
    add([library,kind,mode,'equal'].join('-'),kind,{library,mode,property:'font-size',baseline:null});
   }
   add(library+'-'+kind+'-sizes',kind,{library,mode:'different-sizes',property:'font-size',separate:true});
  }
 }
 for(const value of [6,8,10,12]){
  for(const actual of [value,value+4]){
   const tokens={value:value+'px',actual:actual+'px'};
   check(`token-${value}-actual-${actual}`,'button','border-top-left-radius',tokens.value,value===actual?null:tokens.actual,{tokens,project:true,all:true});
  }
 }
 check('token-height-34','button','height','34px','40px',{tokens:{value:'34px',actual:'40px'},project:true,all:true});
 check('outlier-first','button','height','32px','36px',{odd:0});
 check('outlier-middle','button','height','32px','36px',{odd:2});
 for(const kind of ['untyped','nested-button','native-submit','link-button','custom-element']){
  check(kind+'-height',kind,'height','32px','40px',{family:'button'});
  check(kind+'-unmarked-selection',kind,'padding-left','16px','20px',{family:'button',selected:true});
  add(kind+'-steady',kind,{family:'button'});
 }
 for(const [property,baseline,change] of [
  ['border-left-width','1px','2px'],['border-right-style','solid','dashed'],['border-bottom-color','rgb(221, 221, 221)','#556677'],
  ['border-bottom-right-radius','8px','0px'],['padding-bottom','4px','0px']
 ])check('field-'+property,'text-input',property,baseline,change);
 for(const kind of ['form-item','wrapper-button','with-icon']){
  check(kind+'-internal-weight',kind,'font-weight',kind==='form-item'?null:'500','700',{family:kind==='form-item'?kind:'button',part:'span'});
 }
 for(const mode of ['intent','custom-modifier','color-pair','context','table-col','field-purpose','mixed-states','focus','active-class','expanded','rtl','data-state','card-nesting','subpixel','scale-em','frozen-value']){
  const kind=mode==='table-col'?'table-cell':mode==='field-purpose'?'text-input':'button';
  const property=mode==='table-col'?'padding-left':mode==='color-pair'||mode==='intent'?'background-color':mode==='frozen-value'?'padding-left':'height';
  add('legal-'+mode,kind,{mode,property,separate:!['subpixel','scale-em','frozen-value'].includes(mode)});
 }
 for(const library of ['bootstrap','bulma','element-plus']){
  for(const mode of ['variant-pair','size-compact-delta','disabled-delta','variant-equal']){
   const change=mode.endsWith('delta')?'21px':null;
   check(library+'-'+mode,'button',mode==='variant-pair'?'background-color':'padding-left',null,change,{library,mode,separate:mode==='variant-pair'});
  }
 }
 return tests;
}

// Runs in the reviewed page, before the audit starts. Each page is isolated from the others.
export async function mount(test){
 const region=document.createElement('div');region.id='testArea';
 const demo=document.getElementById('demoPage')||document.getElementById('testhost');demo.replaceChildren(region);
 const {kind,mode,library,part,change,property,tokens,state}=test;
 const icon='<svg class="svg" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h14" stroke="currentColor"/></svg>';
 const labels=['导出报表','保存副本','获取详情','编辑信息','同步记录'];
 const count=mode==='two-only'?2:mode==='tie'?6:mode==='duplicate'?10:5;
 const odd=test.odd??count-1;
 let table;
 if(kind==='table-cell'){table=document.createElement('table');region.append(table);}
 function html(i,last){
  const label=last&&mode==='long-text'?'为当前团队另存一份报表':labels[i%labels.length];
  const compact=mode==='compact'||mode==='size-compact-delta'||(last&&mode==='different-sizes');
  const disabled=mode==='disabled'||mode==='disabled-delta'?'disabled':'';
  const secondary=mode==='variant-equal'||last&&mode==='variant-pair';
  if(kind==='untyped')return `<div tabindex="0" style="cursor:pointer" class="x1">${label}</div>`;
  if(kind==='custom-element')return `<app-command class="x1" data-action="sync" style="cursor:pointer">${label}</app-command>`;
  if(kind==='native-submit')return `<input type="submit" class="x1" value="${label}">`;
  if(kind==='link-button')return `<a href="#${i}" role="button" class="x1">${label}</a>`;
  if(library==='bootstrap'&&secondary)return `<button class="btn btn-outline-danger">${label}</button>`;
  if(library==='bulma'&&secondary)return `<button class="button is-danger is-outlined">${label}</button>`;
  if(library==='bootstrap')return kind==='button'?`<button class="btn btn-primary ${compact?'btn-sm':''}" ${disabled}>${label}</button>`:`<input class="form-control ${compact?'form-control-sm':''}" aria-label="名称" ${disabled}>`;
  if(library==='bulma')return kind==='button'?`<button class="button is-primary ${compact?'is-small':''}" ${disabled}>${label}</button>`:`<input class="input ${compact?'is-small':''}" aria-label="名称" ${disabled}>`;
  if(kind==='role-button')return `<div role="button" tabindex="0" class="x1">${label}</div>`;
  if(kind==='wrapper-button')return `<button class="x1"><span>${label}</span></button>`;
  if(kind==='with-icon')return `<button class="x1">${icon}<span>${label}</span></button>`;
  if(kind==='icon-button')return `<button aria-label="${label}" class="x1">${icon}</button>`;
  if(kind==='select')return '<select class="x3" aria-label="状态"><option>选项</option></select>';
  if(kind==='textarea')return '<textarea class="x3" aria-label="描述"></textarea>';
  if(kind==='switch')return '<button role="switch" aria-checked="false" class="x1">选项</button>';
  if(kind==='tab')return `<button role="tab" class="x1">${label}</button>`;
  if(['text-input','search-input','number-input','checkbox'].includes(kind)){
   const type=kind.split('-')[0];
   return `<input type="${type}" class="x3" style="appearance:none" aria-label="${label}">`;
  }
  if(kind==='list-item')return `<li class="x4"><span>${label}</span></li>`;
  if(kind==='link')return `<a href="#card-${i}" class="x1">${label}</a>`;
  if(kind==='menu-item')return `<div role="menuitem" class="x4">${label}</div>`;
  if(kind==='form-item')return `<label class="x5"><span>${label}</span><input class="x3"></label>`;
  if(kind==='tag')return `<span class="x6" data-type="Tag">${label}</span>`;
  if(kind==='table-cell')return `<td style="padding:8px 16px">${label}</td>`;
  if(['article','tile','nested','optional','wide','different-content','nameless'].includes(kind)){
   const tag=kind==='article'?'article':'div';
   const title=last&&kind==='different-content'?'客户上个月的累计新增订单':'订单总数';
   const value=(i+1)*105;
   const inside=kind==='nameless'?`<div class="n1">${title}</div><div class="n2">${value}</div>`:`<h3>${title}</h3><strong>${value}</strong>`;
   return `<${tag} class="x2">${inside}${last&&kind==='optional'?'<small>环比增长 8%</small>':''}</${tag}>`;
  }
  return `<button class="x1">${last&&mode==='optional-icon'?icon:''}${label}</button>`;
 }
 if(library==='element-plus'){
  const {createApp,h}=window.Vue;
  const app=createApp({render:()=>labels.map((label,i)=>{
   const size=mode==='compact'||mode==='size-compact-delta'||mode==='different-sizes'&&i===odd?'small':'default';
   const opts={size,disabled:mode==='disabled'||mode==='disabled-delta'};
   const type=mode==='variant-equal'||mode==='variant-pair'&&i===odd?'danger':'primary';
   return kind==='button'?h(ElementPlus.ElButton,{...opts,type},()=>label):h(ElementPlus.ElInput,{...opts,placeholder:label});
  })});
  app.use(ElementPlus);app.mount(region);await Vue.nextTick();
 }else{
  for(let i=0;i<count;i++){
   let parent=region;
   if(kind==='nested'||mode==='new-owner'){
    parent=document.createElement('div');
    if(mode==='new-owner')parent.setAttribute('role',i===odd?'toolbar':'group');
    region.append(parent);
   }
   if(table)parent=table.insertRow();
   if(mode==='table-col'&&i===odd)parent.insertCell().textContent='汇总';
   if(kind==='nested-button'||mode==='card-nesting'&&i===odd){
    const tile=document.createElement('article');tile.className='x2';
    tile.innerHTML='<h3>项目</h3><strong>27</strong>';parent.append(tile);parent=tile;
   }
   parent.insertAdjacentHTML('beforeend',html(i,i===odd));
  }
 }
 const nodes=[...region.querySelectorAll(library==='element-plus'?(kind==='button'?'button':'input'):table?'td:last-child':kind==='nested-button'||mode==='card-nesting'?'button':kind==='nested'||mode==='new-owner'?'#testArea > div > *':'#testArea > *')].filter(e=>e.nodeType===1&&!e.matches('style,script'));
 if(nodes.length!==count)throw Error(test.name+' mounted '+nodes.length+' elements');
 const elements=[];
 for(let i=0;i<nodes.length;i++){
  const item=nodes[i],last=i===odd;
  const target=part?item.querySelector(part):item;
  item.id='item'+i;
  if(part)target.id='part'+i;
  if(kind==='wide'&&last)item.style.width='224px';
  if(state==='checked')item.checked=true;
  if(state==='disabled')item.disabled=true;
  if(state==='readonly')item.readOnly=true;
  if(state==='selected')item.setAttribute('aria-selected','true');
  if(state==='busy')item.setAttribute('aria-busy','true');
  if(state==='error')item.setAttribute('aria-invalid','true');
  if(mode==='single-area')Object.assign(item.dataset,{reviewId:'btn-'+i,ptaiContract:'demo',ptaiComponent:'button',ptaiAppearance:'primary',ptaiSize:'md',ptaiDensity:'normal'});
  if(mode==='anonymous'){const style=getComputedStyle(item); for(const p of ['display','height','border','padding','color','background-color','font','align-items','gap','border-radius'])item.style.setProperty(p,style.getPropertyValue(p));item.removeAttribute('class');}
  if(mode==='token'||mode==='alias')item.style.paddingLeft=mode==='token'?'var(--space)':'var(--alias)';
  if(mode==='line-normalized')item.style.lineHeight=last?'21px':'1.5';
  if(mode==='color-normalized')item.style.backgroundColor=last?'rgb(36,98,216)':'#2462d8';
  if(mode==='responsive'||mode==='responsive-wide')item.classList.add('responsive');
  if(mode==='wrapped-text'&&last){item.innerHTML='项目<br>设置';item.style.height='auto';}
  if(mode==='tie'&&i>=3)item.style.height='40px';
  if(mode==='scale-em'){item.style.height='2em';item.style.fontSize=last?'18px':'14px';item.style.padding='0 1em';}
  if(mode==='frozen-value')item.style.paddingLeft=last?'16px':'var(--space)';
  if(mode==='custom-modifier')item.classList.add(last?'widget--compact':'widget--large');
  if(mode==='context')item.dataset.designScope=last?'navigation':'work';
  if(mode==='intent')item.dataset.intent=last?'warning':'success';
  if(mode==='field-purpose')item.type=last?'password':'email';
  if(mode==='two-only'&&last)item.style.height='36px';
  if(!library&&last){
   if(['custom-modifier','context','field-purpose','mixed-states','focus','active-class','expanded','rtl','data-state','card-nesting'].includes(mode))item.style.height='40px';
   if(mode==='mixed-states'){item.setAttribute('aria-busy','true');item.disabled=true;}
   if(mode==='expanded')item.setAttribute('aria-expanded','true');
   if(mode==='focus')item.focus({preventScroll:true});
   if(mode==='active-class')item.classList.add('is-active');
   if(mode==='data-state')item.dataset.state='checked';
   if(mode==='rtl')item.dir='rtl';
   if(mode==='subpixel')item.style.height='32.04px';
   if(mode==='table-col')item.style.paddingLeft='32px';
   if(mode==='intent'||mode==='color-pair'){item.style.backgroundColor='#eee';item.style.color='#222';}
   if(['disabled','busy','selected','compact','size','breakpoint','combination','density','new-owner','excluded','unknown','animation','hidden','different-role'].includes(mode))item.style.height='36px';
   if(mode==='variant'||mode==='danger'||mode==='dark')item.style.backgroundColor='#cb3558';
   if(mode==='danger')item.textContent='删除';
   if(mode==='variant')item.dataset.variant='secondary';
   if(mode==='dark')item.dataset.theme='dark';
   if(mode==='excluded')item.classList.add('skipAudit');
   if(mode==='different-role')item.setAttribute('role','tab');
   if(mode==='unknown')item.setAttribute('data-ptai-component','unknown-widget');
   if(mode==='compact'||mode==='density')item.setAttribute('data-design-density','compact');
   if(mode==='breakpoint')item.dataset.breakpoint='small';
   if(mode==='size')item.setAttribute('data-size','large');
   if(mode==='disabled')item.disabled=true;
   if(mode==='selected')item.setAttribute('aria-pressed','true');
   if(mode==='busy')item.setAttribute('aria-busy','true');
   if(mode==='hidden')item.hidden=true;
   if(mode==='animation')item.animate([{transform:'scale(1)'},{transform:'scale(1.05)'}],{duration:60000,iterations:Infinity});
   if(mode==='combination'){item.style.padding='0 24px';item.style.fontSize='16px';}
   if(mode==='optional-icon')item.style.paddingLeft='8px';
  }
  if(tokens){
   const props=property==='height'?['height']:['top-left','top-right','bottom-right','bottom-left'].map(k=>'border-'+k+'-radius');
   item.style.setProperty('--project-spec',tokens.value);
   item.style.setProperty(property==='height'?'height':'border-radius',tokens.actual);
   Object.assign(item.dataset,{ptaiAntdComponent:'Button',ptaiAntdVersion:'6.7.0',ptaiAntdBindings:JSON.stringify(props.map(p=>({property:p,token:property==='height'?'controlHeight':'borderRadius',variable:'--project-spec'})))});
  }else if(change&&last)target.style.setProperty(property,change);
  elements.push(target.id);
 }
 if(mode==='dynamic'){
  const replaced=nodes[odd].cloneNode(true);nodes[odd].replaceWith(replaced);
  region.prepend(replaced);
 }
 if(mode==='excluded')window.PointToAIV054?.setProfile({...PointToAIV054.getProfile(),exemptions:[{selector:'.skipAudit',property:'height'}]});
 await document.fonts.ready;
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 return {ids:elements,odd,observed:elements.map(id=>getComputedStyle(document.getElementById(id)).getPropertyValue(property))};
}
