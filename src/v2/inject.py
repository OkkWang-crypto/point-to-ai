def inject(js,dist,bridge,swap,cut):
 def fragment(name):return (bridge/name).read_text()
 integration=fragment("host.js")
 js[4]=js[4].replace("const host=document.createElement('reviewlayer-root');","const host=ptaiHost=document.createElement('reviewlayer-root');")
 cut(4,"const pageCursorStyle=","const shadow=host.attachShadow",'')
 cut(4,'function syncPageCursor(', 'const esc=s=>','')
 js[4]=js[4].replace('syncPageCursor();','').replace(';syncPageCursor()','')
 js[4]=js[4].replace("element.closest('#demoPage')||document.body","ptaiPage").replace("location.protocol==='file:'?'file:'+location.pathname:location.origin","ptaiProject").replace("url.protocol==='file:'?'file:'+url.pathname:url.origin","projectFor(url)")
 swap(4,"if(storageArea)return storageArea.get(null);",fragment('storage.js').strip())
 js[6]=js[6].replace("document.getElementById('pageWrap')","document.documentElement")
 js[6]=js[6].replace("if(animation.playState!==", "if(owned(animation.effect?.target))return false;\n  if(animation.playState!==")
 js[7]=js[7].replace("document.getElementById('pageWrap')","ptaiViewport")
 # Retain the extension's viewport-aware hit-testing for arbitrary host pages.
 cut(7,'function visible(e){if(!e||!e.isConnected||!page.contains(e))','function kind(e)',fragment('visible.js'))
 cut(7,'function entry(el,isText=false,node=null){','const assetSelector=',fragment('entries.js'))
 cut(7,'function measurableAssets(scope){','function chooseArea(box){',fragment('assets.js'))
 swap(7,' const enclosed=collect().filter(item=>inside(item.rect,box));\n const targets=enclosed.filter(item=>item.element&&!item.element.parentElement?.closest(\'svg\')).slice(0,300);',fragment('area.js').rstrip())
 cut(7,' const text=enclosed.filter(item=>item.virtual&&mode.auditPicked.has(item.parentEl))','\n}',fragment('area-text.js').rstrip())
 cut(7,'  const all=collect();\n  mode.selected=all.filter(item=>elements.some(target=>{', "  mode.selectionMethod='area';",fragment('area-selection.js'))
 js[7]=js[7].replace('wrap.scrollTop+=e.deltaY;wrap.scrollLeft+=e.deltaX;','scrollMeasuredPage(e);')
 cut(7,'// In the standalone HTML demo','globalThis.PointToAIRulerDemo=','')
 js[24]=js[24].replace("explicit==='page-padding'||m.kind==='page'&&e===page","explicit==='page-padding'")
 js[26]=js[26].replace("const source=document.getElementById('ptaiV072AntDesign');\nif(!source)return;\nconst catalog=JSON.parse(source.textContent)","const catalog=ptaiAntDesignCatalog").replace('catalog:()=>JSON.parse(source.textContent)','catalog:()=>structuredClone(catalog)')
 chunks=[integration]
 for i in [4,6,7,8,9,*range(11,25),*range(26,39)]:
  s=js[i]
  if not s.strip():continue
  if i!=4:
   s=s.replace("document.querySelector('reviewlayer-root')","ptaiHost")
   s=s.replace("document.getElementById('demoPage')","ptaiPage").replace('#demoPage','body')
   s=s.replace("JSON.parse(document.getElementById('ptai54Knowledge').textContent)","ptaiKnowledge")
   s=s.replace("JSON.parse(document.getElementById('ptai54Knowledge')?.textContent||'{}')","ptaiKnowledge")
   s=s.replace("location.protocol==='file:'?'local-demo':location.origin","ptaiProject").replace("localStorage.","ptaiAuditStorage.")
  chunks.append(s)
 chunks.append(fragment('end.js'))
 content='\n'.join(chunks)
 assert "getElementById('demoPage')" not in content and 'ptai54Knowledge' not in content
 (dist/'content.js').write_text(content)
