"""Build an offline HTML from the web directory using Python 3 only."""
import base64, gzip, json, os
from pathlib import Path
root = Path(__file__).resolve().parent
web = root / 'web'
types = {'.js':'text/javascript', '.mjs':'text/javascript', '.wasm':'application/wasm',
         '.json':'application/json', '.png':'image/png', '.wav':'audio/wav',
         '.task':'application/octet-stream', '.bin':'application/octet-stream', '.glb':'model/gltf-binary'}
files = {}
for file in sorted(web.rglob('*')):
    name = file.relative_to(web).as_posix()
    if file.suffix not in types or file.name in ('package.json','juice.png'): continue
    packed = gzip.compress(file.read_bytes(), compresslevel=6, mtime=0)
    files[name] = [types[file.suffix],base64.b64encode(packed).decode()]
html = (web/'index.html').read_text().split('<script type="importmap">')[0]
loader = (root/'offline.js').read_text()
(root/'index.html').write_text(html+'<script type="module">\nconst data='+json.dumps(files)+';\n'+loader+'\n</script></html>\n')
