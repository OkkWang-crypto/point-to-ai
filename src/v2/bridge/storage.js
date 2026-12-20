 if(storageArea){
  if(typeof storageArea.getKeys!=='function')return storageArea.get(null);
  const keys=(await storageArea.getKeys()).filter(key=>key===DRAFT||key.startsWith(projectPrefix)||legacyPage(key));
  return storageArea.get(keys);
 }
