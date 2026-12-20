
"""Rebuild both V2.0 artifacts offline using the verified V092 application."""
from pathlib import Path
import hashlib,re,json,zipfile,shutil,sys,base64,io
sys.dont_write_bytecode=True
from inject import inject
work=Path(__file__).resolve().parent
root=work.parents[1]
bridge=work/'bridge'
base=root/'Point-to-AI-V092.html'
assert hashlib.sha256(base.read_bytes()).hexdigest()=='1eedaabfce4bf393004f97e07f2aec2da589680ef7cb7c5fd94784c726152aaf'
html=base.read_text()
blocks=list(re.finditer(r'<script\b[^>]*>([\s\S]*?)</script\s*>',html))
assert len(blocks)==39
js={i:t[1] for i,t in enumerate(blocks)}
def swap(i,a,b,n=1):
 assert js[i].count(a)==n,(i,a[:90],js[i].count(a))
 js[i]=js[i].replace(a,b)
def cut(i,a,b,text):
 s=js[i];m=s.index(a);n=s.index(b,m)
 js[i]=s[:m]+text+s[n:]
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</script','<\\/script')
def pretty(x):return json.dumps(x,ensure_ascii=False,indent=2)+'\n'
def source(name):return (work/name).read_text()
langs=['zh-CN','en','zh-TW','ja','ko','de','fr','es','pt-BR']
def rows(file):
 result={}
 for line in source(file).splitlines():
  if not line or line.startswith('#'):continue
  key,*locales=line.split('|')
  assert len(locales)==8 and key not in result and all(locales),line
  result[key]=locales
 return result
swap(24,'window.PointToAIV092.version=92;',"""window.PointToAIV2=window.PointToAIV092;
window.PointToAIV2.version='2.0';""")
swap(24,'...base,version:92,tasks:',"...base,version:'2.0',tasks:")
swap(24,'out.version=92;', "out.version='2.0';")
swap(7,"version:'V054',units:","version:'V2.0',units:")
swap(7,'document.body.append(ta);','root.append(ta);')
# The legacy scheduler in the bundled ZIP library only needs callbacks.
swap(2,'"function"!=typeof e&&(e=new Function(""+e));','if(typeof e!=="function")throw TypeError("Expected a callback");')
# A disabled extension must not hold pointer exits for four seconds or
# replay synthetic page events. Keep interaction entirely on our own UI.
cut(4,'// Hold a page hover exit briefly','const $=id=>shadow.getElementById(id);','')
swap(4,'if(changed&&!review)releaseHeldPageHoverExits();','')
swap(4,'clearTimeout(heldPageHoverTimer);heldPageHoverTimer=0;','')
cut(18,'function detectClipping(e){','const relationRules=',source('clipping.js'))
cut(4,'let pagePopoversBeforeSwitch=[];', 'let down=null,skipClickUntil=0','')
swap(28," if(!Object.hasOwn(attrNames,property))return;"," if(!Object.hasOwn(attrNames,property)||property===attribute)return;")
# A newly created scrollport starts at zero. Writing it back forces a
# synchronous layout of the entire report before controls are initialized.
swap(28," panel.querySelector('.body').scrollTop=scrollTop;\n syncAssetFields();",
        " if(scrollTop>0)panel.querySelector('.body').scrollTop=scrollTop;\n syncAssetFields();")
swap(28,' panel.innerHTML=`<div class="head p71auditHead">${scopeLine()}',
        """ panel.toggleAttribute('data-large-report',visibleGroups.length>48);
 panel.innerHTML=`<div class="head p71auditHead">${scopeLine()}""")
# Ignore style, script and user-provided nodes. Localize visible controls
# and titles without translating user comments, page text or CSS tokens.
catalog=rows('ui.txt')
swap(0,' function translate(value,language){',source('locale.js').replace('__UI__',compact(catalog)).replace('__COMPACT__',compact(rows('compact.txt')))+'\n function translate(value,language){')
swap(0,'  let result;\n  if(language',"""  if(!core||core.length>1400)return value;
  const direct=uiCopy(core,language);
  if(direct!==undefined)return left+direct+right;
  let result;
  if(language""")
swap(0,"const protectedText='#pt92Guide,", "const protectedText='style,script,textarea,#pt92Guide,")
swap(0,",.review-note,.chip-label,",",.review-note:not([data-translated-summary]),.chip-label,")
swap(4,'<p class="review-note" tabindex="0"',"""<p class="review-note" ${a.auditWorking&&a.note===a.auditAutoNote?'data-translated-summary':''} tabindex="0" """.rstrip())
swap(4,'showNoteTooltip(opinion,a,summary)','showNoteTooltip(opinion,a,opinion.textContent)')
swap(0,'   const next=translate(textSource.get(node),language);',"""   const raw=textSource.get(node);
   const next=(node.parentElement?.closest('#side')?fitLabel(raw,language):undefined)??translate(raw,language);""")
swap(0,'  setLanguage(initial);',"""  const resize=()=>visit(root);
  compactViewport.addEventListener?.('change',resize);
  setLanguage(initial);""")
swap(0,'visit(root);return language};',"""visit(root);root.dispatchEvent(new Event('ptai:language'));return language};""")
swap(4,"shadow.addEventListener('pointerdown',hideControlTooltip,true);","""shadow.addEventListener('ptai:language',()=>{hideControlTooltip();hideRelatedTooltip()});
shadow.addEventListener('pointerdown',hideControlTooltip,true);""")
swap(0,'disconnect:()=>observer.disconnect()',"""disconnect:()=>{observer.disconnect();compactViewport.removeEventListener?.('change',resize)}""")
swap(0,'   if(!element.hasAttribute(name))return;', '   if(!element.hasAttribute(name)||element.matches(`style,script,link`))return;')
swap(0,'   if(node.parentElement?.closest(protectedText))return;',"""   if(!node.isConnected||node.parentElement?.closest(protectedText))return;
   if(!textSource.has(node)&&(!node.nodeValue.trim()||!/[a-zA-Z\\u3400-\\u9fff]/.test(node.nodeValue)))return;""")
swap(0,'   if(node.nodeType===Node.TEXT_NODE){localizeText(node);return}',"""   if(!node.isConnected&&node!==root)return;
   if(node.nodeType===Node.TEXT_NODE){localizeText(node);return}
   if(node.nodeType===1&&node.matches('style,script'))return;""")
swap(0,'  const setLanguage=next=>{language=preferredLanguage(next);',"""  let installed=false;
  const setLanguage=next=>{const tag=preferredLanguage(next);if(installed&&tag===language)return language;
   installed=true;language=tag;""")
swap(8,'  function suggestion(){',source('suggest.js')+"""  function suggestion(){
    if(uiLanguage()!=='zh-CN')return localizedSuggestion();""")
swap(8,"'建议：'+state.suggestion","(uiLanguage()==='zh-CN'?'建议：':word('建议前缀')+' · ')+state.suggestion")
swap(8,"if(composer.classList.contains('pt66advanced'))drawControls()","if(composer.classList.contains('pt66advanced'))drawControls();else refreshGhost()")
swap(8,"composer.classList.remove('pt66advanced');if(composer.classList.contains('pt66precise'))","composer.classList.remove('pt66advanced');advancedToggle.textContent='精确属性';if(composer.classList.contains('pt66precise'))")
swap(8,"out.push(label+'：'+current","out.push((uiLanguage()==='zh-CN'?label+'：':word(label)+' ')+current")
swap(8,"out.join('；')+'。仅修改上述属性，保留其他属性、响应式布局及业务逻辑。'","(uiLanguage()==='zh-CN'?out.join('；')+'。仅修改上述属性，保留其他属性、响应式布局及业务逻辑。':out.join(' · ')+' '+word('仅改选中项'))")
# The first simplified Chinese render already contains source strings.
# Preserve title-to-tooltip handling even in the initial language.
swap(0,'   if(!node.isConnected||node.parentElement?.closest(protectedText))return;',"""   if(language==='zh-CN'&&!textSource.has(node))return;
   if(!node.isConnected||node.parentElement?.closest(protectedText))return;""")
swap(0,"   let sources=attributeSource.get(element),rendered=attributeRendered.get(element);",
    """   if(language==='zh-CN'&&!attributeSource.has(element))return;
   let sources=attributeSource.get(element),rendered=attributeRendered.get(element);""")
# React to panel state and selection changes. Preserve a fallback for
# browsers without the Navigation API.
swap(4,"setInterval(()=>{if(location.href!==observedLocation)refreshView()},180);",
       "if(!window.navigation)setInterval(()=>{if(!document.hidden&&location.href!==observedLocation)refreshView()},600);")
for index in [16,17,19,28,30]:
 s=js[index]
 patrol=re.search(r'setInterval\((\(\)=>\{[^}]*\}),200\);',s)
 assert patrol,index
 swap(index,patrol[0],"root.addEventListener('ptai:panel-sync',"+patrol[1]+");")
swap(32,"root.addEventListener('pointerup',sync);setInterval(sync,160);window.addEventListener('resize',sync);",source('sync.js'))
names=json.loads(re.search('const bundleNames=(.*?);',js[37])[1])
archive=re.search("const localBundle='([^']+)';",js[37])[1]
with zipfile.ZipFile(io.BytesIO(base64.b64decode(archive))) as z:
 icons=';'.join('--pt86-'+k+':url("data:image/svg+xml;base64,'+base64.b64encode(z.read(v)).decode()+'")' for k,v in names.items())
cut(37,'// Keep exported SVG files',' style.textContent=',"const iconSheet=document.createElement('style');iconSheet.id='pt86DesignAssets';iconSheet.textContent="+compact('#side,#ptaiSelectionAudit{'+icons+'}')+";root.append(iconSheet);\n")
cut(37,'@container pt86 (max-width:278px)','@media (max-height:580px)',source('layout.css')+'\n')
# Keep help text usable on real pages that have anchors or route fragments.
swap(38,"||location.hash)return;", "||(!globalThis.chrome?.runtime?.id&&location.hash))return;")
for i,m in reversed(list(enumerate(blocks))):
 if js[i]!=m[1]:html=html[:m.start(1)]+js[i]+html[m.end(1):]
html=html.replace('<title>Point to AI V092','<title>Point to AI V2.0')
preview=root/'Point-to-AI-V2.0.html'
preview.write_text(html)
dist=root/'Point-to-AI-V2.0-Chrome'
dist.mkdir(exist_ok=True)
for name in ['background.js','popup.html','popup.css','popup.js','third-party-notices.txt','ui-font-license.txt']:
 shutil.copyfile(bridge/name,dist/name)
shutil.copytree(bridge/'icons',dist/'icons',dirs_exist_ok=True)
manifest=json.loads((bridge/'manifest.json').read_text())
manifest.update(name='__MSG_extName__',version='2.0',version_name='V2.0')
(dist/'manifest.json').write_text(pretty(manifest))
for i,row in enumerate(source('store.txt').splitlines()):
 lang,desc,action=row.split('|')
 assert lang==langs[i] and 5<len(desc)<=132
 folder=dist/'_locales'/lang.replace('-','_')
 folder.mkdir(parents=True,exist_ok=True)
 (folder/'messages.json').write_text(pretty({k:{'message':v} for k,v in [('extName','Point to AI'),('extDescription',desc),('actionTitle','Point to AI · '+action)]}))
assert i==8
for i,name in enumerate(['i18n','core','assets','viewer']):
 (dist/(name+'.js')).write_text(js[i])
(dist/'audit-data.js').write_text('globalThis.PointToAIAuditData = {"knowledge":'+js[10]+',"antd":'+js[25]+'};\n')
# Content scripts execute in the extension world. Calibrate in a blank
# isolated frame with bundled code, not a script embedded in srcdoc.
js[37],license=js[37].split('/*! Liquid Glass UI',1)
s=source('optics.js')
frame=source('realm.js')+source('calibration.js')
js[37]+='\n(()=>{\n'+s+'\nconst rail=ptaiHost.shadowRoot.getElementById("ptaiV026Rail");if(rail)attachGlass(rail);\nfunction calibrate(window,document,self,globalThis){\n'+frame+'\n}\n})();\n'
(dist/'third-party-notices.txt').write_text((bridge/'third-party-notices.txt').read_text()+'\n'+source('glass-notices.txt'))
cut(28,"if(location.protocol==='file:'&&document.getElementById('demoPage')","E.openAttribute=","")
cut(38,' function seen(value){',' const style=document.createElement',""" let hasSeen=Boolean(stored[storageKey]);
 function seen(value){
  if(value){hasSeen=true;chrome.storage.local.set({[storageKey]:value}).catch(()=>{});}
  return hasSeen;
 }
""")
cut(38," const demo=document.getElementById('demoPage');"," function describe(",source('example.js'))
inject(js,dist,bridge,swap,cut)
def package(name,items):
 with zipfile.ZipFile(root/name,'w') as z:
  for rel,path in sorted(items):
   if any(p.startswith('.') for p in Path(rel).parts): continue
   info=zipfile.ZipInfo(rel,(2026,12,19,0,0,0))
   info.external_attr=0o100644<<16
   z.writestr(info,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
 print(name,hashlib.sha256((root/name).read_bytes()).hexdigest())
files=[(e.relative_to(dist).as_posix(),e) for e in dist.rglob('*') if e.is_file()]
assert all('/' not in name and name in {'manifest.json','audit-data.js','i18n.js','background.js','content.js','popup.js','popup.html','popup.css','ui-font-license.txt','third-party-notices.txt','assets.js','core.js','viewer.js'} or re.fullmatch(r'icons/icon-(16|32|48|128).png|_locales/[a-zA-Z_]+/messages.json',name) or Path(name).name.startswith('.') for name,_ in files)
package('Point-to-AI-V2.0-Chrome.zip',files)
