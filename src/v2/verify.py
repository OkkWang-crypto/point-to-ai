"""Fail if the actual upload ZIP is stale or contains a non-release file."""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
import hashlib,json,re,struct,subprocess
root=Path(__file__).resolve().parents[2]
name='Point-to-AI-V2.0-Chrome'
dist=root/name
archive=root/(name+'.zip')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
locales=('zh_CN','zh_TW','ja','ko','de','fr','es','pt_BR','en')
runtime={'core.js','i18n.js','assets.js','viewer.js','content.js','background.js','popup.js','audit-data.js'}
required=runtime|{'manifest.json','popup.html','popup.css','third-party-notices.txt','ui-font-license.txt'}
required.update('_locales/'+l+'/messages.json' for l in locales)
required.update('icons/icon-'+str(k)+'.png' for k in [16,32,48,128])
with ZipFile(archive) as z:
 assert z.testzip() is None
 assert len(set(z.namelist()))==len(z.namelist()) and set(z.namelist())==required
 assert {p.relative_to(dist).as_posix() for p in dist.rglob('*') if p.is_file() and not p.name.startswith('.')}==required
 for file in required:
  assert z.read(file)==(dist/file).read_bytes(),file
 m=json.loads(z.read('manifest.json'))
 assert m['manifest_version']==3 and m['version']=='2.0' and m['version_name']=='V2.0'
 assert m['default_locale']=='en' and m['name']=='__MSG_extName__'
 assert m['background']['service_worker'] in runtime
 assert m['action']['default_popup']=='popup.html'
 assert set(m['permissions'])=={'activeTab','storage','scripting','clipboardWrite','unlimitedStorage'}
 assert m['host_permissions']==['file:///*']
 assert not {'content_scripts','externally_connectable','update_url','key','web_accessible_resources'}&m.keys()
 for size,icon in m['icons'].items():
  data=z.read(icon)
  assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(int(size),)*2
 for key in locales:
  msg=json.loads(z.read('_locales/'+key+'/messages.json'))
  assert msg['extName']['message']=='Point to AI'
  assert 0<len(msg['extDescription']['message'])<=132
  assert msg['actionTitle']['message']
 for path in runtime:
  subprocess.run(['node','--check',str(dist/path)],check=True)
  s=z.read(path).decode()
  assert not re.search(r'\b(?:eval|import)\s*\(|new\s+Function\s*\(',s),path
 assert not re.search(r'<script[^>]*src=.https?:',z.read('popup.html').decode())
 assert b'chrome-extension://' not in z.read('manifest.json')
 assert b'id="demoPage"' not in z.read('content.js')
 print('PASS  MV3  V2.0  %s files  %s locales  %s scripts  4 PNG sizes'%(len(required),len(locales),len(runtime)))
 print('SHA-256',sha(archive))
print('HTML',sha(root/'Point-to-AI-V2.0.html'))
