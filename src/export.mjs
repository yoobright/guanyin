import {statueMaps} from './statue.mjs'
import {root} from './model.mjs'
import * as T from 'three'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('scratch',{recursive:true})
const scene={asset:{version:'2.0',generator:'Dule Temple · architectural study'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],buffers:[{}],bufferViews:[],accessors:[]}
const sourceRows=fs.readFileSync('assets/field/sources.tsv','utf8').trim().split('\n').slice(1)
const credits=Object.fromEntries(sourceRows.map(row=>{
 const [id,title,,,author,license,licenseURL,url]=row.split('\t')
 return [id.slice(4),{title,author,license,licenseURL,url}]
}))
const sources={guanyin:[9],juzu:[8,15],pumen:[1],ceramics:[14,8,2,10,15],hip:[8],wadang:[9,8],joint:[9,1,8],crest:[8,14],tile:[4,14],column:[14,8],facade:[8,14,15],gallery:[8,14]}
scene.asset.copyright='Photographic textures © EditQ, ScareCriterion12, Patrick20242023, Xin, Hat600. CC BY-SA 4.0 and CC BY 4.0. See image extras.'
let len=0,bytes=[]
function view(array,target){
 const data=Buffer.isBuffer(array)?array:Buffer.from(array.buffer,array.byteOffset,array.byteLength)
 const v=scene.bufferViews.push({buffer:0,byteOffset:len,byteLength:data.length,target})-1
 let pad=(4-data.length%4)%4;bytes.push(data,Buffer.alloc(pad));len+=data.length+pad;return v
}
function access(a,n,t,normalized=false,range={}){
 return scene.accessors.push({bufferView:view(a,n===1?34963:34962),componentType:t,count:a.length/n,type:n===1?'SCALAR':'VEC'+n,...(normalized?{normalized}:{}),...range})-1
}
const field=Object.keys(sources)
let tex={}
for(let name of ['timber','wall','stone','statue',...field]){
 let baseColorTexture,metallicRoughnessTexture,normalTexture
 if(name==='statue'){
  const maps=statueMaps.map(({name,mimeType,data})=>{
   const source=scene.images.push({name,mimeType,bufferView:view(data),extras:{origin:'guanyin.glb'}})-1
   return {index:scene.textures.push({source})-1}
  })
  ;[baseColorTexture,metallicRoughnessTexture,normalTexture]=maps
 }else{
  const file=fs.readFileSync((field.includes(name)?'assets/field/':'assets/maps/')+name+'.jpg')
  const extras=sources[name]&&{adaptation:'Cropped and mapped to architectural geometry. Projection, local exposure adjustment and merging where applicable.',sources:sources[name].map(n=>credits[n])}
  if(name==='guanyin'||name==='juzu'){
   extras.adaptation='Field texture combined with measured outlines of historical lettering, pigments and relief.'
   extras.study=name==='guanyin'?'https://www.sohu.com/a/776603808_356430':'https://www.toutiao.com/article/7209775390179607040'
  }
  if(name==='ceramics'){
   extras.adaptation='Photographic pigment sampled on a continuous clay shell, with moulded relief and mineral wear.'
   extras.study='https://commons.wikimedia.org/wiki/File:NLC404-01J000317-23024_中國營造學社彙刊_1932年3卷2期.pdf?page=110'
  }
  if(name==='facade')extras.adaptation='Infill paintings, lower roof mouldings, ageing masonry, lintels and paired calligraphy boards rectified from the southern elevation and oblique views.'
  if(name==='gallery')extras.adaptation='Main railing panels, painted balusters and edge beams sampled on the south elevation.'
  if(name==='joint')extras.adaptation='Rectified photographs of upper, lower and interior bracket faces. Fine grain from timber below the inner plaque and flaking paint from the doorway rail above.'
  if(name==='crest')extras.adaptation='Paired ridge finials and frieze taken from the south elevation. Profile checked against the 1932 survey, fig. 53.'
  if(name==='wadang')extras.adaptation='Three moulded impressions, six patched end tiles and twelve rafter end faces from the upper south eave.'
  if(name==='tile')extras.adaptation='Eight rectified segments of roof tiles with reconstructed overlaps.'
  let source=scene.images.push({name,bufferView:view(file),mimeType:'image/jpeg',extras})-1
  baseColorTexture={index:scene.textures.push({source})-1}
  if(name==='ceramics'||name==='crest'){
   const key=name+'-surface'
   const info={sources:extras.sources,adaptation:'R: local relief, G: ceramic roughness, B: nonmetal. Baked separately from diffuse colour.'}
   const ref=scene.images.push({name:key,bufferView:view(fs.readFileSync('assets/field/'+key+'.jpg')),mimeType:'image/jpeg',extras:info})-1
   metallicRoughnessTexture={index:scene.textures.push({source:ref})-1}
  }
 }
 tex[name]=scene.materials.push({name,doubleSided:true,normalTexture,pbrMetallicRoughness:{baseColorTexture,metallicRoughnessTexture,metallicFactor:normalTexture?1:0,roughnessFactor:metallicRoughnessTexture?1:.86}})-1
}
let nv=0,ni=0
root.updateMatrixWorld(true)
const groups={}
root.children.forEach(node=>node.traverseVisible(m=>{
 if(!m.isMesh)return
 let name=m.material.userData.tex,k=node.name+'-'+name
 if(tex[name]==null)throw Error('Unknown material on '+m.name)
 let g=groups[k]??={name,layer:node.name,objects:[],nv:0,ni:0}
 let a=m.geometry.attributes.position.count,b=m.geometry.index?.count??a
 g.nv+=a;nv+=a;g.ni+=b;ni+=b;g.objects.push(m)
}))
let pos=new Float32Array(3*nv),norm=new Float32Array(3*nv),uv=new Float32Array(nv*2),col=new Float32Array(nv*3),ids=new Uint32Array(ni)
let seed=29
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
// Joint elevation calibration from the southern and southeastern photographs.
// All points in a course follow the same linear transform. Keep the freestanding
// sculpture at its own documented height. No camera-dependent mesh deformation.
const course=[[0,0],[5.1,5.1],[7.56,7.445],[9.21,9.385],[11.04,11.24],[14.52,13.81],[16.99,15.795],[21.72,21.37],[24,23.65]]
function align(p,n){
 for(let i=1;i<course.length;i++){
  const [hi,y]=course[i],[lo,a]=course[i-1]
  if(p.y<=hi){
   const m=(y-a)/(hi-lo)
   p.y=a+m*(p.y-lo)
   n.y/=m
   n.normalize()
   break
  }
 }
}
let vp=0,ip=0
const p=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3()
for(let g of Object.values(groups)){
 g.start=vp;g.begin=ip
 for(let o of g.objects){
  let geo=o.geometry,idx=geo.index,att=geo.attributes,P=att.position,N=att.normal,c=att.color,mat=o.material
  if(!N){geo.computeVertexNormals();N=att.normal}
  for(let j=0;j<(idx?.count??P.count);j++)ids[ip++]=vp+(idx?idx.array[j]:j)
  nm.getNormalMatrix(o.matrixWorld)
  const photo=field.includes(g.name)
  const scale=o.scale,offU=rand(),offV=rand(),wood=g.name==='timber',statue=g.name==='statue',intensity=statue||photo?1:(1.34+rand()*.235),tint=photo?0:rand()*.08
  geo.computeBoundingBox()
  const dims=geo.boundingBox.getSize(new T.Vector3()).multiply(scale)
  let longest=dims.x>dims.y&&dims.x>dims.z?0:dims.z>dims.y?2:1
  let key=geo.userData.fixed
  for(let j=0;j<P.count;j++,vp++){
   p.fromBufferAttribute(P,j);n.fromBufferAttribute(N,j)
   let x=p.x*scale.x,y=p.y*scale.y,z=p.z*scale.z
   let u=0,v=0
   if(key){u=att.uv.getX(j);v=att.uv.getY(j)}
   else if(!statue){
    let a=Math.abs(n.x),b=Math.abs(n.y),c=Math.abs(n.z)
    if(wood){
     if(longest===1){u=x+.69*z;v=y}
     if(longest===0){u=y+.69*z;v=x}
     if(longest===2){u=y+.69*x;v=z}
     u=u/1.08+offU;v=v/3.36+offV
    }else{
     u=(a>c&&a>b?z:x)/2.75+offU
     v=(b>a&&b>c?z:y)/2.75+offV
    }
   }
   p.applyMatrix4(o.matrixWorld);n.applyMatrix3(nm).normalize()
   if(!statue)align(p,n)
   if(n.lengthSq()<.01)n.set(0,1,0)
   for(let k=0;k<3;k++){
    pos[vp*3+k]=Math.round(p.getComponent(k)*10000)/10000
    norm[vp*3+k]=n.getComponent(k)
    col[vp*3+k]=[mat.color.r,mat.color.g,mat.color.b][k]
    col[vp*3+k]*=(c?c.array[c.itemSize*j+k]:1)*intensity*(statue?1:k===0?1:k===1?1-tint*.56:1-tint)
   }
   const precision=statue?32768:photo&&g.name!=='tile'?8192:2048
   uv[vp*2]=Math.round(u*precision)/precision;uv[vp*2+1]=Math.round(v*precision)/precision
  }
 }
}
if(vp!==nv||ip!==ni||!pos.every(Number.isFinite)||!norm.every(Number.isFinite)||!uv.every(Number.isFinite)||!col.every(Number.isFinite))throw Error('invalid data')
console.log(nv,'vertices',ni/3,'triangles')
let ao=Buffer.alloc(nv,255)
if(!process.env.NOAO){
 let file=fs.openSync('scratch/scene.bin','w')
 for(let a of [new Uint32Array([nv,ni]),pos,norm,ids])fs.writeSync(file,a)
 fs.closeSync(file)
 console.time('ao')
 execFileSync('./scratch/occlusion',[process.env.SAMPLES||'32'],{env:{...process.env,OMP_NUM_THREADS:'4'}})
 console.timeEnd('ao')
 ao=fs.readFileSync('scratch/ao.bin');if(ao.length!==nv)throw Error()
}
for(let layer of root.children){
 let primitives=[]
 for(let g of Object.values(groups).filter(g=>g.layer===layer.name)){
  let a=g.start,b=a+g.nv
  const xyz=pos.subarray(a*3,b*3),bounds=new T.Box3().setFromArray(xyz)
  let normal=new Int8Array(4*g.nv),colors=new Uint8Array(g.nv*4)
  for(let j=a;j<b;j++){
   let base=(j-a)*4
   let factor=ao[j]/255
   if(g.name==='ceramics')factor=.32+factor*.68
   else if(g.name==='joint'||g.name==='column')factor=.28+factor*.72
   else if(g.name==='facade')factor=.48+factor*.52
   else if(field.includes(g.name))factor=.67+factor*.33
   if(g.name==='statue')factor=.79+factor*.21
   for(let k=0;k<3;k++){
    normal[base+k]=Math.round(norm[j*3+k]*127)
    colors[base+k]=Math.min(255,Math.round(col[j*3+k]*factor*255))
   }
   colors[base+3]=ao[j]
  }
  let normalAccessor=access(normal,4,5120,true)
  scene.accessors[normalAccessor].type='VEC3'
  scene.bufferViews[scene.accessors[normalAccessor].bufferView].byteStride=4
  const attr={POSITION:access(xyz,3,5126,false,{min:bounds.min.toArray(),max:bounds.max.toArray()}),NORMAL:normalAccessor,COLOR_0:access(colors,4,5121,true)}
  attr.TEXCOORD_0=access(uv.subarray(a*2,b*2),2,5126)
  if(g.name==='statue'){
   // The source has only a uniform scale and translation, so its tangent
   // basis is already in the coordinate system of the pavilion.
   const tangent=g.objects[0].geometry.attributes.tangent
   if(tangent.count!==g.nv||!tangent.array.every(Number.isFinite))throw Error('Invalid sculpture tangent')
   attr.TANGENT=access(Int8Array.from(tangent.array,v=>Math.round(127*v)),4,5120,true)
  }
  const indices=ids.subarray(g.begin,g.begin+g.ni).map(i=>i-a)
  if(indices.some(i=>i>=g.nv))throw Error('index')
  const wide=g.nv>=65535
  primitives.push({attributes:attr,material:tex[g.name],indices:access(wide?indices:Uint16Array.from(indices),1,wide?5125:5123)})
 }
 if(primitives.length){
  let name=layer.name,mesh=scene.meshes.push({name,primitives})-1
  scene.scenes[0].nodes.push(scene.nodes.push({name,mesh})-1)
 }
}
scene.extensionsUsed=scene.extensionsRequired=['KHR_mesh_quantization']
scene.buffers[0].byteLength=len
const j=Buffer.from(JSON.stringify(scene)),jl=Math.ceil(j.length/4)*4
let glb=Buffer.concat([Buffer.from(new Uint32Array([0x46546c67,2,28+jl+len,jl,0x4E4F534A]).buffer),j,Buffer.alloc(jl-j.length,32),Buffer.from(new Uint32Array([len,0x004E4942]).buffer),...bytes])
fs.writeFileSync('独乐寺观音阁.glb',glb)
console.log('GLB:',glb.length)
await import('./web-model.mjs')
