import * as T from 'three'

// Match the retained Blender grid columns in export.py. The peel between
// adjacent segments carries zero weight, hiding the UV panel boundaries.
export async function addPulp(mesh,columns,positions){
 const texture=await new T.TextureLoader().loadAsync('gold.png')
 texture.anisotropy=4
 const offsets=[0,2,4,6,8,10,12,13,14,16,17,18,19,21,23,25,27,29,31,33,35,37,39,41,42,43,44,46,47,48,50,52,54,56,58,59]
 const field=new T.BufferAttribute(new Float32Array(positions.length),3)
 for(let i=0;i<field.count;i++){
  const j=i%columns,sector=Math.round(j/36)
  const local=offsets[j%36]+60*(Math.floor(j/36)-sector)
  const row=Math.floor(i/columns)
  const across=(sector%9+.5+T.MathUtils.clamp(local/26,-.49,.49))/9
  const angle=(row*2/196)*1.462
  const a=sector%9
  const start=[.15,.24,.115,.17,.27,.13,.32,.18,.14][a]
  const end=[.99,1.32,1.18,.87,1.23,1.09,.86,1.26,.91][a]
  const fade=T.MathUtils.smoothstep(angle,start,start+.18)*(1-T.MathUtils.smoothstep(angle,end-.23,end))
  field.setXYZ(i,across,Math.min(.999,row/98),fade*T.MathUtils.clamp((13-Math.abs(local))*.5,0,1))
 }
 mesh.geometry.setAttribute('sac',field)
 const progress={value:new Float32Array(9)}
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.exposureBySector=progress
  shader.uniforms.sacMap={value:texture}
  shader.vertexShader='attribute vec3 sac; varying vec3 vSac; uniform float exposureBySector[9];\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vSac=vec3(sac.xy,sac.z*exposureBySector[int(sac.x*9.)]);`)
  shader.fragmentShader='varying vec3 vSac; uniform sampler2D sacMap;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec4 juice=texture2D(sacMap,vSac.xy);
    diffuseColor.rgb=mix(diffuseColor.rgb,juice.rgb,vSac.z);`)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.29-.084*juice.a,vSac.z);`)
   .replace('#include <normal_fragment_maps>',`
    vec2 slope=.021*vec2(dFdx(juice.a),dFdy(juice.a));
    normal=perturbNormalArb(-vViewPosition,normal,mix(dHdxy_fwd(),slope,vSac.z),faceDirection);`)
   .replace('#include <opaque_fragment>',`
    vec3 reflected=reflect(-normalize(vViewPosition),normal);
    float wetLight=pow(max(0.,dot(reflected,normalize(vec3(.55,.5,1.)))),38.)
                  +.85*pow(max(0.,dot(reflected,normalize(vec3(-.72,-.34,1.)))),55.);
    outgoingLight+=vSac.z*(vec3(1.,.93,.74)*wetLight*.78+juice.rgb*.17);
    #include <opaque_fragment>`)
 }
 return (open,blend)=>{for(let i=0;i<9;i++)progress.value[i]=open[i]*(1-blend)}
}
