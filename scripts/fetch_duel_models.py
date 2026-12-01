"""Fetch pinned local rendering dependencies and CC0 rigged knight assets."""
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT=Path(__file__).resolve().parents[1]
DEST=ROOT/'assets'/'models'
DEST.mkdir(parents=True,exist_ok=True)
base='https://pub-63ab27389d044634a73e89c1a0c6d4a6.r2.dev/free-library/3d-models/'
files={
 'vendor/three.module.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
 'vendor/GLTFLoader.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js',
 'vendor/DRACOLoader.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/DRACOLoader.js',
 **{f'vendor/{name}':f'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/{name}' for name in ['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js']},
 'vendor/BufferGeometryUtils.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/BufferGeometryUtils.js',
 'vendor/SkeletonUtils.js':'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/SkeletonUtils.js',
 'vendor/THREE-LICENSE.txt':'https://cdn.jsdelivr.net/npm/three@0.170.0/LICENSE',
 'vendor/DRACO-LICENSE.txt':'https://raw.githubusercontent.com/google/draco/1.5.7/LICENSE',
 **{f'assets/models/{name}.glb':f'{base}{name}/{name}.glb' for name in ['silver-knight','t1-sentinel','azure-champion']},
 **{f'assets/models/{name}-lod.glb':f'{base}{name}/preview.glb' for name in ['silver-knight','t1-sentinel']},
 **{f'assets/models/{name}-preview.webp':f'https://www.autosprite.io/free-library/3d-models/{name}/thumb.webp' for name in ['silver-knight','t1-sentinel','azure-champion']},
}
records=[]
for name,url in files.items():
 path=ROOT/name
 if not path.exists():
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
  with urllib.request.urlopen(req,timeout=120) as response:data=response.read()
  if name.endswith('.glb'):assert data[:4]==b'glTF',name
  if name.endswith('.js'):
   data=data.decode().replace("from 'three'","from './three.module.js'").replace("'../utils/BufferGeometryUtils.js'","'./BufferGeometryUtils.js'").encode()
  path.write_bytes(data)
 data=path.read_bytes()
 records.append({'file':name,'source':url,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)})
 print(name,len(data),flush=True)
(DEST/'sources.json').write_text(json.dumps({'license':'CC0 1.0 for AutoSprite models; MIT for Three.js','models_source':'https://www.autosprite.io/free-3d-models','files':records},indent=2),encoding='utf-8')
