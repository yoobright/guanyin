// Produce independent glTF assets for the overview and small areas of interest.
// The full-resolution GLB stays portable and needs no WebAssembly decoder.
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import jpeg from 'jpeg-js'
import {Triangle,Vector3} from 'three'
import {MeshoptEncoder as encoder,MeshoptSimplifier as simplifier} from 'meshoptimizer'

await Promise.all([encoder.ready,simplifier.ready])
const bytes=fs.readFileSync('独乐寺观音阁.glb')
const header=bytes.readUInt32LE(12)
const source=JSON.parse(bytes.toString('utf8',20,20+header))
function data(i){
 const view=source.bufferViews[i],start=28+header+view.byteOffset
 return bytes.subarray(start,start+view.byteLength)
}
function attr(index,Type){
 const b=data(source.accessors[index].bufferView)
 return new Type(b.buffer,b.byteOffset,b.length/Type.BYTES_PER_ELEMENT)
}
// Absolute error in metres. Keep all faceted profiles and the building envelope.
const levels={
 guanyin:['boards',.52,.004],pumen:['boards',1,0],juzu:['boards',1,0],
 hip:['ornaments',1,0],ceramics:['ornaments',.23,.042],statue:['statue',.37,.028],
 facade:['wood',1,0],column:['wood',.34,.004],joint:['wood',.62,.007]
}
function thumbnail(image,size){
 const {width:w,height:h,data:src}=jpeg.decode(image,{useTArray:true})
 const f=Math.ceil(Math.max(w,h)/size)
 if(f===1)return image
 const width=Math.ceil(w/f),height=Math.ceil(h/f),data=Buffer.alloc(width*height*4,255)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const sums=[0,0,0]
  let n=0
  for(let v=y*f;v<Math.min(h,(y+1)*f);v++)for(let u=x*f;u<Math.min(w,(x+1)*f);u++){
   for(let k=0;k<3;k++)sums[k]+=src[4*(v*w+u)+k]
   n++
  }
  for(let k=0;k<3;k++)data[4*(y*width+x)+k]=Math.round(sums[k]/n)
 }
 return jpeg.encode({width,height,data},79).data
}
const ext='EXT_meshopt_compression',step=1/1280
const texel=mat=>mat.name==='statue'?1/32768:['timber','wall','stone','tile'].includes(mat.name)?1/2048:1/8192
// Edge collapses can leave three collinear samples on a photo. Offset a
// corner by a single fixed-point step, less than 1/20 of a thumbnail texel.
function restoreUVs(ids,uv){
 for(let pass=0;pass<5;pass++){
  let flat=0
  for(let i=0;i<ids.length;i+=3){
   const a=2*ids[i],b=2*ids[i+1],c=2*ids[i+2]
   if((uv[a]-uv[b])*(uv[c+1]-uv[b+1])!==(uv[a+1]-uv[b+1])*(uv[c]-uv[b]))continue
   flat++
   if(uv[b+1]!==uv[c+1])uv[a]++
   else if(uv[b]!==uv[c])uv[a+1]++
   else if(uv[a+1]!==uv[c+1])uv[b]++
   else if(uv[a]!==uv[c])uv[b+1]++
   else {uv[a]++;uv[b+1]++}
  }
  if(!flat)return
 }
 throw Error('Unresolved degenerate texture coordinates')
}
// A collapsed thin feature can leave two triangles with identical
// positions and opposite winding, even across different UV charts.
// No continuous normal can face both ways. Remove these internal pairs.
function removePairs(ids,pos){
 const seen=new Map(),skip=new Set()
 for(let i=0;i<ids.length;i+=3){
  const key=Array.from(ids.subarray(i,i+3),j=>pos.subarray(3*j,3*j+3).join(',')).sort().join('/')
  if(seen.has(key)){skip.add(i);skip.add(seen.get(key))}
  else seen.set(key,i)
 }
 return ids.filter((_,i)=>!skip.has(i-i%3))
}
// Share the normal at a position even across texture islands. First move
// offending corners towards the local hemisphere, then resolve the few
// conflicts at sharp folds by constraining the interpolated face centre.
function orientProxy(ids,position,normal){
 const shared=new Map(),points=[],vectors=[],faces=[]
 for(let i=0;i<position.length;i+=4){
  const p=new Vector3().fromArray(position,i),key=p.toArray().join('/')
  if(!shared.has(key))shared.set(key,new Vector3().fromArray(normal,i).normalize())
  points.push(p)
  vectors.push(shared.get(key))
 }
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i],b=ids[i+1],c=ids[i+2]
  const n=Triangle.getNormal(points[a],points[b],points[c],new Vector3())
  faces.push([n,vectors[a],vectors[b],vectors[c]])
 }
 for(let pass=0;pass<64;pass++){
  let changed=false
  for(const [n,a,b,c] of faces){
   const sum=n.dot(a)+n.dot(b)+n.dot(c)
   if(pass>=16&&sum>.06)continue
   for(const v of [a,b,c]){
    const d=pass<16?.07-v.dot(n):.56*(.08-sum)
    if(d>0){v.addScaledVector(n,d).normalize();changed=true}
   }
  }
  if(!changed)break
 }
 for(let i=0;i<vectors.length;i++)for(let j=0;j<3;j++)
  normal[4*i+j]=Math.round(127*vectors[i].getComponent(j))
}
function build(part){
 const overview=part==='guanyin'
 const gl={asset:source.asset,scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{},{}],images:[],textures:[]}
 const chunks=[],materials=new Map()
 let len=0,raw=0,tris=0,err=0
 function append(b){
  const start=len,pad=(4-b.length%4)%4
  chunks.push(b,Buffer.alloc(pad));len+=b.length+pad
  return {buffer:0,byteOffset:start,byteLength:b.length}
 }
 function material(src){
  if(materials.has(src.name))return materials.get(src.name)
  const o=structuredClone(src),m=o.pbrMetallicRoughness.baseColorTexture
  const mat=o.pbrMetallicRoughness
  if(overview&&levels[src.name]){
   delete mat.metallicRoughnessTexture
   delete o.normalTexture
   mat.metallicFactor=0
  }
  for(const map of [m,mat.metallicRoughnessTexture,o.normalTexture])if(map){
   const image={...source.images[source.textures[map.index].source]}
   let pixels=data(image.bufferView)
   if(overview&&levels[src.name]){
    const size={statue:512,facade:512,joint:512,column:512,guanyin:680,juzu:640,pumen:535,ceramics:384}[src.name]||256
    pixels=thumbnail(pixels,size)
   }
   image.bufferView=gl.bufferViews.push(append(pixels))-1
   map.index=gl.textures.push({source:gl.images.push(image)-1})-1
   map.extensions={KHR_texture_transform:{scale:[texel(src),texel(src)]}}
  }
  const index=gl.materials.push(o)-1
  materials.set(src.name,index)
  return index
 }
 function access(array,stride,type,componentType,extras={}){
  const idx=type==='SCALAR',count=array.byteLength/stride
  const mode=idx?'TRIANGLES':'ATTRIBUTES'
  const input=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
  const encoded=encoder.encodeGltfBuffer(input,count,stride,mode)
  const def={buffer:1,byteOffset:raw,byteLength:array.byteLength,target:idx?34963:34962,
    extensions:{[ext]:{...append(encoded),mode,byteStride:stride,count}}}
  if(!idx)def.byteStride=stride
  raw+=Math.ceil(array.byteLength/4)*4
  const bufferView=gl.bufferViews.push(def)-1
  return gl.accessors.push({bufferView,type,componentType,count,...extras})-1
 }
 for(const m of source.meshes){
  const primitives=[]
  for(const p of m.primitives){
   const mat=source.materials[p.material],lod=levels[mat.name]
   if(!overview&&lod?.[0]!==part)continue
   let ids=Uint32Array.from(attr(p.indices,source.accessors[p.indices].componentType===5125?Uint32Array:Uint16Array))
   const pos=attr(p.attributes.POSITION,Float32Array),normal=attr(p.attributes.NORMAL,Int8Array)
   const uv=p.attributes.TEXCOORD_0==null?null:attr(p.attributes.TEXCOORD_0,Float32Array)
   const colors=attr(p.attributes.COLOR_0,Uint8Array)
   const tangent=p.attributes.TANGENT==null||overview?null:attr(p.attributes.TANGENT,Int8Array)
   if(overview&&lod&&lod[1]<1){
    const target=Math.floor(ids.length*lod[1]/3)*3
    let e
    if(mat.name==='ceramics'){
     const n=Float32Array.from(normal,x=>x/127)
     ;[ids,e]=simplifier.simplifyWithAttributes(ids,pos,3,n,4,[.36,.36,.36],null,target,lod[2],['ErrorAbsolute','Prune'])
     ids=removePairs(ids,pos)
    }else [ids,e]=simplifier.simplify(ids,pos,3,target,lod[2],['ErrorAbsolute'])
    err=Math.max(e,err)
   }
   // Compact only. Retain the exporter's ordering by component, which helps
   // both meshopt delta encoding and deflate's dictionary of repeated shapes.
   const [remap,count]=simplifier.compactMesh(ids)
   const ts=tangent&&new Int8Array(4*count)
   const xyzw=new Int16Array(4*count),ns=new Int8Array(4*count),cs=new Uint8Array(4*count),st=new Int16Array(2*count)
   const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
   for(let i=0;i<remap.length;i++){
    const j=remap[i]
    if(j===0xffffffff)continue
    for(let k=0;k<3;k++){
     const val=Math.round(pos[3*i+k]/step)
     if(Math.abs(val)>32767)throw Error('Out of quantization range')
     min[k]=Math.min(min[k],val);max[k]=Math.max(max[k],val)
     xyzw[4*j+k]=val;ns[4*j+k]=normal[4*i+k]
    }
    for(let k=0;k<4;k++)cs[4*j+k]=colors[4*i+k]
    if(ts)ts.set(tangent.subarray(4*i,4*i+4),4*j)
    if(uv)for(let k=0;k<2;k++){
     const u=uv[2*i+k]/texel(mat)
     if(!Number.isInteger(u)||Math.abs(u)>32767)throw Error('UV precision')
     st[2*j+k]=u
    }
   }
   if(overview&&mat.name==='ceramics'){
    restoreUVs(ids,st)
    orientProxy(ids,xyzw,ns)
   }
   const attributes={POSITION:access(xyzw,8,'VEC3',5122,{min,max}),NORMAL:access(ns,4,'VEC3',5120,{normalized:true}),COLOR_0:access(cs,4,'VEC4',5121,{normalized:true})}
   if(ts)attributes.TANGENT=access(ts,4,'VEC4',5120,{normalized:true})
   if(uv)attributes.TEXCOORD_0=access(st,4,'VEC2',5122)
   const indices=count>=65535?access(ids,4,'SCALAR',5125):access(Uint16Array.from(ids),2,'SCALAR',5123)
   primitives.push({attributes,indices,material:material(mat)})
   tris+=ids.length/3
  }
  if(!primitives.length)continue
  const mesh=gl.meshes.push({name:m.name,primitives})-1
  gl.scenes[0].nodes.push(gl.nodes.push({mesh,name:m.name,scale:[step,step,step]})-1)
 }
 if(!tris)return
 gl.extensionsUsed=gl.extensionsRequired=['KHR_mesh_quantization',ext]
 if(!gl.images.length){delete gl.images;delete gl.textures}
 else gl.extensionsUsed.push('KHR_texture_transform')
 gl.buffers=[{byteLength:len},{byteLength:raw,extensions:{[ext]:{fallback:true}}}]
 const json=Buffer.from(JSON.stringify(gl)),l=Math.ceil(json.length/4)*4
 const file=Buffer.concat([Buffer.from(new Uint32Array([0x46546c67,2,28+l+len,l,0x4E4F534A]).buffer),json,Buffer.alloc(l-json.length,32),Buffer.from(new Uint32Array([len,0x004E4942]).buffer),...chunks])
 const gz=gzipSync(file,{level:9})
 fs.writeFileSync('public/'+part+'.glb.gz',gz)
 console.log(part,tris,'triangles,',gz.length,'bytes, simplifier deviation',err.toFixed(5))
}
for(const part of ['guanyin','wood','statue','boards','ornaments'])build(part)
