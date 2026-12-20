(() => {
 'use strict';
 const key='point-to-ai:language';
 const copy={
  "zh-CN": {
    "brand": "网页修改意见",
    "on": "停用工具",
    "off": "启用工具",
    "language": "界面语言",
    "scope": "仅在当前标签页启用",
    "fileAccess": "本地 HTML：请在 Chrome 扩展详情中开启“允许访问文件网址”，然后刷新页面。",
    "fileSettings": "打开扩展设置",
    "unavailable": "此页面无法运行插件",
    "error": "操作失败，请重试",
    "pending": "请在网页中完成未保存内容的确认"
  },
  "en": {
    "brand": "Website feedback",
    "on": "Disable tool",
    "off": "Enable tool",
    "language": "Interface language",
    "scope": "Runs only in this tab",
    "fileAccess": "Local HTML: enable “Allow access to file URLs” in Chrome extension details, then reload the page.",
    "fileSettings": "Open extension settings",
    "unavailable": "This page cannot run the extension",
    "error": "Could not complete the action. Try again.",
    "pending": "Finish the unsaved changes prompt on the page"
  },
  "zh-TW": {
    "brand": "網頁修改意見",
    "on": "停用工具",
    "off": "啟用工具",
    "language": "介面語言",
    "scope": "僅在目前分頁啟用",
    "fileAccess": "本機 HTML：請在 Chrome 擴充功能詳細資料中開啟「允許存取檔案網址」，再重新載入頁面。",
    "fileSettings": "開啟擴充功能設定",
    "unavailable": "此頁面無法使用擴充功能",
    "error": "操作失敗，請重試",
    "pending": "請在網頁中確認尚未儲存的內容"
  },
  "ja": {
    "brand": "Webページへの意見",
    "on": "ツールを停止",
    "off": "ツールを有効化",
    "language": "表示言語",
    "scope": "このタブのみで有効",
    "fileAccess": "ローカル HTML：Chrome の拡張機能の詳細で「ファイルの URL へのアクセスを許可する」を有効にし、ページを再読み込みしてください。",
    "fileSettings": "拡張機能の設定",
    "unavailable": "このページでは使用できません",
    "error": "操作に失敗しました。再試行してください",
    "pending": "ページで未保存の変更を確認してください"
  },
  "ko": {
    "brand": "웹페이지 피드백",
    "on": "도구 중지",
    "off": "도구 켜기",
    "language": "인터페이스 언어",
    "scope": "현재 탭에서만 실행",
    "fileAccess": "로컬 HTML: Chrome 확장 프로그램 세부정보에서 ‘파일 URL에 대한 액세스 허용’을 켠 후 페이지를 새로고침하세요.",
    "fileSettings": "확장 프로그램 설정",
    "unavailable": "이 페이지에서는 사용할 수 없습니다",
    "error": "작업에 실패했습니다. 다시 시도하세요",
    "pending": "페이지에서 저장하지 않은 변경 사항을 확인하세요"
  },
  "de": {
    "brand": "Website-Feedback",
    "on": "Tool deaktivieren",
    "off": "Tool aktivieren",
    "language": "Sprache",
    "scope": "Nur in diesem Tab aktiv",
    "fileAccess": "Lokales HTML: In den Chrome-Erweiterungsdetails „Zugriff auf Datei-URLs zulassen“ aktivieren und die Seite neu laden.",
    "fileSettings": "Erweiterungseinstellungen",
    "unavailable": "Auf dieser Seite nicht verfügbar",
    "error": "Aktion fehlgeschlagen. Erneut versuchen.",
    "pending": "Ungespeicherte Änderungen auf der Seite bestätigen"
  },
  "fr": {
    "brand": "Avis sur la page",
    "on": "Désactiver l’outil",
    "off": "Activer l’outil",
    "language": "Langue",
    "scope": "Actif dans cet onglet",
    "fileAccess": "HTML local : autorisez l’accès aux URL de fichier dans les détails de l’extension Chrome, puis rechargez la page.",
    "fileSettings": "Paramètres de l’extension",
    "unavailable": "Indisponible sur cette page",
    "error": "Échec de l’action. Réessayez.",
    "pending": "Confirmez les modifications non enregistrées sur la page"
  },
  "es": {
    "brand": "Comentarios web",
    "on": "Desactivar",
    "off": "Activar herramienta",
    "language": "Idioma",
    "scope": "Solo en esta pestaña",
    "fileAccess": "HTML local: permite el acceso a URL de archivo en los detalles de la extensión de Chrome y vuelve a cargar la página.",
    "fileSettings": "Ajustes de la extensión",
    "unavailable": "No disponible en esta página",
    "error": "La acción falló. Inténtalo de nuevo.",
    "pending": "Confirma los cambios sin guardar en la página"
  },
  "pt-BR": {
    "brand": "Feedback da página",
    "on": "Desativar",
    "off": "Ativar ferramenta",
    "language": "Idioma",
    "scope": "Somente nesta aba",
    "fileAccess": "HTML local: permita o acesso a URLs de arquivo nos detalhes da extensão do Chrome e recarregue a página.",
    "fileSettings": "Configurações da extensão",
    "unavailable": "Indisponível nesta página",
    "error": "A ação falhou. Tente novamente.",
    "pending": "Confirme as alterações não salvas na página"
  }
};
 const $=id=>document.getElementById(id);
 const power=$('powerToggle'),message=$('statusMessage');
 let tabId=null,setting='auto',preferred='en',status={active:false,visible:false},busy=false,note='',fileAccessBlocked=false;
 function effective(){return setting==='auto'?preferred:setting}
 function render(){
  const language=effective(),words=copy[language];
  document.documentElement.lang=language;
  $('brandCaption').textContent=words.brand;
  $('powerHeading').textContent=status.active?words.on:words.off;
  $('powerLabel').textContent=status.active?words.on:words.off;
  $('languageHeading').textContent=words.language;
  power.setAttribute('aria-checked',String(Boolean(status.active)));
  power.disabled=busy||fileAccessBlocked||Boolean(status.unavailable)||tabId===null;
  document.querySelector(`input[name="language"][value="${language}"]`).checked=true;
  message.textContent=note?words[note]||note:fileAccessBlocked?words.fileAccess:status.unavailable?words.unavailable:words.scope;
  message.classList.toggle('error',Boolean(note==='error'||fileAccessBlocked||status.unavailable));
  $('fileSettings').hidden=!fileAccessBlocked;
  $('fileSettings').textContent=words.fileSettings;
 }
 let timer,revision=0,restricted=false;
 function scheduleRefresh(){
  clearTimeout(timer);
  if(!restricted&&tabId!==null&&!fileAccessBlocked&&!document.hidden)
   timer=setTimeout(refresh,status.pending?300:1500);
 }
 async function refresh(){
  if(busy||restricted)return;
  const id=++revision;
  try{
   const response=await chrome.runtime.sendMessage({type:'point-to-ai:status',tabId});
   if(id!==revision)return;
   status=response||{active:false,visible:false,unavailable:true};
   if(note==='pending'&&!status.pending)note='';
  }catch{if(id!==revision)return;status={active:false,visible:false,unavailable:true};note='error'}
  render();scheduleRefresh();
 }
 async function boot(){
  try{
   const [languages,stored,tabs]=await Promise.all([
    chrome.i18n.getAcceptLanguages().catch(()=>[chrome.i18n.getUILanguage()]),
    chrome.storage.local.get(key),
    chrome.tabs.query({active:true,currentWindow:true})
   ]);
   preferred=ReviewLayerI18n.preferredLanguage(languages[0]||chrome.i18n.getUILanguage());
   setting=stored[key]==='zh'?'zh-CN':ReviewLayerI18n.supportedLanguages.includes(stored[key])?stored[key]:'auto';
   tabId=tabs[0]?.id??null;
   const url=tabs[0]?.url||tabs[0]?.pendingUrl||'';
   restricted=!!url&&(!/^(https?|file):/i.test(url)||/^https:\/\/(chromewebstore\.google\.com\/|chrome\.google\.com\/webstore\/)/i.test(url));
   if(restricted){status={active:false,visible:false,unavailable:true};render();return}
   if(url.startsWith('file:')){
    try{fileAccessBlocked=!(await chrome.extension.isAllowedFileSchemeAccess())}
    catch{fileAccessBlocked=true}
   }
   await refresh();
  }catch{status={active:false,visible:false,unavailable:true};note='error';render()}
 }
 power.addEventListener('click',async()=>{
  if(busy||tabId===null)return;
  busy=true;revision++;clearTimeout(timer);note='';render();
  const desired=!status.active;
  try{
   status=await chrome.runtime.sendMessage({type:'point-to-ai:set-active',tabId,active:desired});
   if(status?.unavailable)note='error';
   else if(status?.pending||Boolean(status?.active)!==desired)note='pending';
  }catch{note='error'}
  busy=false;render();scheduleRefresh();
 });
 document.querySelectorAll('input[name="language"]').forEach(input=>input.addEventListener('change',async()=>{
  if(!input.checked)return;
  setting=input.value;note='';render();
  try{await chrome.storage.local.set({[key]:setting})}catch{note='error';render()}
 }));
 $('fileSettings').addEventListener('click',()=>chrome.tabs.create({url:`chrome://extensions/?id=${chrome.runtime.id}`}));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else if(tabId!==null)refresh()});
 boot();
})();
