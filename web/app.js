const preview=true
import * as T from './vendor/three/build/three.module.js'
import {HandLandmarker,FilesetResolver} from './vendor/@mediapipe/tasks-vision/vision_bundle.mjs'
const $=s=>document.querySelector(s),V=(...a)=>new T.Vector3(...a),{sin,cos,PI,exp,hypot,abs,max,min}=Math,clamp=x=>min(1,max(0,x)),tau=PI*2
const scene=new T.Scene(), camera=new T.OrthographicCamera(-2,2,2,-2,.1,30),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
document.body.prepend(renderer.domElement)
camera.position.set(0,-.094,12)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
let W,H,fruit
onresize=()=>{H=max(fruit?.padContact?4.04:3.65,(fruit?.padContact?2.55:2.45)*innerHeight/innerWidth,2.65*innerHeight/max(1,innerHeight-240));W=H*innerWidth/innerHeight
 Object.assign(camera,{left:-W/2,right:W/2,top:H/2,bottom:-H/2});camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(1.5,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)}
onresize()
scene.add(new T.HemisphereLight(0xfff9ef,0xffb781,1.48))
for(let [x,y,z,i] of [[-4,5,4,2.55],[3,2,1,1.05]]){
 let l=new T.DirectionalLight(0xfff9ec,i);l.position.set(x,y,z);scene.add(l)
 if(x<0){
  l.castShadow=true;l.shadow.mapSize.set(1024,1024)
  Object.assign(l.shadow.camera,{left:-1.7,right:1.7,bottom:-1.7,top:1.7,near:3,far:12})
  l.shadow.normalBias=.018;l.shadow.bias=-.0006
 }
}
function mesh(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
function mat(color,opts={}){return new T.MeshStandardMaterial({color,...opts})}
function texture(draw){
 let c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'))
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const shade=texture(c=>{let g=c.createRadialGradient(256,256,0,256,256,256);for(let [s,a] of [[0,.8],[.48,.6],[.75,.17],[1,0]])g.addColorStop(s,'rgba(75,32,3,'+a+')');c.fillStyle=g;c.fillRect(0,0,512,512)})
function shadow(){return mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))}
import {kneading} from './knead.js'
import {catalog} from './catalog.js'
let current,limit,kneadStart,rub
function silence(){
 rub?.silence()
 for(const a of playing)a.pause()
 playing.clear()
 lastSound=-500
}
let playing=new Set(),muted=false,lastSound=-500
function play(crack=false){
 if(muted||performance.now()-lastSound<(crack?65:310))return
 lastSound=performance.now();let a=new Audio(current.sounds[crack?(damage>=kneadStart?2:1):0]);a.playbackRate=current.rub?.93+Math.random()*.14:.82+Math.random()*.4;a.volume=crack?.52:.33;playing.add(a);a.onended=()=>playing.delete(a);a.play().catch(()=>playing.delete(a))}
$('#sound').onclick=e=>{muted=!muted;if(muted)silence();else rub?.unlock();e.target.textContent='声音 '+(muted?'关':'开')}
$('#guide').onclick=()=>{cancelInput();$('dialog').showModal()}
const baseShadow=shadow();baseShadow.position.set(.16,-.23,-2)
let pointer=null
const canvas=renderer.domElement,cursor=e=>V((e.clientX/innerWidth-.5)*W,(.5-e.clientY/innerHeight)*H+camera.position.y,0)
canvas.onpointerdown=e=>{
 if(pointer||!fruit)return;let q=cursor(e);if(!fruit?.hitTest(q))return
 if(!muted)rub?.unlock()
 canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,q,start:q.clone(),origin:fruit.contact(q),count:damage,time:performance.now()}}
canvas.onpointermove=e=>{if(pointer?.id===e.pointerId)pointer.q=cursor(e)}
canvas.onpointerup=e=>{
 if(pointer?.id!==e.pointerId)return
 if(current.rub&&pointer.count===damage&&damage<limit&&pointer.q.distanceTo(pointer.start)<.06){
  fracture(pointer.start,[pointer]);dirty=true;stress=0;armed=false
 }
 pointer=null
}
canvas.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null}
const video=$('video'),cam=$('#cam'),msg=$('#msg'),hands=[]
let tracker,stream,lastFrame=-1,lastInference=0
for(let i=0;i<2;i++){
 const group=new T.Group();scene.add(group);group.visible=false
 hands.push({group,last:-1000,points:[],marks:Array.from({length:5},()=>{let o=shadow();o.visible=false;return o})})
}
function hide(i){
 const h=hands[i];h.group.visible=false;h.last=-1000;h.marks.forEach(o=>o.visible=false);h.pull=null
}
function track(id,raw,now){
 let h=hands[id],fresh=now-h.last>155
 let pts=raw.map(({x,y,z},j)=>{
 let q=V((.5-x)*min(W,H*1.55),(.5-y)*H,-z*H)
 return fresh?q:h.points[j].lerp(q,.56)})
 h.points=pts;h.last=now;h.group.visible=true
 let dist=(a,b)=>pts[a].distanceTo(pts[b]),size=max(.15,dist(0,9),dist(5,17))
 let curl=[4,8,12,16,20].map(j=>clamp((.96-dist(j,j-3)/max(.01,dist(j,j-1)+dist(j-1,j-2)+dist(j-2,j-3)))*2.35))
 const angle=pts[6].clone().sub(pts[5]).angleTo(pts[8].clone().sub(pts[6]))
 const flex=clamp((angle-.21)/1.45)
 const gaps=[8,12,16,20].map(j=>dist(4,j)/size)
 const nearest=gaps.indexOf(min(...gaps))+1
 let gap=gaps[0]
 if(fresh){h.assist=V();h.targets=[];h.solo=false;h.flex=0;h.ready=false;h.pull=null;h.bend=curl.slice();h.side=pts[9].x<0?-1:1;h.press=0;h.pinch=0;h.target=1;h.full=false}
 const folded=curl.slice(2).filter(x=>x>.45).length
 if(!folded)h.solo=false
 if(folded===3&&flex<.16&&gap>.45)h.solo=true
 if((h.solo||gap>.59&&curl[1]<.24)&&min(...gaps)>.49)h.ready=true
 if(preview){
   if(h.pinch<.12||gaps[h.target-1]-gaps[nearest-1]>.135&&gaps[nearest-1]<.20)h.target=nearest
   gap=gaps[h.target-1]
   const near=gaps.filter(d=>d<.47).length
   h.full=(near>=3&&max(...gaps)<.54&&dist(8,20)/size<.72)||near>=2&&folded===3&&curl[1]>.45
   if(gap<.31)h.solo=false
 }
 h.bend=h.bend.map((v,i)=>v*.43+curl[i]*.57)
 // Keep a partially curled neighbouring finger from cancelling an index press.
 const indexPress=h.ready&&!h.full&&(h.solo||folded<=1)&&gap>.44&&h.pinch<.18
 if(fruit.padContact&&h.ready&&!h.solo&&folded>=2&&curl[1]>.45)h.full=true
 const bend=fruit.padContact ? (indexPress?clamp((angle-.18)/.92):0)
  : h.ready&&(h.solo||folded===0)&&gap>.52?flex:0
 h.flex+=.58*(bend-h.flex)
 let grip=h.ready&&!h.solo?clamp(preview?(.49-gap)/.31:(.57-gap)/.37):0
 h.pinch+=(grip-h.pinch)*.55
 if(!fruit.padContact&&h.pinch>.55&&!h.pull)h.pull=pts[9].clone()
 if(h.pinch<.26)h.pull=null
 if(!h.pull)h.grab=null
}
function stop(){
 cancelInput()
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true
 hide(0);hide(1);dirty=true;cam.textContent='开启摄像头';msg.textContent='摄像头已关闭 · 也可以用鼠标按住揉拉'}
async function load(){
 if(!tracker)tracker=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('./vendor/@mediapipe/tasks-vision/wasm'),{baseOptions:{modelAssetPath:'./hand.task'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.38,minHandPresenceConfidence:.38,minTrackingConfidence:.42})
 return tracker}
cam.onclick=async()=>{
 if(stream)return stop()
 if(!muted)rub?.unlock()
 lastFrame=-1
 cam.disabled=true;msg.textContent='正在加载本地手部模型…'
 try{
 await load();msg.textContent='请允许使用摄像头'
 stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false})
 video.srcObject=stream;await video.play();video.hidden=false;cam.textContent='关闭摄像头'
 stream.getVideoTracks()[0].onended=stop
 }catch(e){stop();msg.textContent=tracker?'摄像头不可用，请检查浏览器和 Mac 相机权限':'模型加载失败，请通过本地服务重新打开';console.error(e)}
 finally{cam.disabled=false}}
addEventListener('pagehide',stop)
function detect(now){
 if(stream&&video.readyState>=2&&lastFrame!==video.currentTime&&now-lastInference>32){
 lastInference=now;lastFrame=video.currentTime
 let result=tracker.detectForVideo(video,now),used=new Set()
 result.landmarks.forEach((raw,j)=>{
 let id=result.handedness[j][0].index
 let best=.84
 hands.forEach((h,i)=>{
 if(used.has(i)||!h.group.visible)return
 let d=h.points[9].distanceTo(V((.5-raw[9].x)*min(W,H*1.55),(.5-raw[9].y)*H,-raw[9].z*H))
 if(d<best){id=i;best=d}
 })
 if(used.has(id))id=1-id
 used.add(id);track(id,raw,now)})
 msg.textContent=used.size?'已识别 '+used.size+' 只手 · 弯指按压 · 捏住后向两侧拉':'请在镜头前张开双手'
 }
 hands.forEach((h,i)=>{if(now-h.last>155&&h.group.visible)hide(i)})
}
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js'
const [model]=await Promise.all([new GLTFLoader().loadAsync('./hands.glb'),...catalog.map(async item=>{
 item.group=new T.Group()
 item.group.visible=false
 scene.add(item.group)
 item.fruit=await item.module.mount(item.group)
 item.audio=item.rub?kneading(item.rub):null
 item.count=0
})])
const rigs=model.animations.map((clip,index)=>{
 const root=model.scene.getObjectByName(clip.name.replace('.',''))
 const group=new T.Group();group.rotation.x=PI/2;group.add(root);scene.add(group);group.visible=false
 const tracks=clip.tracks.map(t=>{
  const [name,prop]=t.name.split('.'),bone=root.getObjectByName(name)
  const digit=['Thumb','Index','Middle','Ring','Little'].findIndex(d=>name.startsWith(d))
  return {bone,prop,digit,sampler:t.createInterpolant()}
 })
 root.traverse(o=>{if(o.isMesh){o.frustumCulled=false
  o.castShadow=true
  if(o.material.name.startsWith('Peach')){
   const geo=o.geometry,{position:p,color_1:flush}=geo.attributes
   if(flush)geo.setAttribute('color',flush)
   o.material.color.setRGB(.89,.86,.9)
   // Extend the forearm past the bottom edge without stretching the fingers.
   for(let j=0;j<p.count;j++)if(p.getZ(j)>.31)p.setZ(j,p.getZ(j)+(p.getZ(j)-.31)*4)
   p.needsUpdate=true
  }}})
 return {group,tracks,root}
})
function pose(h,side,pads,now){
 const rig=rigs[side<0?0:1],active=h.ready&&now-h.last<=155
 const grip=active?h.pinch:0,force=h.bend.map(v=>active&&!h.solo?clamp((v-.12)/.78):0)
 force[1]=max(force[1],active?h.flex:0)
 if(grip>.02&&!h.full)force.fill(0,2)
 if(h.full&&active)force.fill(max(grip,...force))
 force[0]=max(force[0],grip);force[1]=max(force[1],grip)
 const drag=h.pull?h.points[9].clone().sub(h.pull).setZ(0).clampLength(0,.64).multiplyScalar(grip):V()
 rig.group.visible=true
 // Freeze the aiming offset at the original grip threshold. Drag is added only once.
 rig.group.position.copy(drag)
 if(fruit.padContact){
  if(!h.pull||!h.anchor)h.anchor=h.points[9]?.clone()||V(side*.55,0)
  const lateral=h.anchor.x*side-.55
  rig.group.position.add(V(side*max(-.91,min(.56,lateral*(lateral<0?1.19:.84))),
   max(-1.09,min(.95,h.anchor.y))))
 }else{
  const palm=h.pull??h.points[9]
  if(palm)rig.group.position.add(V(
   T.MathUtils.clamp(palm.x-side*.55,-1.35,1.35),
   T.MathUtils.clamp(palm.y*1.15,-1.25,1.25)))
 }
 const peak=max(...force)
 for(const {bone,prop,digit,sampler} of rig.tracks){
  const f=digit<0?peak:force[digit]
  bone[prop].fromArray(sampler.evaluate((25+24*f)/24))
 }
 rig.group.updateMatrixWorld(true)
 const digits=['Thumb','Index','Middle','Ring','Little']
 const tips=digits.map((digit,i)=>rig.root.getObjectByName(digit+'3'+(side<0?'L':'R'))
  .localToWorld(V(0,i===4?.125:.177,0)).setZ(0))
 if(fruit.padContact)grapePads(h,side,pads,rig,tips,force,peak,active,drag,grip)
 else for(let i=0;i<5;i++){
  const q=tips[i],mark=h.marks[i],f=force[i]
  const surface=fruit.height(q)
  mark.visible=surface!==undefined;mark.position.set(q.x,q.y,(surface??0)+.012)
  mark.scale.set(.32,.38,1);mark.material.opacity=.13+.24*f
  if(f>.012)pads.push({strong:h.full||grip>.55,q:q.sub(drag),force:f,drag,hand:true,side,digit:i,input:h,motion:h.points[9],stamp:h.last})
 }
 return drag.length()>.08?(drag.x*side>0?'拉伸':'揉搓'):h.full&&peak>.3?'五指抓捏':grip>.3?['','食指','中指','无名指','小指'][h.target]+'捏合':peak>.06?'按压':active?'张手准备':'请先张开手'
}
function grapePads(h,side,pads,rig,tips,force,peak,active,drag,grip){
 // Shift the whole rig slightly toward a nearby edge. Never stretch individual fingers.
 h.assist??=V()
 if(!active||h.sideAtPose!==side){h.assist.set(0,0,0);h.targets=[];h.sideAtPose=side}
 const single=active&&h.flex>.15&&grip<.18&&!h.full
 const aim=V()
 if(peak>.1&&!h.pull){
  const tip=tips[force[1]===peak?1:force.indexOf(peak)]
  const near=fruit.padContact(tip,single?.22:.17)
  if(near)aim.copy(near.point).setZ(0).sub(tip).multiplyScalar(.48*clamp(peak*2)).clampLength(0,.065)
 }
 if(!h.pull)h.assist.lerp(aim,.42)
 rig.group.position.add(h.assist)
 rig.group.updateMatrixWorld(true)
 for(let i=0;i<5;i++){
  const q=tips[i].add(h.assist)
  const mark=h.marks[i],f=force[i]
  const base=q.clone().sub(drag)
  const hit=f>.1?fruit.padContact(base,single&&i===1?.23:.18):undefined
  const surface=hit&&!drag.lengthSq()?hit.point.z:fruit.height(q)
  h.targets??=[]
  if(f<.23||(!h.pull&&f<=.60))h.targets[i]=undefined
  else if(f>.60&&h.targets[i]===undefined)h.targets[i]=hit?.id
  // Keep the contact under the pad during a drag, not at the displaced tip.
  const origin=h.targets[i]??hit?.id
  mark.visible=surface!==undefined;mark.position.set(q.x,q.y,(surface??0)+.012)
  mark.scale.set(.32,.38,1);mark.material.opacity=.13+.24*f
  if(f>.012)pads.push({single:single&&i===1,origin,q:base,force:f,drag,hand:true,side,digit:i,input:h,motion:h.points[9],stamp:h.last})
 }
 // A pinch in empty space may still move onto a berry before grabbing.
 if(grip>.60&&!h.pull&&h.points[9]&&h.targets.some(id=>id!==undefined)){
  h.pull=h.points[9].clone()
  h.anchor=h.pull.clone()
 }
}
let damage,stress,quiet,armed,settle=2,dirty=true,prevDrag=null
function cancelInput(){
 silence()
 if(pointer&&canvas.hasPointerCapture(pointer.id))canvas.releasePointerCapture(pointer.id)
 pointer=null
 hands.forEach((h,i)=>{hide(i);h.targets=[];h.assist=V();h.anchor=null;h.ready=false})
 stress=quiet=0;armed=true;prevDrag=null;dirty=true
}
function progress(){
 current.count=damage
 $('#reset').hidden=damage<limit
 $('#count').textContent=damage?'已捏 '+damage+' / '+limit:'完整'+current.name
}
function fresh(){
 cancelInput()
 damage=0;fruit.reset();progress()
}
function select(item){
 if(current===item)return
 cancelInput()
 if(current){
  current.fruit.update([],1,current.count)
  current.group.visible=false
 }
 current=item
 fruit=item.fruit;rub=item.audio;damage=item.count
 limit=item.module.limit;kneadStart=item.module.kneadStart
 item.group.visible=true
 camera.position.y=fruit.padContact?-.094:0
 onresize()
 baseShadow.scale.set(3.21,2.47,1)
 progress()
 msg.textContent=stream?'请张开手掌':'仅在本机识别手势 · '+item.hint
 $('#helpText').textContent=(fruit.padContact?'':'张手上下左右移动，对准后捏住，继续移动就能拉扯。')+item.hint+'。捏紧片刻，松开再捏。每种水果单独计数，满 15 次可恢复当前水果。'
 document.querySelectorAll('tbody tr:not(:first-child) td:last-child').forEach((td,i)=>td.textContent=item.reactions[i])
 buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',catalog[i]===item))
}
const buttons=[...document.querySelectorAll('nav button')]
buttons.forEach((btn,i)=>{btn.disabled=false;btn.onclick=()=>{select(catalog[i]);if(!muted)rub?.unlock()}})
select(catalog[0])
$('#reset').onclick=()=>{if(damage===limit)fresh()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInput()})
window.addEventListener('blur',cancelInput)
function fracture(q,pads){
 // One crack per active hand. All finger pads still deform the surface.
 const contacts=new Map()
 for(const pad of pads){
  if(fruit.padContact&&pad.origin===undefined&&!fruit.hitTest(pad.q))continue
  const previous=contacts.get(pad.side)
  if(!previous||pad.force>previous.force||(pad.force===previous.force&&pad.digit===1))
   contacts.set(pad.side,pad)
 }
 fruit.fracture(q,++damage,[...contacts.values()])
 play(true)
 progress()
}
function deform(pads,dt){
 // Check the original pad position, so a pull can extend beyond the fruit.
 const grape=!!fruit.padContact
 // Relaxed neighbouring fingers should not block the next press.
 const held=pads.some(p=>grape&&p.hand&&p.input
  ? max(p.input.flex,p.input.pinch,p.input.full?p.force:0)>=.31
  : p.force>=.23)
 if(!fruit.padContact){
  pads=pads.filter(p=>{
   if(!p.hand)return true
   const h=p.input
   if(!h?.pull)return fruit.hitTest(p.q)
   // Pin the rind UV before deformation moves it away from the fingertip.
   if(h.grab?.anchor!==h.pull||h.grab.side!==p.side)
    h.grab={anchor:h.pull,side:p.side,contacts:new Map()}
   const contacts=h.grab.contacts
   if(!contacts.has(p.digit)){
    if(!fruit.hitTest(p.q))return false
    contacts.set(p.digit,fruit.contact(p.q))
   }
   p.origin=contacts.get(p.digit)
   return true
  })
 }
 let hit=null,peak=0
 for(const pad of pads)if(pad.force>peak||(!fruit.padContact&&pad.force===peak&&pad.digit===1)){hit=pad;peak=pad.force}
 if(!held){quiet+=dt;stress=0;if(quiet>(grape?.09:.14))armed=true}else quiet=0
 const pressed=pads.filter(p=>{
  const index=p.hand&&p.digit===1&&!p.strong&&p.input?.flex>.35
  if(grape&&p.hand&&p.input){
   const h=p.input
   const intent=h.full?p.force>.48:p.single?h.flex>.46:p.digit<2&&h.pinch>.51
   return intent&&(p.origin!==undefined||fruit.hitTest(p.q))
  }
  const threshold=current.rind&&index?.59:.74
  return p.force>threshold&&(!fruit.padContact||p.origin!==undefined||fruit.hitTest(p.q))
 })
 if(armed&&pressed.length){
  stress+=dt
  const duration=grape&&pressed.some(p=>p.hand&&p.input)?.09:.24
  if(stress>=duration){
   if(damage<limit)fracture(hit.q,pressed)
   armed=false;stress=0
  }
 }else stress=0
 if(peak>.15&&!prevDrag&&(!fruit.padContact||hit.origin!==undefined||fruit.hitTest(hit.q)))play()
 prevDrag=peak>.15?hit.drag:null
 if(damage>=kneadStart&&!muted&&!document.hidden)rub?.update(pads,dt)
 fruit.update(pads,dt,damage)
 if(fruit.padContact)baseShadow.scale.set(2.72+.24*fruit.mixed,3.15-.94*fruit.mixed)
}
let last=0
addEventListener('resize',()=>dirty=true)
$('#reset').addEventListener('click',()=>dirty=true)
function frame(now){
 requestAnimationFrame(frame)
 let dt=min(.065,(now-last)/1000);last=now;if($('dialog').open)return;detect(now)
 const pads=[],shown=hands.filter(h=>h.group.visible).sort((a,b)=>a.points[9].x-b.points[9].x)
 rigs.forEach(r=>r.group.visible=false)
 let labels=shown.map((h,i)=>pose(h,shown.length===2?i*2-1:h.side,pads,now))
 if(shown.length)msg.textContent=labels.join(' · ')+(fruit.padContact?'　｜　张手松开':'　｜　张手移动 · 捏住拉扯')
 if(pointer){
 let drag=pointer.q.clone().sub(pointer.start).clampLength(0,.85)
 pads.push({q:pointer.start,origin:pointer.origin,motion:pointer.q,input:pointer,force:clamp((now-pointer.time)/460+drag.length()),drag})
 }
 if(shown.length||pads.length||dirty)settle=2
 if(settle>0){
 deform(pads,dt);renderer.render(scene,camera);settle-=dt;dirty=false
 }
}
requestAnimationFrame(frame)
