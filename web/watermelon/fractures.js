import * as T from 'three'
const N=768,half=N/2
const {min,max,sin,cos,hypot}=Math
// Keep the reference pattern anchored to the original contact in rind UV space.
function trace(site,stroke){
 const stage=site.level
 const size=[0,.37,.65,.94][stage],width=[0,.405,.69,1][stage]
 const growth=(site.hits-1)*.024
 const angle=-.85*site.x
 const c=cos(angle),s=sin(angle)
 function branch(path){
  let last
  for(const [x,y,r] of path){
   const u=(x-551)*size/590,v=(680-y)*size/590
   const p={x:site.x+u*c-v*s,y:site.y+u*s+v*c}
   // Expose red pulp along narrow branches, then taper quickly at the tips.
   const w=r<=0 ? -.043 : r*width/590+.012*min(1,r/8)+growth*min(1,r/16)
   if(last)stroke(last.p,p,last.w,w)
   last={p,w}
  }
 }
 branch([[336,321,-4],[411,319,9],[487,328,13],[548,349,15],[616,399,20],[678,394,12],[764,389,9],[847,379,-4]])
 branch([[617,396,17],[585,442,32],[568,497,42],[576,563,46],[589,623,55],[559,684,74]])
 branch([[288,409,-5],[303,492,4],[326,551,9],[366,607,11],[420,669,14],[454,706,28],[493,709,63],[551,680,78],[622,674,44],[696,675,26],[743,698,16],[752,764,15],[783,841,22],[852,918,13],[848,956,11],[819,1042,9],[807,1116,7],[772,1221,6],[709,1322,1],[636,1400,-5]])
 branch([[554,678,73],[471,719,62],[419,760,45],[366,812,29],[295,850,33],[225,891,29],[191,939,23],[150,1051,18],[107,1110,5],[65,1129,-5]])
 if(stage>1){
 branch([[296,850,12],[313,942,10],[347,1017,12],[364,1086,10],[408,1191,8],[456,1294,4],[533,1389,-5]])
 branch([[507,334,5],[561,288,4],[601,275,-3]])
 branch([[153,1046,3],[237,1180,1],[370,1334,-6]])
 }
}
// Signed distance to the union of tapered, angular cuts in undeformed rind coordinates.
// Store the previous and new field so a new stroke can travel away from the contact.
export function fractures(shell){
 const pixels=new Uint8Array(N*N*4)
 const field=new T.DataTexture(pixels,N,N)
 field.magFilter=field.minFilter=T.LinearFilter
 const uniforms={cuts:{value:field},advance:{value:1},erosion:{value:0}}
 shell.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec2 peel;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npeel=uv;')
  shader.fragmentShader='varying vec2 peel; uniform sampler2D cuts; uniform float advance,erosion;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec4 m=texture2D(cuts,peel);
   float t=smoothstep(m.b*.72,m.b*.72+.28,advance);
   float d=mix(m.r,m.g,t)-erosion;
   // Keep the narrow rind visible where the projected shell meets the table.
   float radius=length(peel*2.-1.);
   float lip=smoothstep(.938,.966,radius)*(1.-smoothstep(.0,.28,erosion));
   d=mix(d,max(d,.32),lip);
   vec2 du=vec2(3./768.,0.);
   vec2 slope=vec2(texture2D(cuts,peel+du).g-texture2D(cuts,peel-du).g,
                   texture2D(cuts,peel+du.yx).g-texture2D(cuts,peel-du.yx).g);
   float facing=dot(slope,vec2(.68,-.73))/max(.035,length(slope));
   float wall=.093+.019*facing;
   if(d<.197) discard;
   float u=clamp((d-.197)/wall,0.,1.);
   vec3 pith=mix(vec3(.36,.14,.088),vec3(.96,.90,.67),smoothstep(0.,.48,u));
   pith=mix(pith,vec3(.48,.67,.25),smoothstep(.55,.99,u));
   pith*=(.76+.24*facing);
   diffuseColor.rgb=mix(pith,diffuseColor.rgb,smoothstep(.83,1.,u));
   diffuseColor.rgb*=.72+.28*smoothstep(.0,.045,abs(d-.197-wall));
  `)
 }
 function shadePulp(flesh,unit){
  flesh.geometry.setAttribute('restPoint',new T.BufferAttribute(unit,3))
  flesh.material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.vertexShader='attribute vec3 restPoint; varying vec2 peel;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npeel=.5+.48*restPoint.xy;')
   shader.fragmentShader='varying vec2 peel; uniform sampler2D cuts; uniform float advance,erosion;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec4 m=texture2D(cuts,peel);
    float t=smoothstep(m.b*.72,m.b*.72+.28,advance);
    float d=mix(m.r,m.g,t)-erosion;
    float shade=smoothstep(.111,.209,d)*(1.-smoothstep(.09,.43,erosion));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.35,.14,.16),shade);
   `)
  }
 }
 const sites=[],dist=new Float32Array(N*N)
 let state=72
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 for(let i=0;i<dist.length;i++)pixels[i*4+3]=rand()*255
 function reset(){
  sites.length=0;dist.fill(3)
  for(let i=0;i<pixels.length;i+=4){pixels[i]=pixels[i+1]=255;pixels[i+2]=0}
  uniforms.advance.value=1;uniforms.erosion.value=0;field.needsUpdate=true
 }
 function stroke(a,b,w0,w1){
  const dx=b.x-a.x,dy=b.y-a.y,inv=1/(dx*dx+dy*dy)
  const margin=max(w0,w1)+.09
  const x0=max(0,Math.floor((1+min(a.x,b.x)-margin)*half)),x1=min(N,(1+max(a.x,b.x)+margin)*half)
  const y0=max(0,Math.floor((1+min(a.y,b.y)-margin)*half)),y1=min(N,(1+max(a.y,b.y)+margin)*half)
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const u=(i+.5)/half-1-a.x,v=(j+.5)/half-1-a.y,t=max(0,min(1,(u*dx+v*dy)*inv))
   const x=u-t*dx,y=v-t*dy,d=Math.sqrt(x*x+y*y)-w0-(w1-w0)*t
   const k=j*N+i
   if(d<dist[k])dist[k]=d
  }
 }
 function cut(contacts,count,levels=[]){
  const active=new Set()
  for(const [i,q] of contacts.entries()){
   let closest=.17,site
   for(const s of sites){
    const d=hypot(s.x-q.x,s.y-q.y)
    if(d<closest){site=s;closest=d}
   }
   if(!site){
    site={x:q.x,y:q.y,hits:0};sites.push(site)
   }
   site.level=max(site.level||1,levels[i]||1)
   if(active.has(site))continue
   active.add(site)
   site.hits++
   if(closest<.17&&closest>.012)stroke(site,q,.022,.005)
  }
  for(const site of active)trace(site,stroke)
  // During final kneading the remaining rind recedes from existing cracks.
  if(count===12){
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i,x=(i+.5)/half-1,y=(j+.5)/half-1
    for(const s of sites)dist[k]=min(dist[k],hypot(x-s.x,y-s.y))
   }
   for(let i=0;i<N*N;i++){
    if(i%N)dist[i]=min(dist[i],dist[i-1]+1/half)
    if(i>=N)dist[i]=min(dist[i],dist[i-N]+1/half)
   }
   for(let i=N*N-1;i>=0;i--){
    if(i%N!==N-1)dist[i]=min(dist[i],dist[i+1]+1/half)
    if(i<N*N-N)dist[i]=min(dist[i],dist[i+N]+1/half)
   }
  }
  const cx=contacts[0].x,cy=contacts[0].y
  for(let k=0;k<dist.length;k++){
   const i=k*4,d=dist[k]
   pixels[i]=pixels[i+1]
   pixels[i+1]=min(255,max(0,Math.round(62+Math.sign(d)*Math.sqrt(Math.abs(d))*137)))
   if(pixels[i]!==pixels[i+1]){
    const x=(k%N+.5)/half-1,y=(Math.floor(k/N)+.5)/half-1
    let delta=hypot(x-cx,y-cy)
    for(let j=1;j<contacts.length;j++)delta=min(delta,hypot(x-contacts[j].x,y-contacts[j].y))
    pixels[i+2]=min(255,delta*min(1250,255/max(.2,count*.33)))
   }
  }
  uniforms.advance.value=0;field.needsUpdate=true
 }
 reset()
 return {shadePulp,get open(){return sites.some(s=>s.hits>=2||s.level>0)},cut,reset,dispose:()=>field.dispose(),distance:(x,y)=>dist[Math.floor((y+1)*half)*N+Math.floor((x+1)*half)],
  update(dt,mixed){
   uniforms.advance.value=min(1,uniforms.advance.value+dt*2.9)
   uniforms.erosion.value=.79*mixed
  }}
}
