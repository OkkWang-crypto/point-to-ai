// Toolbar action opens popup.html. Page access is granted only by that user gesture.
const contentBatches=[['i18n.js','core.js','assets.js'],['viewer.js','audit-data.js'],['content.js']];
const activationQueues=new Map();

async function sessionStatus(tabId){
 if(!Number.isInteger(tabId))return{active:false,visible:false,unavailable:true};
 try{
  return await chrome.tabs.sendMessage(tabId,{type:'point-to-ai:content-status'});
 }catch(error){
  if(/Receiving end does not exist|Could not establish connection/i.test(error.message))return{installed:false,active:false,visible:false};
  return{active:false,visible:false,unavailable:true,error:error.message};
 }
}

async function setSessionActive(tabId,active){
 if(!Number.isInteger(tabId))return{active:false,visible:false,unavailable:true};
 try{
  const status=await sessionStatus(tabId);
  if(status.unavailable)return status;
  if(active&&!status.installed){
   for(const files of contentBatches)await chrome.scripting.executeScript({target:{tabId},files});
   for(let attempt=0;attempt<50;attempt++){
    const ready=await sessionStatus(tabId);
    if(ready.installed||ready.unavailable)return ready;
    await new Promise(resolve=>setTimeout(resolve,40));
   }
  }else if(status.installed){
   await chrome.scripting.executeScript({target:{tabId},func:value=>globalThis.ReviewLayerSession?.setActive(value),args:[Boolean(active)]});
  }
  return await sessionStatus(tabId);
 }catch(error){return{active:false,visible:false,unavailable:true,error:error.message}}
}

function queueActivation(tabId,active){
 const previous=activationQueues.get(tabId)||Promise.resolve();
 const task=previous.then(()=>setSessionActive(tabId,active));
 activationQueues.set(tabId,task);
 task.finally(()=>{if(activationQueues.get(tabId)===task)activationQueues.delete(tabId);});
 return task;
}

chrome.runtime.onMessage.addListener((request,sender,sendResponse)=>{
 if(sender.id!==chrome.runtime.id||!['point-to-ai:status','point-to-ai:set-active'].includes(request?.type))return;
 const action=request.type==='point-to-ai:status'?sessionStatus(request.tabId):queueActivation(request.tabId,request.active);
 action.then(sendResponse,error=>sendResponse({active:false,visible:false,unavailable:true,error:error.message}));
 return true;
});


// Chrome's session store keeps drafts and verification observations within their originating tab.
const volatilePrefix='point-to-ai:v079:tab:';
async function tabStorage(request,sender){
 if(!sender.tab||!Number.isInteger(sender.tab.id)||sender.frameId!==0||!sender.url)return {ok:false};
 const url=new URL(sender.url);
 if(!['http:','https:','file:'].includes(url.protocol))return {ok:false};
 const project=url.protocol==='file:'?'file:'+url.pathname.slice(0,url.pathname.lastIndexOf('/')+1):url.origin;
 const prefix=volatilePrefix+sender.tab.id+':'+encodeURIComponent(project)+':';
 if(request.type==='point-to-ai:v079-session-read'){
  const current=await chrome.storage.session.get(null);
  return {ok:true,values:Object.fromEntries(Object.entries(current).filter(([key])=>key.startsWith(prefix))
   .map(([key,value])=>[key.slice(prefix.length),value]))};
 }
 const {key,value}=request;
 const allowed=typeof key==='string'&&key.length<4096&&
  (key==='point-to-ai:verified-host-observations:v1'||key.startsWith('point-to-ai:audit-draft:v1:document:'));
 if(!allowed||value!==null&&(typeof value!=='string'||value.length>2000000))return {ok:false};
 if(value===null)await chrome.storage.session.remove(prefix+key);
 else await chrome.storage.session.set({[prefix+key]:value});
 return {ok:true};
}
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
 if(sender.id!==chrome.runtime.id||!['point-to-ai:v079-session-read','point-to-ai:v079-session-write'].includes(request?.type))return;
 tabStorage(request,sender).then(respond,()=>respond({ok:false}));
 return true;
});
chrome.tabs.onRemoved.addListener(async tabId=>{
 const prefix=volatilePrefix+tabId+':';
 const keys=Object.keys(await chrome.storage.session.get(null)).filter(key=>key.startsWith(prefix));
 if(keys.length)await chrome.storage.session.remove(keys);
});

