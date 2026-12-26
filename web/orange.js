import * as T from './vendor/three/build/three.module.js'
const $=s=>document.querySelector(s),V=(...a)=>new T.Vector3(...a),{sin,cos,PI,exp,hypot,abs,max,min}=Math,clamp=x=>min(1,max(0,x)),tau=PI*2
import {addPulp} from "./pulp.js"
export const limit=15,kneadStart=12
export async function mount(scene){
const data=await fetch("./fruit.bin").then(r=>r.arrayBuffer())
function mesh(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
function mat(color,opts={}){return new T.MeshStandardMaterial({color,...opts})}
function texture(draw){
 let c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'))
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const pores=texture(c=>{c.fillStyle='#fafafa';c.fillRect(0,0,512,512)
 for(let i=0;i<3200;i++){let x=Math.random()*512,y=Math.random()*512,r=1+Math.random()*4,g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#9c9c9c');g.addColorStop(.68,'#eee');g.addColorStop(1,'#ccc0');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}})
const stem=new T.Group();scene.add(stem)
for(let j=0;j<7;j++){
 let a=j*tau/7,o=mesh(new T.SphereGeometry(1,16,10),mat(j===6?0x695022:0x60701c),stem)
 if(j===6)o.scale.set(.036,.036,.064)
 else{o.rotation.z=a;o.position.set(.047*cos(a),.047*sin(a),0);o.scale.set(.073,.027,.02)}
}
const cols=324,rows=123,n=cols*rows
const rest=new Float32Array(data,0,3*n),split=new Float32Array(data,12*n,3*n),dough=new Float32Array(data,24*n,3*n)
const body=new T.BufferGeometry(),idx=[],pos=new T.BufferAttribute(rest.slice(),3),rgb=new T.BufferAttribute(new Float32Array(3*n),3)
const uv=new T.BufferAttribute(new Float32Array(n*2),2)
const skin=new T.Color(0xff8406),pith=new T.Color(0xffe5b1),juice=new T.Color(0xffa62a),paste=new T.Color(0xff9230)
const area=new Uint8Array(n),tint=new Float32Array(n*3),grain=new Float32Array(n)
for(let i=0;i<n;i++){
 const j=i%cols,k=i*3,x=rest[k],y=rest[k+1],u=j%36
 area[i]=Math.round(j/36)%9
 if(i<n-cols){const b=i-j+(j+1)%cols;idx.push(i,i+cols,b+cols,i,b+cols,b)}
 uv.setXY(i,.5+.46*x,.5+.46*y)
 const c=u<=6||u>=30?juice:u<=11||u>=25?pith:skin
 const fade=clamp((rest[k+2]-.29)*6)*clamp((.99-rest[k+2])*12)
 const speck=.87+.13*Math.random()
 skin.clone().lerp(c,fade).multiplyScalar(speck).toArray(tint,k)
 grain[i]=sin(x*14+3*sin(9*y))+cos(16*y-4*x)
}
body.setIndex(idx);body.setAttribute('position',pos);body.setAttribute('color',rgb);body.setAttribute('uv',uv)
pores.repeat.set(3.6,3.6)
const flecks=texture(ctx=>{
 const im=ctx.createImageData(512,512)
 for(let i=0;i<im.data.length;i+=4){
  const shade=245+Math.random()*10
  im.data.set([shade,shade,shade,255],i)
 }
 ctx.putImageData(im,0,0)
})
flecks.repeat.set(1.8,1.8)
const fruit=mesh(body,mat(0xffffff,{map:flecks,vertexColors:true,bumpMap:pores,bumpScale:.119,roughness:.37,side:T.DoubleSide}))
const shadePulp=await addPulp(fruit,cols,split)
fruit.frustumCulled=false;fruit.receiveShadow=true
let damage,mixed,knead,prevDrag
const broken=new Float32Array(9),open=new Float32Array(9),exposed=new Float32Array(9)
function fresh(){
 damage=mixed=knead=0;prevDrag=null;broken.fill(0);open.fill(0);pos.array.set(rest);deform([],1)
}
fresh()
function fracture(q,total){
 damage=total
 // Progress each of the nine seams in passes, closest contact first.
 const near=Array.from(broken.keys()).sort((a,b)=>distance(a)-distance(b))
 function distance(j){
  const a=.078+j*tau/9
  return hypot(q.x-.54*cos(a),q.y-.54*sin(a))
 }
 const stage=damage===1?0:damage<=3?1:damage<=7?2:damage<kneadStart?3:4
 const amount=[.13,.34,.72,.94,1][stage]
 const count=[1,2,2,2,2][stage]
 const candidates=near.filter(j=>broken[j]<amount-.001)
 for(const j of candidates.slice(0,count))broken[j]=amount
 if(damage>=kneadStart)knead=[.16,.34,.52,.68][damage-kneadStart]
 if(damage===limit)broken.fill(1)
}
function deform(pads,dt){
 let hit=null,peak=0
 for(const pad of pads)if(pad.force>peak){hit=pad;peak=pad.force}
 const drag=hit?.drag
 if(damage>=kneadStart&&peak>.38&&prevDrag&&drag){
  knead=min(damage===limit?1:.16*(damage-kneadStart+1)+.14,knead+min(.16,drag.distanceTo(prevDrag))*.26+dt*peak*.041)
 }
 prevDrag=peak>.15?drag.clone():null
 const alpha=1-exp(-dt*(peak?15:4))
 mixed+=(knead-mixed)*(1-exp(-dt*4))
 for(let i=0;i<9;i++){
  open[i]+=(broken[i]-open[i])*(1-exp(-dt*8))
  exposed[i]=clamp((open[i]-.35)/.55)
 }
 const arr=pos.array,col=rgb.array
 for(let i=0,k=0;i<n;i++,k+=3){
  const u=i%36,j=area[i]
  const edge=clamp((u-13)/10)
  const f=u>=14&&u<=22?open[Math.floor(i/36)%9]*(1-edge)+open[(Math.floor(i/36)+1)%9]*edge:open[j],blend=mixed
  let X=(rest[k]*(1-f)+split[k]*f)*(1-blend)+dough[k]*blend
  let Y=(rest[k+1]*(1-f)+split[k+1]*f)*(1-blend)+dough[k+1]*blend
  let Z=(rest[k+2]*(1-f)+split[k+2]*f)*(1-blend)+dough[k+2]*blend
  if(Z>0){
   let dx=0,dy=0,dent=0,lift=0
   for(const p of pads){
    const x=X-p.q.x,y=Y-p.q.y,d=x*x+y*y
    if(d>.88)continue
    const w=p.force*exp(-d*8)
    dx+=p.drag.x*w;dy+=p.drag.y*w
    dent=max(dent,p.force*exp(-d*33)*(p.hand ? .7 : 1));lift+=w
   }
   const fade=clamp(Z*3.8)
   X+=dx*fade*.67;Y+=dy*fade*.67;Z+=fade*(min(.16,lift*.076)-dent*.43)
  }
  arr[k]+=(X-arr[k])*alpha;arr[k+1]+=(Y-arr[k+1])*alpha;arr[k+2]+=(Z-arr[k+2])*alpha
  const v=grain[i]
  if(f<.56){
   const row=Math.floor(i/cols)
   const offset=(u>18?u-36:u)+.38*sin(row*.75+j)+.21*sin(row*2.31)
   const width=Math.abs(offset)
   const lip=clamp((f-.13)/.21)
   const length=clamp((row-13-3*sin(j*3))*.22)*clamp((34+j%4*5+lip*19-row)*.18)
   const line=clamp(.7+1.65*lip-width)*length*clamp(f*9)
   const white=lip*(.78+.18*sin(row*2+j))
   const reveal=clamp((f-.34)/.22)
   col[k]=(1-line*(.7-white*.7))*(1-reveal)+reveal*(1-f+f*tint[k])
   col[k+1]=((skin.g+.015*v)*(1-line)+(.046+.7*white)*line)*(1-reveal)+reveal*((1-f)*(skin.g+.015*v)+f*tint[k+1])
   col[k+2]=(skin.b*(1-line)+.4*white*line)*(1-reveal)+reveal*((1-f)*skin.b+f*tint[k+2])
   continue
  }
  col[k]=((1-f)*skin.r+f*tint[k])*(1-blend)+paste.r*blend
  col[k+1]=((1-f)*(skin.g+.015*v)+f*tint[k+1])*(1-blend)+(paste.g+.065*v)*blend
  col[k+2]=((1-f)*skin.b+f*tint[k+2])*(1-blend)+(paste.b+.012*v)*blend
 }
 pos.needsUpdate=rgb.needsUpdate=true;body.computeVertexNormals()
 stem.position.fromArray(arr);stem.scale.setScalar(max(0,1-3*mixed))
 fruit.material.roughness=.4-.12*mixed
 shadePulp(exposed,mixed)
}
const hitTest=q=>q.lengthSq()<=1
return {hitTest,height:q=>hitTest(q)?Math.sqrt(Math.max(.02,1-q.lengthSq())):undefined,contact:()=>undefined,reset:fresh,update:deform,fracture,get mixed(){return mixed}}
}
