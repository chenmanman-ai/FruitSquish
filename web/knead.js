// Follow each palm independently so opposite strokes never cancel.
export function kneading(url){
 const previous=new Map()
 let ctx,gain,source,buffer,loading,level=0
 function unlock(){
  if(!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(!loading)loading=fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
   .then(b=>buffer=b).catch(e=>{loading=null;console.warn('揉搓音效加载失败',e)})
 }
 function silence(){
  previous.clear();level=0
  if(!source)return
  const now=ctx.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setTargetAtTime(0,now,.014)
  source.stop(now+.085);source=null
 }
 function update(pads,dt){
  if(!buffer||ctx.state!=='running')return
  const seen=new Set()
  let target=0
  for(const pad of pads){
   const key=pad.input??pad.side??'pointer'
   if(pad.force<.24||seen.has(key))continue
   seen.add(key)
   const q=pad.motion??pad.drag
   const prev=previous.get(key)
   const stamp=pad.stamp??performance.now()
   if(!prev){previous.set(key,{x:q.x,y:q.y,stamp});continue}
   const elapsed=(stamp-prev.stamp)/1000
   if(elapsed<=0)continue
   const distance=Math.hypot(q.x-prev.x,q.y-prev.y)
   const floor=pad.hand ? .015 : .002
   const speed=Math.max(0,distance-floor)/Math.max(elapsed,.012)
   if(elapsed<.21)target=Math.max(target,Math.min(1,speed/2.5)*pad.force)
   prev.x=q.x;prev.y=q.y;prev.stamp=stamp
  }
  for(const key of previous.keys())if(!seen.has(key))previous.delete(key)
  level=Math.max(target,level*Math.exp(-dt*(seen.size?14:32)))
  if(level<.015){
   if(source)silence()
   return
  }
  const now=ctx.currentTime
  if(!source){
   source=ctx.createBufferSource();source.buffer=buffer;source.loop=true
   source.connect(gain);source.start(now,Math.random()*buffer.duration)
  }
  source.playbackRate.setTargetAtTime(.72+.58*level,now,.055)
  gain.gain.cancelScheduledValues(now)
  gain.gain.setTargetAtTime(.43*Math.sqrt(level),now,.026)
  // Fade even if rendering stalls or the tab is suspended.
  gain.gain.setTargetAtTime(0,now+.13,.04)
 }
 return {unlock,silence,update}
}
