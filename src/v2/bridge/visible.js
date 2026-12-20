function visible(e,viewport=wrap.getBoundingClientRect(),r=e?.getBoundingClientRect()){
 if(!e?.isConnected||e===ptaiHost||!page.contains(e)||r.width<3||r.height<3||
    r.right<=viewport.left||r.left>=viewport.right||r.bottom<=viewport.top||r.top>=viewport.bottom)return false;
 const s=getComputedStyle(e);
 return s.display!=='none'&&s.visibility==='visible'&&Number(s.opacity)>0;
}
