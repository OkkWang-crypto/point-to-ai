"""Package the reproducible engineering archive, store materials and test evidence."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo, ZIP_DEFLATED
import json,sys,hashlib,struct,subprocess
root=Path(__file__).resolve().parents[2]
results=root/'evals/v2/results'
release=root/'Release-V2.0'
base='Point-to-AI-V2.0'
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()

def write(name,entries):
 dest=root/(base+'-'+name+'.zip')
 with ZipFile(dest,'w') as z:
  for path,body in sorted(entries.items()):
   assert path and not path.startswith('/') and all(not k.startswith('.') for k in Path(path).parts),path
   info=ZipInfo(path,(2026,12,19,0,0,0));info.external_attr=0o100644<<16
   z.writestr(info,body,compress_type=ZIP_DEFLATED)
 with ZipFile(dest) as z:assert z.testzip() is None
 print(dest.name,len(entries),digest(dest))

def source():
 pkg=json.loads((root/'package.json').read_text())
 pkg['scripts'].pop('test:legacy',None)
 paths=['Point-to-AI-V092.html','src/v085/grouping.js','evals/check-standalone.mjs','evals/chrome-test.mjs',
  'evals/v084/fixtures.mjs','evals/v084/guardrails.mjs','evals/v084/library-mix.mjs',
  'evals/v086/verify.mjs','evals/v087/cards.mjs','evals/v089/interaction.mjs','evals/v089/check.mjs','evals/v090/states.mjs',
  'evals/v2/host.html','src/v088/calibrate.jsx','src/v088/package.json','src/v088/pnpm-lock.yaml']
 for pattern in ('src/v2/**/*','evals/v2/*.mjs','src/v088/components/liquid-glass/*'):
  paths.extend(p.relative_to(root).as_posix() for p in root.glob(pattern) if p.is_file() and not any(t.startswith(('.','__')) for t in p.relative_to(root).parts))
 files={p:(root/p).read_bytes() for p in paths}
 files['package.json']=(json.dumps(pkg,ensure_ascii=False,indent=2)+'\n').encode()
 files['README.md']=files['src/v2/README.md']
 write('Source',files)

def store():
 d=release/'商店资料'
 d.mkdir(parents=True,exist_ok=True)
 for name in ['01-select.png','02-review.png','03-feedback.png','icon-128.png']:
  data=(results/'store'/name).read_bytes()
  assert struct.unpack('>II',data[16:24])==((128,128) if name.startswith('icon-') else (1280,800))
  (d/name).write_bytes(data)
 (d/'短简介.txt').write_bytes((root/'src/v2/store.txt').read_bytes())
 write('Store',{f.name:f.read_bytes() for f in d.iterdir() if f.is_file() and f.suffix in ('.md','.txt','.png') and not f.name.startswith('.')})

def evidence():
 expected='performance partition clipping rules guards mixed ext functional edges optics optics-fallback hierarchy standalone tour journey languages regression store'.split()
 for key in expected:
  result=json.loads((results/(key+'.status.json')).read_text())
  assert result['ok'] and result['name']==key,key
  assert all(digest(root/name)==sha for name,sha in result['inputs'].items()),key
 files={}
 for p in results.rglob('*'):
  if not p.is_file() or p.suffix not in {'.png','.json','.log'}:continue
  if p.name.startswith(('.','base.','states.log','verify.log','perf-base.','profile.')):continue
  assert 'failure' not in p.name and 'debug' not in p.name,p
  b=p.read_bytes()
  if p.suffix!='.png':
   b=b.replace(str(root).encode(),b'.').replace(root.as_uri().encode(),b'.')
  files['results/'+p.relative_to(results).as_posix()]=b
 files['V2.0-发布验收.md']=(release/'V2.0-发布验收.md').read_bytes()
 write('QA',files)

if __name__=='__main__':
 for name in sys.argv[1:] or ['source','store','evidence']:
  {'source':source,'store':store,'evidence':evidence}[name]()
