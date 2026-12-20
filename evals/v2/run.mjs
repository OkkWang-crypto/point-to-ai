// All cases use the same release artifacts and write local evidence only.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const dir=resolve('evals/v2/results');
mkdirSync(dir+'/ui',{recursive:true});
const suite={
  "journey": "PTAI_JOURNEY_REPORT=evals/v2/results/journey.json node evals/v2/journey.mjs Point-to-AI-V2.0.html",
  "regression": "node evals/v2/regression.mjs",
  "tour": "node evals/v2/tour.mjs",
  "guards": "node evals/v084/guardrails.mjs Point-to-AI-V2.0.html evals/v2/results/guards.json",
  "mixed": "node evals/v084/library-mix.mjs Point-to-AI-V2.0.html evals/v2/results/mixed.json",
  "optics-fallback": "node evals/v2/optics.mjs --fallback",
  "functional": "node evals/v2/functional.mjs",
  "ext": "node evals/v2/extension.mjs Point-to-AI-V2.0-Chrome evals/v2/results/ext.json",
  "hierarchy": "node evals/v2/hierarchy.mjs --extension",
  "standalone": "node evals/v2/hierarchy.mjs",
  "partition": "node evals/v2/partition.mjs Point-to-AI-V2.0.html evals/v2/results/partition.json",
  "languages": "node evals/v2/languages.mjs",
  "rules": "node evals/v2/rules.mjs Point-to-AI-V2.0.html evals/v2/results/rules.json",
  "optics": "node evals/v2/optics.mjs",
  "performance": "PTAI_REPORT=evals/v2/results/performance.json node evals/v2/performance.mjs",
  "edges": "node evals/v2/edges.mjs",
  "clipping": "node evals/v2/clipping.mjs",
  "store": "node evals/v2/store.mjs"
};
const names=process.argv.length>2?process.argv.slice(2):'performance partition clipping rules guards mixed ext functional edges optics optics-fallback hierarchy standalone tour journey languages regression store'.split(' ');
const digest=name=>createHash('sha256').update(readFileSync(name)).digest('hex');
const files=['Point-to-AI-V2.0.html','Point-to-AI-V2.0-Chrome.zip','Point-to-AI-V2.0-Chrome/content.js'];
const hashes=()=>Object.fromEntries(files.map(f=>[f,digest(f)]));
const inputs=hashes();
for(const name of names){
 if(!Object.hasOwn(suite,name))throw Error('Unknown suite '+name);
 const env={...process.env,PTAI_PLAYWRIGHT:process.env.PTAI_PLAYWRIGHT||require.resolve('playwright-core'),
  PTAI_FIXTURES:process.env.PTAI_FIXTURES||resolve('evals/v2/work/fixtures')};
 const args=suite[name].split(' ');
 while(args[0]?.startsWith('PTAI_')){const [k,v]=args.shift().split('=');env[k]=v}
 if(args.shift()!=='node')throw Error(name);
 const run=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:32*1024*1024,env});
 const log=[run.stdout,run.stderr,run.error?.message].filter(Boolean).join('\n');
 writeFileSync(dir+'/'+name+'.log',log);
 const ok=run.status===0&&JSON.stringify(inputs)===JSON.stringify(hashes());
 writeFileSync(dir+'/'+name+'.status.json',JSON.stringify({name,ok,inputs},null,2));
 console.log(ok?'PASS':'FAIL',name,ok?log.trim().split('\n').at(-1)?.slice(0,180):log.slice(-950));
 if(!ok)process.exitCode=1;
}
