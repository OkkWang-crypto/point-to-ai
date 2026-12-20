  const uiLanguage=()=>globalThis.ReviewLayerSession?.getStatus()?.language||'zh-CN';
  const word=key=>globalThis.ReviewLayerI18n.translate(key,uiLanguage());
  function localizedSuggestion(){
    const {property,scope,axis,target,elements}=state;
    const value=String(target)+'px';
    if(property==='alignment'){
      const findings=window.PointToAIRulerDemo?.getDraftAudit?.(elements)?.findings;
      if(!findings?.length)return word('未确认固定值问题');
      return [word('栅格调整建议'),...findings.map(f=>f.selector+' · '+f.observed.property+' '+f.observed.declaredValue+' → '+f.allowedCandidatesPx.join(' / ')+'px')].join('\n');
    }
    const fields={
      spacing:[[scope==='inner'?'标签与输入框间距':!state.gaps.length?'间距':axis==='horizontal'?'组间水平间距':'组间垂直间距',value]],
      size:[[scope==='width'?'宽度':'高度',value]],
      radius:[['圆角',value]],
      font:[['字号',state.fontSize+'px'],['字重',state.fontWeight],['字色',state.textColor]],
      color:[[scope==='foreground'?'字色':scope==='border-color'?'边框色':'背景色',state.colorValue]],
      border:[['边框宽度',value]],
      shadow:[['阴影',word(({none:'无',small:'轻',medium:'中',large:'强'})[target]||'轻')]]
    };
    return (fields[property]||[]).map(([key,v])=>word(key)+' → '+v).join(' · ')+'\n'+word('仅改选中项');
  }
  shadow.addEventListener('ptai:language',()=>{
    if(composer.classList.contains('open')&&composer.classList.contains('pt66advanced'))refreshGhost();
  });
