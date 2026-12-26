// Resolve the local module graph and assets with blob URLs for file://.
const assets = {}, modules = {}
const url = (body,type)=>URL.createObjectURL(new Blob([body],{type}))
function resolve(name, from) {
  if(name==='three')return 'vendor/three/build/three.module.js'
  return new URL(name,'https://local.invalid/'+from).pathname.slice(1)
}
function moduleURL(key){
  if(assets[key])return assets[key]
  let code=modules[key]
  if(!code)throw Error('Missing module '+key)
  code=code.replace(/(\bfrom\s*['"])([^'"]+)(['"])/g,(all,start,path,end)=>{
    const target=resolve(path,key)
    return modules[target]?start+moduleURL(target)+end:all
  })
  if(key==='app.js'){
    code=code.replace("await FilesetResolver.forVisionTasks('./vendor/@mediapipe/tasks-vision/wasm')","await offlineWasm(FilesetResolver)")
        .replace("'./hand.task'","asset('hand.task')").replace("'./hands.glb'","asset('hands.glb')")
        .replace('new Audio(current.sounds[crack?(damage>=kneadStart?2:1):0])','new Audio(asset(current.sounds[crack?(damage>=kneadStart?2:1):0]))')
  }
  if(key==='knead.js')code=code.replace('fetch(url)','fetch(asset(url))')
  if(key==='orange.js')code=code.replace('"./fruit.bin"', "asset('fruit.bin')")
  if(key==='pulp.js')code=code.replace("'gold.png'", "asset('gold.png')")
  if(key.endsWith('/index.js'))code=code.replace(/new URL\((\w+),import.meta.url\)/g, "asset('"+key.split('/')[0]+"/'+$1)")
  return assets[key]=url(code,'text/javascript')
}
window.asset=key=>assets[key]
window.offlineWasm=async resolver=>{
  const set=await resolver.forVisionTasks('vendor/@mediapipe/tasks-vision/wasm')
  for(const k of ['wasmLoaderPath','wasmBinaryPath'])set[k]=asset(set[k])
  return set
}
try{
  for(const [key,[type,encoded]] of Object.entries(data)){
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    const response=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
    if(type==='text/javascript'&&!key.includes('/wasm/'))modules[key]=await response.text()
    else assets[key]=url(await response.arrayBuffer(),type)
    delete data[key]
  }
  await import(moduleURL('app.js'))
}catch(e){
  document.querySelector('#msg').textContent='加载失败，请用新版 Chrome 打开，或通过本地服务启动。'
  console.error(e)
}
