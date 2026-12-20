// Run the review and audit modules in Chrome's isolated extension world.
(() => {
'use strict';
if (globalThis.PointToAIV2PackageLoading) return globalThis.PointToAIV2PackageLoading;
const start = (async () => {
 if (globalThis.ReviewLayerSession) return;
 if (document.querySelector('reviewlayer-root')) throw new Error('Point to AI already has a session on this page.');
 const ptaiPage = document.body;
 if (!ptaiPage) throw new Error('The document has no page body.');
 let ptaiHost;
 const projectFor = url => url.protocol === 'file:' ? 'file:' + url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1) : url.origin;
 const ptaiProject = projectFor(new URL(location.href));
 const ptaiViewport = {
  clientLeft: 0, clientTop: 0,
  get clientWidth() { return document.documentElement.clientWidth || innerWidth; },
  get clientHeight() { return document.documentElement.clientHeight || innerHeight; },
  getBoundingClientRect() {
   return {left:0, top:0, right:this.clientWidth, bottom:this.clientHeight, width:this.clientWidth, height:this.clientHeight};
  },
  addEventListener(type, listener, options) { document.addEventListener(type, listener, options); }
 };
 function scrollMeasuredPage(event) {
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? ptaiViewport.clientHeight : 1;
  let x = event.deltaX * scale, y = event.deltaY * scale;
  const pointed = document.elementsFromPoint(event.clientX, event.clientY).find(el => el !== ptaiHost && ptaiPage.contains(el));
  for (let node = pointed; node && node !== ptaiPage && (x || y); node = node.parentElement) {
   const style = getComputedStyle(node);
   const scrolly = /(auto|scroll|overlay)/.test(style.overflowY) && node.scrollHeight > node.clientHeight;
   const scrollx = /(auto|scroll|overlay)/.test(style.overflowX) && node.scrollWidth > node.clientWidth;
   if (!scrollx && !scrolly) continue;
   const oldX = node.scrollLeft, oldY = node.scrollTop;
   node.scrollBy({left:scrollx ? x : 0, top:scrolly ? y : 0, behavior:'instant'});
   x -= node.scrollLeft - oldX;
   y -= node.scrollTop - oldY;
   if (scrollx && style.overscrollBehaviorX !== 'auto') x = 0;
   if (scrolly && style.overscrollBehaviorY !== 'auto') y = 0;
  }
  if (x || y) window.scrollBy({left:x, top:y, behavior:'instant'});
 }

 // Synchronous model reads are backed by extension storage, never the reviewed site's storage.
 const prefix = 'point-to-ai:v079:model:' + encodeURIComponent(ptaiProject) + ':';
 const keys = ['ptai-v054-profile:', 'ptai-v055-identity:', 'ptai-v059-standards:']
  .map(key => prefix + key + ptaiProject).concat(prefix+'point-to-ai:measure-toolbar:v1');
 const [stored, transient] = await Promise.all([
  chrome.storage.local.get([...keys,'point-to-ai:first-use:v1']).catch(() => ({})),
  chrome.runtime.sendMessage({type:'point-to-ai:v079-session-read'}).catch(() => ({}))
 ]);
 function cacheStore(initial, write) {
  const cache = new Map(Object.entries(initial));
  const pending = new Map();
  let nextVersion = 0;
  function update(key, value) {
   const version = ++nextVersion, previous = cache.get(key) ?? null;
   pending.set(key, version);
   if (value === null) cache.delete(key); else cache.set(key, value);
   write(key, value, previous).then(result => {
    if (pending.get(key) === version && typeof result?.value === 'string') cache.set(key, result.value);
   }).catch(error => console.warn('Point to AI local storage:', error.message)).finally(() => {
    if (pending.get(key) === version) pending.delete(key);
   });
  }
  return {
   getItem(key) { return cache.get(key) ?? null; },
   setItem(key, value) { update(key, String(value)); },
   removeItem(key) { update(key, null); },
   receive(key, value) {
    if (pending.has(key)) return;
    if (value === undefined) cache.delete(key); else cache.set(key, value);
   }
  };
 }
 const ptaiAuditStorage = cacheStore(Object.fromEntries(Object.entries(stored).map(([key,value]) => [key.startsWith(prefix)?key.slice(prefix.length):key,value])),
  async (key,value) => {
   if(value===null)await chrome.storage.local.remove(prefix+key);
   else await chrome.storage.local.set({[prefix+key]:value});
  });
 chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const [key,change] of Object.entries(changes)) {
   if (key.startsWith(prefix)) ptaiAuditStorage.receive(key.slice(prefix.length), change.newValue);
  }
 });
 const sessionStorage = cacheStore(transient.values || {},
  async (key,value) => {
   const result=await chrome.runtime.sendMessage({type:'point-to-ai:v079-session-write',key,value});
   if (!result?.ok) throw new Error('Could not save tab state.');
  });
 const {knowledge:ptaiKnowledge, antd:ptaiAntDesignCatalog} = globalThis.PointToAIAuditData;


