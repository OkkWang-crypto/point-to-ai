 const text=enclosed.text.filter(item=>mode.auditPicked.has(item.parentEl)).slice(0,300-targets.length);
 return [...targets,...text].sort(orderEntries);
