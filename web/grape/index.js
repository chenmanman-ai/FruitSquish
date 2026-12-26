import * as T from 'three'
export const limit=15,kneadStart=11
const {sin,cos,exp,hypot,min,max,PI}=Math, clamp=x=>max(0,min(1,x))
const V=(...a)=>new T.Vector3(...a)
const cols=48,rows=32,size=cols*rows*3
function grid(){
 const indices=[]
 for(let i=0;i<cols*(rows-1);i++){
  const j=i%cols===cols-1?i-cols+1:i+1
  indices.push(i,i+cols,j,j,i+cols,j+cols)
 }
 return indices
}
// Irregular bloom and two studio reflections, evaluated in the moving surface frame.
function finish(wet){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:wet?.21:.36,side:T.DoubleSide})
 m.customProgramCacheKey=()=>wet?'juice':'skin'
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=normalize(normal);
   float edge=pow(1.-abs(N.z),2.);
   float windowLight=pow(max(0.,dot(N,normalize(vec3(-.38,.37,1.)))),${wet?'155.':'61.'});
   vec2 band=mat2(.86,.51,-.51,.86)*(N.xy-vec2(.27,.32));
   float strip=exp(-dot(band*vec2(22.,5.),band*vec2(22.,5.)));
   outgoingLight=outgoingLight*.77+diffuseColor.rgb*(.21+edge*.31)
    + vec3(1.,1.,.95)*((windowLight+strip*.78)*${wet?'1.78':'.61'}+edge*.09);
   #include <opaque_fragment>`)
 }
 return m
}
export async function mount(scene){
 async function read(name){
  const r=await fetch(new URL(name,import.meta.url))
  if(!r.ok)throw Error('青提模型加载失败 '+name)
  return name.endsWith('json')?r.json():r.arrayBuffer()
 }
 const [layout,raw,blob]=await Promise.all(['layout.json','berries.bin','mound.bin'].map(read))
 const data=new Float32Array(raw),skin=finish(false),juice=finish(true),faces=grid()
 const group=new T.Group();scene.add(group)
 function make(base,idx,wet,id){
  const g=new T.BufferGeometry(),color=new Float32Array(base.length)
  g.setAttribute('position',new T.BufferAttribute(base.slice(),3).setUsage(T.DynamicDrawUsage))
  g.setIndex(idx)
  for(let i=0;i<base.length;i+=3){
   const x=base[i],y=base[i+1],z=base[i+2]
   const cloud=.058*sin(26*x+sin(32*y))*cos(29*y+17*z)+.039*sin(53*y+47*x)*sin(39*z)+.019*sin(215*x+61*z)
   let occlusion=1
   if(id>=0)for(const [j,b] of layout.entries()){
    if(j===id)continue
    const dz=z-(j<14?-.52+b[2]+.045*sin(4*j):.194+.041*cos(2*j))
    const gap=hypot(x-b[0],y-b[1],dz)-b[2]
    occlusion*=1-.34*exp(-max(0,gap)*10)
   }
   const shade=occlusion*(1+cloud*(wet?.94:1.43))
   const tint=wet?[.438,.608,.175]:[.284+.048*sin(7*id),.42+.027*cos(4*id),.027+.018*sin(3*id)]
   for(let k=0;k<3;k++)color[i+k]=tint[k]*shade
  }
  g.setAttribute('color',new T.BufferAttribute(color,3))
  const o=new T.Mesh(g,wet?juice:skin);group.add(o);o.frustumCulled=false
  o.castShadow=true;o.receiveShadow=true;o.userData.id=id
  return {o,g,base,a:g.attributes.position.array}
 }
 const berries=layout.map(([x,y,r],id)=>{
  const at=k=>data.subarray((id*3+k)*size,(id*3+k+1)*size)
  return {id,x,y,r,z:id<14?-.52+r+.045*sin(4*id):.194+.041*cos(2*id),
   shell:make(at(0),faces,false,id),open:at(1),pulp:make(at(2),faces,true,id)}
 })
 const n=new Uint32Array(blob,0,1)[0]
 const mound=make(new Float32Array(blob,4,n*3),new T.BufferAttribute(new Uint32Array(blob,4+n*12),1),true,-1)
 const stems=[]
 const vine=new T.Group();group.add(vine)
 const wood=new T.MeshStandardMaterial({color:0x829333,roughness:.53})
 function branch(points,r){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),14,r,8)
  const o=new T.Mesh(g,wood);vine.add(o);o.castShadow=true;stems.push({g,a:g.attributes.position.array,base:g.attributes.position.array.slice()})
 }
 branch([V(0,-.91,-.23),V(0,.39,-.03),V(0,.98,-.04),V(-.06,1.26,.11)],.033)
 branch([V(-.03,1.16,.046),V(.12,1.12,.048),V(.21,1.08,.042)],.015)
 for(const b of berries)branch([V(0,b.y+.14,-.08),V(b.x*.6,b.y+.14,b.z),V(b.x,b.y,b.z)],.017)
 const ray=new T.Raycaster()
 const surfaces=[mound.o,...berries.flatMap(b=>[b.shell.o,b.pulp.o])]
 function pick(q){
  ray.set(V(q.x,q.y,3),V(0,0,-1))
  return ray.intersectObjects(surfaces.filter(o=>o.visible),false)[0]
 }
 const contact=q=>pick(q)?.object.userData.id
 // Camera pads have area. Search the deformed surface only after an exact miss.
 function padContact(q,radius=.125){
  const direct=pick(q)
  if(direct)return {id:direct.object.userData.id,point:direct.point}
  let best=radius*radius,point
  for(const o of surfaces){
   if(!o.visible)continue
   const g=o.geometry,s=g.boundingSphere
   if(hypot(s.center.x-q.x,s.center.y-q.y)>s.radius+radius)continue
   const a=g.attributes.position.array
   for(let i=0;i<a.length;i+=3){
    const d=(q.x-a[i])**2+(q.y-a[i+1])**2
    if(d<best){best=d;point=V(a[i],a[i+1],a[i+2])}
   }
  }
  if(!point)return
  // Resolve occlusion from the camera, just inside the silhouette.
  const inside=point.clone().lerp(q,-.08)
  const hit=pick(inside)||pick(point)
  if(hit)return {id:hit.object.userData.id,point:hit.point}
 }
 function height(q){
  const hit=pick(q)
  return hit?.point.z
 }
 let mixed=0,phase=0
 const exposed=new Float32Array(19)
 function fracture(q,count,pads){
  const ids=new Set()
  for(const p of pads){
   const id=p.origin??contact(p.q)
   if(id>=0)ids.add(id)
  }
  if(!ids.size&&contact(q)>=0)ids.add(contact(q))
  for(const id of ids){
   const target=berries[id],repeat=target.goal>0
   target.goal=min(1.3,target.goal+1);target.kick=1
   const near=berries.filter(b=>!b.goal).sort((a,b)=>hypot(a.x-target.x,a.y-target.y)-hypot(b.x-target.x,b.y-target.y))
   for(const b of near.slice(0,repeat||count>=5?count>=8?2:1:0)){b.goal=1;b.kick=.74}
  }
  if(count>=kneadStart)for(const b of berries)b.goal=max(1,b.goal)
 }
 function refresh(part){
  part.g.attributes.position.needsUpdate=true;part.g.computeVertexNormals();part.g.computeBoundingSphere()
 }
 function update(pads,dt,count){
  const ease=1-exp(-dt*12)
  phase+=(count-phase)*(1-exp(-dt*7))
  mixed=clamp((phase-10)/5)
  const blend=mixed*mixed*(3-2*mixed)
  vine.visible=blend<.65;vine.scale.setScalar(1-blend)
  const active=pads.filter(p=>p.force>.005)
  // Same continuous field on both sides of each split and on the connected core.
  function warp(part,i,x,y,z){
   let dx=0,dy=0,dent=0,total=0
   for(const p of active){
    const u=x-p.q.x,v=y-p.q.y,d=u*u+v*v
    const influence=p.force*exp(-d*(11-8*blend))
    dx+=influence*p.drag.x;dy+=influence*p.drag.y;total+=influence
    dent=max(dent,p.force*exp(-d*(44-23*blend)))
   }
   const gain=(.49+.53*blend)/max(1,total)
   const a=part.a
   a[i]+=(x+dx*gain-a[i])*ease
   a[i+1]+=(y+dy*gain-a[i+1])*ease
   a[i+2]+=(z-dent*(.146+.17*blend)-a[i+2])*ease
  }
  if(vine.visible)for(const stem of stems){
   const a=stem.base
   for(let i=0;i<a.length;i+=3)warp(stem,i,a[i],a[i+1],a[i+2])
   refresh(stem)
  }
  for(const b of berries){
   b.amount+=(b.goal-b.amount)*(1-exp(-dt*15));b.kick*=exp(-dt*6)
   const f=clamp(b.amount),extra=max(0,b.amount-1)
   exposed[b.id]=f
   b.shell.o.visible=blend<.94;b.pulp.o.visible=f>.025&&blend<.99
   if(!b.shell.o.visible&&!b.pulp.o.visible)continue
   let dx=0,dy=0,press=0
   for(const p of active){
    const u=b.x-p.q.x,v=b.y-p.q.y,d=u*u+v*v
    const w=p.force*exp(-d*5)
    dx+=u*w*.16;dy+=v*w*.16;press=max(press,p.force*exp(-d*16))
   }
   for(const other of berries)if(other.kick>.01&&other!==b){
    const u=b.x-other.x,v=b.y-other.y,w=other.kick*exp(-5*(u*u+v*v))
    dx+=u*w*.32;dy+=v*w*.32
   }
   for(const part of [b.shell,b.pulp]){
    if(!part.o.visible)continue
    const flesh=part===b.pulp
    const scale=(1.078+.1*press+.048*b.kick)*(flesh?(.72+.28*f+.14*extra):(1-.12*extra))*(1-blend**2)
    for(let i=0;i<size;i+=3){
     const pos=k=>flesh?part.base[i+k]:part.base[i+k]*(1-f)+b.open[i+k]*f
     const x=(b.x+dx)*(1-.23*blend)+(pos(0)-b.x)*scale
     const y=(b.y+dy)*(1-.59*blend)+(pos(1)-b.y)*scale
     const z=(b.z+(pos(2)-b.z)*(1-.23*press)*(flesh?f+.42*extra+.22*b.kick:1))*(1-blend)-.14*blend
     warp(part,i,x,y,z)
    }
    refresh(part)
   }
  }
  mound.o.visible=blend>.005
  if(mound.o.visible){
   const a=mound.base
   for(let i=0;i<a.length;i+=3)warp(mound,i,a[i]*(.69+.31*blend),a[i+1]*(.7+.3*blend),a[i+2]*blend-.49*(1-blend))
   refresh(mound)
  }
 }
 function reset(){
  mixed=phase=0
  for(const b of berries){
   b.amount=b.goal=b.kick=0;b.shell.a.set(b.shell.base);b.pulp.a.set(b.pulp.base)
  }
  for(const stem of stems)stem.a.set(stem.base)
  mound.a.set(mound.base);update([],1,0)
 }
 reset()
 return {hitTest:q=>!!pick(q),contact,padContact,height,reset,fracture,update,exposed,get mixed(){return mixed},
  dispose(){scene.remove(group);group.traverse(o=>o.geometry?.dispose());for(const m of [skin,juice,wood])m.dispose()}}
}
