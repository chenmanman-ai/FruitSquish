import * as T from 'three'
export const limit=15,kneadStart=12
const {sin,cos,max,min,exp,sqrt}=Math,clamp=x=>min(1,max(0,x))
import {fractures} from './fractures.js'
function pulpGrain(){
 const width=1536,height=768
 const data=new Uint8Array(width*height*4)
 let state=503
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const cells=Float32Array.from({length:width*height/9},rand)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x)
  const grain=rand(),cell=cells[Math.floor(y/3)*width/3+Math.floor(x/3)]
  const frost=grain>.85?rand()**2:0
  data[i]=min(255,160+52*grain+43*cell+40*frost)
  data[i+1]=min(255,64+76*grain+46*cell+147*frost)
  data[i+2]=min(255,90+56*grain+52*cell+120*frost)
  data[i+3]=255
 }
 const tex=new T.DataTexture(data,width,height)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
export async function mount(scene){
 const read=async file=>{const r=await fetch(new URL(file,import.meta.url));if(!r.ok)throw Error('西瓜资源加载失败');return r.arrayBuffer()}
 const [bin,seedBin]=await Promise.all([read('model.bin'),read('seeds.bin')])
 const [n,outer,nf]=new Uint32Array(bin,0,3),base=new Float32Array(bin,12,3*n)
 const colors=new Float32Array(bin,12+24*n,3*n)
 const sg=new T.BufferGeometry()
 const raw=base.subarray(0,outer*3)
 sg.setAttribute('position',new T.BufferAttribute(raw.slice(),3))
 sg.setAttribute('normal',new T.BufferAttribute(raw.slice(),3))
 sg.setAttribute('color',new T.BufferAttribute(colors.subarray(0,3*outer),3))
 const uv=new Float32Array(2*outer)
 for(let i=0;i<outer;i++){uv[2*i]=.5+.5*raw[3*i];uv[2*i+1]=.5+.5*raw[3*i+1]}
 sg.setAttribute('uv',new T.BufferAttribute(uv,2))
 const indices=new Uint32Array(bin,12+36*n,3*nf)
 sg.setIndex(new T.BufferAttribute(indices.subarray(0,indices.findIndex(v=>v>=outer)),1))
 const shell=new T.Mesh(sg,new T.MeshStandardMaterial({vertexColors:true,roughness:.31}))
 const damage=fractures(shell),texture=pulpGrain()
 const geo=new T.SphereGeometry(1,240,144)
 const unit=geo.attributes.position.array.slice()
 const flesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xed2639,map:texture,bumpMap:texture,bumpScale:.11,roughness:.34,vertexColors:true}))
 damage.shadePulp(flesh,unit)
 const tint=new Float32Array(unit.length)
 geo.setAttribute('color',new T.BufferAttribute(tint,3))
 const points=new Float32Array(seedBin)
 const seeds=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshPhysicalMaterial({color:0x1c080b,roughness:.27,clearcoat:.33}),points.length/3)
 const objects=[shell,flesh,seeds]
 for(const o of objects){scene.add(o);o.frustumCulled=false;o.receiveShadow=true}
 shell.castShadow=false
 const ray=new T.Raycaster()
 function hitTest(q){
  ray.set(new T.Vector3(q.x,q.y,3),new T.Vector3(0,0,-1))
  return ray.intersectObjects(shell.visible?[shell,flesh]:[flesh],false).length>0
 }
 function height(q){
  let h=-Infinity
  for(const o of [shell,flesh])if(o.visible){
   const a=o.geometry.attributes.position.array
   for(let i=0;i<a.length;i+=21){
    const x=a[i]-q.x,y=a[i+1]-q.y,d=x*x+y*y
    if(d<.012)h=max(h,a[i+2]-10*d)
   }
  }
  return Number.isFinite(h)?h:undefined
 }
 const exposed=new Float32Array(1),tmp=new T.Object3D()
 const wave=new Float32Array(unit.length/3)
 const jiggle=(x,y,z)=>.077*sin(7*y+1.8*sin(4*x+z))+.051*cos(8*x-4*y+z)+.019*sin(17*x+13*y)*cos(14*y+4*z)
 for(let i=0;i<wave.length;i++)wave[i]=jiggle(unit[3*i],unit[3*i+1],unit[3*i+2])
 let progress=0,mixed=0
 function contact(q){
  ray.set(new T.Vector3(q.x,q.y,3),new T.Vector3(0,0,-1))
  const hit=ray.intersectObject(shell,false)[0]
  if(hit)return hit.uv.multiplyScalar(2).subScalar(1)
  const scale=.96/max(.96,q.length())
  return new T.Vector2(q.x*scale,q.y*scale)
 }
 function fracture(q,count,pads){
  const contacts=pads?.length?pads.map(p=>p.origin||contact(p.q.clone().add(p.drag))):[contact(q)]
  damage.cut(contacts,count,pads?.map(p=>!p.hand ? 0 : p.input?.full ? 3 : p.strong ? 2 : 1))
 }
 function reset(){progress=mixed=0;damage.reset();update([],1,0)}
 function update(pads,dt,count){
  progress+=(count-progress)*(1-exp(-dt*9))
  mixed+=(clamp((count-kneadStart+1)/(limit-kneadStart+1))-mixed)*(1-exp(-dt*5))
  damage.update(dt,mixed)
  const stretch=clamp((progress-6)/5),soft=clamp((progress-9)/6)
  const follow=1-exp(-dt*(pads.length?18:7))
  exposed[0]=damage.open?1:0
  const dragPads=pads.filter(p=>p.drag.lengthSq()>.0001)
  let pull=0
  for(const p of dragPads)pull=max(pull,p.drag.length()*p.force)
  function place(out,k,x,y,z,front,stiff){
   let dx=0,dy=0,dent=0,lift=0
   if(front>0)for(const p of pads){
    const u=x-p.q.x,v=y-p.q.y,d=u*u+v*v
    const w=p.force*exp(-d*(6-3*stretch))
    dx+=p.drag.x*w;dy+=p.drag.y*w;lift+=w
    dent=max(dent,p.force*exp(-d*24)*(p.hand ? .76 : 1))
   }
   const factor=front*(.73+.82*stretch)/(1+max(0,lift-1)*.82)
   x+=dx*factor;y+=dy*factor
   z+=front*(min(.145,lift*.065)-dent*(.42-.1*soft)*stiff)
   out[k]+=(x-out[k])*follow;out[k+1]+=(y-out[k+1])*follow;out[k+2]+=(z-out[k+2])*follow
  }
  shell.visible=mixed<.985
  if(shell.visible){
   const a=sg.attributes.position.array
   for(let i=0,k=0;i<outer;i++,k+=3){
    const U=base[k],V=base[k+1],W=base[k+2]
    const radius=1+jiggle(U,V,W)*(.07+.45*stretch+.68*soft)
    const X=U*radius*(1+.09*stretch+.105*soft)+soft*.067*sin(5*V+3*W)
    const Y=V*radius*(1-.22*soft-.12*pull*stretch),Z=W*radius-.16*soft
    place(a,k,X,Y,Z,clamp(W*4),1)
   }
   sg.attributes.position.needsUpdate=true;sg.computeBoundingSphere()
  }
  const arr=geo.attributes.position.array
  for(let i=0,k=0;i<wave.length;i++,k+=3){
   const x=unit[k],y=unit[k+1],z=unit[k+2]
   const q=.961+.001*stretch+wave[i]*(.07+.45*stretch+.68*soft)+.004*stretch*sin(71*y+7*sin(5*x+z)+4*x)*cos(19*x+7*z)+.003*stretch*sin(92*x+31*z)*cos(87*y-12*x)
   const twist=soft*.067*sin(5*y+3*z)
   place(arr,k,x*q*(1+.09*stretch+.105*soft)+twist,y*q*(1-.22*soft-.12*pull*stretch),z*q-.16*soft,clamp(z*4),1)
   const glow=.86+.19*stretch+wave[i]*1.3+.08*sin(24*x+6*sin(9*y))*cos(19*y)
   tint[k]=glow;tint[k+1]=glow*(.84+.58*stretch);tint[k+2]=glow
  }
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
  // Project each seed onto its original mesh triangle as the pulp stretches.
  seeds.visible=progress>6
  for(let k=0;k<points.length;k+=3){
   const x=points[k],y=points[k+1],z=sqrt(1-x*x-y*y)
   const u=Math.round(Math.atan2(z,-x)*240/(2*Math.PI)),v=Math.round(Math.acos(y)*144/Math.PI)
   const index=v*241+u
   tmp.position.fromBufferAttribute(geo.attributes.position,index)
   tmp.quaternion.setFromUnitVectors(axis,normal.fromBufferAttribute(geo.attributes.normal,index).normalize())
   tmp.rotateZ(points[k+2]);tmp.scale.set(.036,.055,.028).multiplyScalar(clamp((progress-6)/2))
   tmp.updateMatrix();seeds.setMatrixAt(k/3,tmp.matrix)
  }
  seeds.instanceMatrix.needsUpdate=true
 }
 const axis=new T.Vector3(0,0,1),normal=new T.Vector3()
 reset()
 return {height,hitTest,contact,distance:damage.distance,reset,fracture,update,exposed,get mixed(){return mixed},
  dispose(){for(const o of objects){scene.remove(o);o.geometry.dispose();o.material.dispose()}texture.dispose();damage.dispose();seeds.dispose()}}
}
