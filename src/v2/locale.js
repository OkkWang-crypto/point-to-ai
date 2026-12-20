
 const labels=__UI__;
 const compactLabels=__COMPACT__;
 function fitLabel(source,tag){
  if(!compactViewport.matches||!source||tag==='zh-CN'||tag==='zh')return;
  const key=source.trim().replace(/（\d+）$/,'');
  const short=compactLabels[key]?.[columns[tag]];
  if(short)return source.replace(key,short).replace(/（(\d+)）$/, ' ($1)');
 }
 const compactViewport=globalThis.matchMedia?.('(max-width:711px)')||{matches:false};
 const columns=Object.fromEntries(['en','zh-TW','ja','ko','de','fr','es','pt-BR'].map((tag,i)=>[tag,i]));
 const aliases={
 '一键设计审查':'设计审查','重新测量选择':'重新测量当前选区','设计审查修改意见':'设计审查','图标或图片':'图标/图片',
 '纵向间距':'行间距','横向间距':'列间距','文字色':'字色','字体族':'字体','文本':'文字','文字颜色':'字色',
 '行间距/列间距':'行列间距','上边距':'上外边距','左边距':'左外边距','右边距':'右外边距','下边距':'下外边距',
 '水平间距':'列间距','垂直间距':'行间距','文字大小':'字号','背景颜色':'背景色','置信度':'可信度',
 '请输入符合这组属性规则的值':'请输入符合当前规则的值','请输入符合项目尺寸规格的数值':'请输入符合当前规则的值','请输入符合当前规则的数值':'请输入符合当前规则的值',
 '该对象已无法定位，请重新检查':'部分对象已无法定位','关联对象已无法定位':'部分对象已无法定位','部分关联对象已无法定位':'部分对象已无法定位',
 '页面布局正在变化，请在稳定后重新检查':'页面或审查条件已变化，请重新检查','字体仍在加载，请在页面稳定后重新检查':'页面或审查条件已变化，请重新检查',
 '选区已变化，请重新审查':'页面或审查条件已变化，请重新检查','已被新的审查替换':'已取消审查，可重新检查','页面已切换，旧审查已取消':'已取消审查，可重新检查',
 '请先修正输入值':'请输入符合当前规则的值','当前范围没有可审查对象':'请先选择区域或组件',
 '已删除修改意见':'已删除','撤销试改并移除意见':'撤销试改','请先保存或关闭当前意见':'请先保存或关闭正在编辑的意见',
 '未能定位选中组件，请重新选择':'部分对象已无法定位','先点击或框选组件':'请先选择区域或组件','当前对象操作':'添加意见',
 '提交后撤销该项修改意见':'恢复原值','已有修改意见':'已添加','审查已结束':'审查完成','填写修改意见':'添加意见',
 '主动调整':'自定义','撤销这次试改':'撤销试改','部分对象已无法定位，请重新检查':'部分对象已无法定位',
 '拖动测量工具栏，双击完全收起。':'拖动测量工具栏，双击完全收起',
 '请先核对冲突的规范':'与当前设计标准冲突','此属性有不同的项目规范值，请先确认':'与当前设计标准冲突',
 '同一来源有多个标准值，请先确认修改范围':'与当前设计标准冲突','当前范围仅展示可核实的部分对象':'有未覆盖内容'
 };
 function uiCopy(core,tag){
  const col=columns[tag];
  if(col===undefined)return;
  const tr=k=>labels[k]?.[col]??labels[aliases[k]]?.[col];
  const exact=tr(core);
  if(exact!==undefined)return exact;
  if(!/[\u3400-\u9fff]/.test(core))return;
  const fmt=(key,...values)=>tr(key)?.replace(/\{(\d+)\}/g,(_,i)=>values[+i]??'');
  let m;
  if(core.includes('\n'))return core.split('\n').map(part=>translate(part,tag)).join('\n');
  if((m=core.match(/^需人工核对 · (\d+) 项$/)))return tr('需人工核对')+' · '+m[1];
  if((m=core.match(/^(.*?)可信度$/))&&m[1])return tr('可信度')+' '+translate(m[1],tag);
  if((m=core.match(/^(.+?) (.+候选(?:偏差)?)，(.+)$/))&&tr(m[2]))return [translate(m[1],tag),tr(m[2]),m[3]].join(' · ');
  if((m=core.match(/^已检查 (\d+) 个元素 · (\d+) 项固定声明违规$/)))return fmt('固定值统计',m[1],m[2]);
  if((m=core.match(/^定位\s+([^，]+)，(.+)，([^，]+)$/)))return [tr('定位'),translate(m[1],tag),translate(m[2],tag),m[3]].join(' · ');
  if((m=core.match(/^选用颜色 (.+)$/)))return tr('选择颜色')+' '+m[1];
  if((m=core.match(/^(移除并重新选择|移除图片) (.+)$/)))return tr(m[1])+' · '+m[2];
  if((m=core.match(/^(.+?)(标题|数值|文字|说明|外框|图标)$/))&&tr(m[1]))return tr(m[1])+' · '+tr(m[2]);
  if((m=core.match(/^(上|下|左|右|左上|左下|右上|右下|行|列) ([+\d.-]+.*)$/)))return tr(m[1])+' '+m[2];
  if((m=core.match(/^(.+?)\s+(.+?)\s*→\s*(.*)$/))&&tr(m[1]))return tr(m[1])+' '+m[2]+' → '+m[3];
  if((m=core.match(/^审查出\s*(\d+)\s*组（共\s*(\d+)\s*个）调整项$/)))return fmt('结果统计',m[1],m[2]);
  if((m=core.match(/^(添加到修改意见|提交修改|更新修改意见|尺寸限制|内部元素|已添加|已有修改意见)\s*（(\d+)）$/)))return tr(m[1])+' ('+m[2]+')';
  if((m=core.match(/^(.+?)\s*·\s*(\d+) 组问题$/)))return translate(m[1],tag)+' · '+m[2];
  if((m=core.match(/^(.+?)\s*·\s*(已检查，无问题|证据不足|不适用|未检查|部分覆盖|已添加|系统推荐)$/)))return translate(m[1],tag)+' · '+tr(m[2]);
  if((m=core.match(/^(\d+)\s*个对象$/)))return fmt('对象计数',m[1]);
  if((m=core.match(/^定位\s*(.*?)\s*(\d+)\s*个对象$/)))return tr('定位')+' · '+translate(m[1],tag)+' '+m[2];
  if((m=core.match(/^提交本次范围已选的\s*(\d+)\s*项属性修改$/)))return tr('提交修改')+' ('+m[1]+')';
  if((m=core.match(/^第\s*(\d+)\s*条修改意见$/)))return tr('修改意见')+' #'+m[1];
  if((m=core.match(/^已(新增|更新|撤销)\s*(\d+)\s*项/)))return [...core.matchAll(/(新增|更新|撤销)\s*(\d+)\s*项/g)].map(([,key,n])=>tr('已'+key)+' '+n).join(' · ');
  if((m=core.match(/^已自动生成\s*(\d+)\s*条指令$/)))return fmt('指令计数',m[1]);
  if((m=core.match(/^有\s*(\d+)\s*项未提交修改待核对，草稿已保留$/)))return tr('草稿已保留')+' ('+m[1]+')';
  if((m=core.match(/^(.+?)(?:的自定义像素值|的自定义值|的修改选项|的修改意见|（像素）|恢复原值)$/)))return translate(m[1],tag)+' · '+(core.endsWith('恢复原值')?tr('恢复原值'):core.endsWith('（像素）')?'px':core.endsWith('的修改意见')?tr('修改意见'):tr('自定义'));
  if((m=core.match(/^(减少|增加|原值|定位|当前|宽度|高度|可信度|图标尺寸|插图尺寸|设计审查)\s*(.+)$/)))return tr(m[1])+' '+translate(m[2],tag);
  if((m=core.match(/^(.+?)，(已添加|系统推荐|分别调整|收起调整)$/)))return translate(m[1],tag)+' · '+tr(m[2]);
  if((m=core.match(/^(左上|左下|右上|右下|上|下|左|右|上下|左右)(圆角|边框|边框色|边框宽度|边框样式|间距|边距)$/)))return tr(m[1])+' · '+tr(m[2]);
  if((m=core.match(/^(.+?) · (取样|同组) (\d+\/\d+) 为 (.*)$/)))return translate(m[1],tag)+' · '+tr(m[2])+' '+m[3]+' → '+m[4];
  if(core.includes(' · '))return core.split(' · ').map(part=>translate(part,tag)).join(' · ');
  if((m=core.match(/^([^0-9\s]+)(\s+[\d#−–\-\.]+.*)$/))&&tr(m[1]))return tr(m[1])+m[2];
 }
