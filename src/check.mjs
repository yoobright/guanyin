import fs from 'node:fs'
import {placement,statue,statueMaps} from './statue.mjs'
import {Box3,Ray,Triangle,Vector3} from 'three'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import validator from 'gltf-validator'
import {MeshoptDecoder} from 'meshoptimizer'
import {jointRects,atlasSize} from './joint-uv.mjs'
import {panels,width,height} from './facade-atlas.mjs'

const wallFields=Object.values(panels)
const galleryFields=[
 ...Array.from({length:4},(_,i)=>[i*256,0,256,64]),
 ...Array.from({length:4},(_,i)=>[i*64,64,64,128]),
 [256,64,64,80],[320,64,64,80],[256,144,128,48],[0,192,384,64],
 ...Array.from({length:4},(_,i)=>[384,64+i*48,640,48])
]
const ext='EXT_meshopt_compression'
const details={wood:['column','joint','facade'],statue:['statue'],boards:['guanyin','juzu','pumen'],ornaments:['ceramics','hip']}
const layers={
 crest:['roof'],tile:['roof','skirt'],guanyin:['upper'],juzu:['hall'],pumen:['hall'],ceramics:['roof','skirt'],hip:['roof','skirt'],wadang:['roof','skirt'],
 facade:['hall','skirt','mezzanine','upper'],gallery:['mezzanine','gallery'],column:['hall','mezzanine','upper'],joint:['hall','mezzanine','upper']
}
const credits=fs.readFileSync('assets/field/sources.tsv','utf8').trim().split(/\r?\n/).slice(1).map(row=>{
 const [,title,,,author,license,licenseURL,url]=row.split('\t')
 return {title,author,license,licenseURL,url}
})

const joinery=jointRects
function rectAt(list,x,y){
 const index=list.findIndex(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h)
 assert(index>=0,'UV outside the material atlas')
 return index
}
function checkAtlas(name,indices,uv,scale,overview=false){
 const cells=new Uint8Array(uv.length/2)
 for(let i=0;i<cells.length;i++){
  const u=uv[2*i]*scale,v=uv[2*i+1]*scale
  if(name==='facade')cells[i]=rectAt(wallFields,u*width,v*height)
  if(name==='gallery')cells[i]=rectAt(galleryFields,u*1024,v*256)
  if(name==='joint')cells[i]=rectAt(joinery,u*atlasSize,v*atlasSize)
  if(name==='hip')cells[i]=v<.375?0:v<.5?1:v<.625?2:3
  if(name==='wadang')cells[i]=v<.75?Math.floor(3*u)+3*Math.floor(4*v):9+Math.floor(u*6)+6*Math.floor((v-.75)*8)
  if(name==='ceramics'){
   const piece=Math.floor(u*4)+4*Math.floor(v*4)
   assert(u>0&&v>0&&u<1&&v<1,'Ceramic UV outside atlas')
   cells[i]=piece
  }
 }
 const cell=i=>cells[i/2]
 for(let i=0;i<indices.length;i+=3){
  const a=2*indices[i],b=2*indices[i+1],c=2*indices[i+2]
  if(cell(a)!==cell(b)||cell(a)!==cell(c))throw Error(name+' triangle crosses photo boundary at '+i/3)
  const area=(uv[a]-uv[b])*(uv[c+1]-uv[b+1])-(uv[a+1]-uv[b+1])*(uv[c]-uv[b])
  if(!area)throw Error(name+' degenerate texture coordinates at '+i/3)
  // The area above measures (a-b) × (c-b), so a CCW island is negative.
  if(name==='ceramics'&&!overview&&area>0)throw Error('Folded ceramic UV at '+i/3)
 }
}

// Smooth shading can invert around a very tight return even when all
// indices and UVs are valid. Check face orientation after each export.
function checkNormals(key,ids,xyz,stride,normals){
 if(key.endsWith('/ceramics')){
  const shared=new Map()
  for(let i=0,j=0;i<xyz.length;i+=stride,j+=4){
   const position=xyz.subarray(i,i+3).join(',')
   const normal=normals.subarray(j,j+3).join(',')
   if(shared.has(position))assert.equal(shared.get(position),normal,key+' normal split across a UV seam')
   shared.set(position,normal)
  }
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3(),face=new Vector3()
 for(let i=0;i<ids.length;i+=3){
  a.fromArray(xyz,stride*ids[i])
  b.fromArray(xyz,stride*ids[i+1])
  c.fromArray(xyz,stride*ids[i+2])
  Triangle.getNormal(a,b,c,face)
  n.set(0,0,0)
  for(let j=i;j<i+3;j++)n.add(a.fromArray(normals,4*ids[j]).normalize())
  if(!(n.dot(face)>0))throw Error(key+' inward or collapsed face '+i/3)
 }
}

async function read(file){
 const bytes=fs.readFileSync(file),b=file.endsWith('.gz')?gunzipSync(bytes):bytes
 const {issues}=await validator.validateBytes(b)
 console.log(file,issues.numErrors,'errors,',issues.numWarnings,'warnings')
 assert.equal(issues.numErrors,0,JSON.stringify(issues.messages.filter(m=>m.severity===0).slice(0,5)))
 const end=20+b.readUInt32LE(12),gl=JSON.parse(b.toString('utf8',20,end))
 function data(v){
  const start=end+8+(v.byteOffset??0)
  assert.equal(v.buffer,0)
  assert(start>=end+8&&start+v.byteLength<=b.length,file+' invalid binary view')
  return b.subarray(start,start+v.byteLength)
 }
 const images=new Map(),primitives=new Map()
 for(const mesh of gl.meshes)for(const p of mesh.primitives){
  const material=gl.materials[p.material],name=material.name,key=mesh.name+'/'+name
  assert(!primitives.has(key),file+' duplicate '+key)
  assert.equal(p.mode??4,4)
  primitives.set(key,p)
  const tex=material.pbrMetallicRoughness.baseColorTexture
  if(!tex){assert(!layers[name],key+' missing field texture');continue}
  assert(p.attributes.TEXCOORD_0!=null&&!(tex.texCoord??0),key+' missing UVs')
  const fired=name==='ceramics'||name==='crest'
  if(!file.endsWith('.gz')&&(fired||['wadang','joint','hip','facade','gallery'].includes(name))){
   const array=(id,Type)=>{
    const bytes=data(gl.bufferViews[gl.accessors[id].bufferView])
    return new Type(bytes.buffer,bytes.byteOffset,bytes.length/Type.BYTES_PER_ELEMENT)
   }
   const indices=array(p.indices,gl.accessors[p.indices].componentType===5125?Uint32Array:Uint16Array)
   if(name!=='crest')checkAtlas(name,indices,array(p.attributes.TEXCOORD_0,Float32Array),1)
   if(fired)checkNormals(key,indices,array(p.attributes.POSITION,Float32Array),3,array(p.attributes.NORMAL,Int8Array))
  }
  const image=gl.images[gl.textures[tex.index].source]
  assert.equal(image.name,name)
  if(name==='statue'){
   const {pbrMetallicRoughness:mr,normalTexture}=material
   const preview=file==='public/guanyin.glb.gz'
   if(preview){
    assert(!normalTexture&&!mr.metallicRoughnessTexture&&!mr.metallicFactor)
    assert.equal(p.attributes.TANGENT,undefined)
   }else{
    assert(normalTexture&&mr.metallicRoughnessTexture&&mr.metallicFactor===1)
    assert.equal(gl.accessors[p.attributes.TANGENT].type,'VEC4')
    for(const [i,map] of [tex,mr.metallicRoughnessTexture,normalTexture].entries()){
     const img=gl.images[gl.textures[map.index].source],ref=statueMaps[i]
     assert.deepEqual(map.extensions,tex.extensions)
     assert.equal(img.name,ref.name)
     assert.equal(img.mimeType,ref.mimeType)
     assert(data(gl.bufferViews[img.bufferView]).equals(ref.data),'Changed '+ref.name)
    }
   }
  }
  if(fired){
   const map=material.pbrMetallicRoughness.metallicRoughnessTexture
   if(file==='public/guanyin.glb.gz'&&name==='ceramics')assert(!map,'Overview should omit fine relief')
   else{
    assert(map,key+' missing ceramic relief')
    assert.deepEqual(map.extensions,tex.extensions)
    const surface=gl.images[gl.textures[map.index].source]
    assert.equal(surface.name,name+'-surface')
    assert.deepEqual(surface.extras.sources,image.extras.sources)
    assert(data(gl.bufferViews[surface.bufferView]).equals(fs.readFileSync('assets/field/'+surface.name+'.jpg')))
   }
  }
  const pixels=data(gl.bufferViews[image.bufferView])
  if(layers[name]){
   assert.equal(image.mimeType,'image/jpeg')
   assert(image.extras?.sources?.length,name+' missing attribution')
   for(const entry of image.extras.sources){
    const match=credits.find(c=>c.url===entry.url)
    assert(match?.author&&match.license&&match.licenseURL,name+' unknown credit')
    assert.deepEqual(entry,match,name+' source attribution differs from sources.tsv')
   }
  }
  images.set(name,{pixels,sources:image.extras?.sources})
 }
 return {gl,primitives,images,data}
}

const source=await read('独乐寺观音阁.glb')
// Check heights in the exported coordinate system, after course calibration.
// Include the four rake riders in the ceramic budget.
const count=key=>source.gl.accessors[source.primitives.get(key).indices].count/3
assert.equal(count('statue/statue'),25339,'Unexpected sculpture topology')
checkSanctum(source)
const beasts=count('roof/ceramics')+count('skirt/ceramics')
assert(beasts<52140,'Ceramic figures exceed budget')
const crest=source.gl.accessors[source.primitives.get('roof/crest').attributes.POSITION]
assert(Math.abs(crest.max[1]-22.95)<.12,'Finial height outside elevation tolerance')
assert(Math.abs(crest.max[0]+crest.min[0])<.01,'Unbalanced ridge ends')
console.log(beasts,'ceramic triangles, finials at',crest.max[1].toFixed(3),'m')
for(const [name,storeys] of Object.entries(layers)){
 for(const layer of storeys)assert(source.primitives.has(layer+'/'+name),'Missing '+name+' on '+layer)
 assert(source.images.get(name).pixels.equals(fs.readFileSync('assets/field/'+name+'.jpg')),name+' field image mismatch')
}
console.log(Object.keys(layers).length,'field JPEGs, layer bindings, UVs and source licences verified')

// gltf-validator does not decompress this extension. Each generated accessor
// has a dedicated compressed view. Decode every stream, including padding.
await MeshoptDecoder.ready
for(const part of ['guanyin',...Object.keys(details)]){
 const {gl,primitives,images,data}=await read('public/'+part+'.glb.gz')
 const overview=part==='guanyin'
 assert(gl.extensionsRequired.includes(ext))
 const expected=[...source.primitives.keys()].filter(key=>overview||details[part].includes(key.split('/')[1]))
 assert.deepEqual([...primitives.keys()].sort(),expected.sort(),part+' material bindings')
 const decoded=gl.accessors.map(a=>{
  const view=gl.bufferViews[a.bufferView],e=view.extensions[ext]
  assert.equal(e.count,a.count)
  assert.equal(e.byteStride*e.count,view.byteLength)
  assert.equal(e.mode,a.type==='SCALAR'?'TRIANGLES':'ATTRIBUTES')
  assert.equal(a.byteOffset??0,0)
  const raw=new Uint8Array(view.byteLength)
  MeshoptDecoder.decodeGltfBuffer(raw,e.count,e.byteStride,data(e),e.mode,e.filter??'NONE')
  return {raw,stride:e.byteStride}
 })
 let tris=0
 for(const [key,p] of primitives){
  const name=key.split('/')[1],original=source.primitives.get(key)
  const image=images.get(name),ref=source.images.get(name)
  if(ref){
   assert(image,key+' missing texture')
   assert.deepEqual(image.sources,ref.sources,key+' missing credit')
   if(!overview||!Object.values(details).flat().includes(name))
    assert(image.pixels.equals(ref.pixels),key+' image differs from original')
  }
  const pos=gl.accessors[p.attributes.POSITION],idx=gl.accessors[p.indices]
  const expectedAttrs=Object.keys(original.attributes).filter(k=>!overview||name!=='statue'||k!=='TANGENT')
  assert.deepEqual(Object.keys(p.attributes).sort(),expectedAttrs.sort())
  for(const id of Object.values(p.attributes))assert.equal(gl.accessors[id].count,pos.count)
  assert.equal(idx.count%3,0)
  const originalCount=source.gl.accessors[original.indices].count
  assert(overview?idx.count<=originalCount:idx.count===originalCount,key+' triangle count mismatch')
  tris+=idx.count/3
  const ids=decoded[p.indices],xyz=decoded[p.attributes.POSITION]
  assert([5123,5125].includes(idx.componentType))
  assert.equal(ids.stride,idx.componentType===5125?4:2)
  const values=ids.stride===4?new Uint32Array(ids.raw.buffer):new Uint16Array(ids.raw.buffer)
  for(let j=0;j<values.length;j++)if(values[j]>=pos.count)throw Error(key+' index out of range at '+j)
  if(['ceramics','wadang','joint','hip','facade','gallery'].includes(name)){
   const tex=gl.materials[p.material].pbrMetallicRoughness.baseColorTexture
   const uv=new Int16Array(decoded[p.attributes.TEXCOORD_0].raw.buffer)
   checkAtlas(name,values,uv,tex.extensions.KHR_texture_transform.scale[0],overview)
  }
  assert.equal(pos.componentType,5122)
  assert.equal(pos.type,'VEC3')
  assert.equal(xyz.stride,8)
  const vertices=new Int16Array(xyz.raw.buffer),min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
  if(name==='crest'||name==='ceramics')
   checkNormals(key,values,vertices,4,new Int8Array(decoded[p.attributes.NORMAL].raw.buffer))
  for(let j=0;j<pos.count;j++)for(let k=0;k<3;k++){
   const v=vertices[4*j+k]
   min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)
  }
  assert.deepEqual(min,pos.min,key+' POSITION minimum')
  assert.deepEqual(max,pos.max,key+' POSITION maximum')
 }
 console.log(part,tris,'triangles,',decoded.length,'meshopt streams verified')
}


// Test the calibrated GLB itself. Surface boxes with a margin conservatively
// bound each triangle of the figure. Check against the actual building
// triangles within its elevation band, including the sloped ceiling.
function checkSanctum({gl,data,primitives}){
 function array(i,Format){
  const bytes=data(gl.bufferViews[gl.accessors[i].bufferView])
  return new Format(bytes.buffer,bytes.byteOffset,bytes.length/Format.BYTES_PER_ELEMENT)
 }
 function visit(p,fn){
  const xyz=array(p.attributes.POSITION,Float32Array)
  const ids=array(p.indices,gl.accessors[p.indices].componentType===5125?Uint32Array:Uint16Array)
  const tri=new Triangle()
  for(let i=0;i<ids.length;i+=3){
   tri.a.fromArray(xyz,ids[i]*3)
   tri.b.fromArray(xyz,ids[i+1]*3)
   tri.c.fromArray(xyz,ids[i+2]*3)
   fn(tri)
  }
 }
 const figure=primitives.get('statue/statue'),p=gl.accessors[figure.attributes.POSITION]
 const crown=p.max[1]
 assert(Math.abs(crown-placement.base-placement.height)<.001)
 assert(Math.abs(p.min[1]-placement.base)<.001)
 // Reordering vertices or changing the UV chart breaks the source normal map.
 const original=statue().geometry
 const indices=array(figure.indices,Uint16Array),uv=array(figure.attributes.TEXCOORD_0,Float32Array)
 assert(indices.every((v,i)=>v===original.index.array[i]),'Sculpture indices changed')
 assert.equal(p.count,original.attributes.position.count)
 assert(uv.every((v,i)=>v===original.attributes.uv.array[i]),'Sculpture UVs changed')
 const coordinates=array(figure.attributes.POSITION,Float32Array)
 const offset=[0,placement.base,placement.z]
 assert(coordinates.every((v,i)=>Math.abs(v-original.attributes.position.array[i]*placement.height-offset[i%3])<.000052),
  'Non-uniform scaling of sculpture')
 const room=new Box3(new Vector3(...p.min),new Vector3(...p.max)).expandByScalar(.05)
 const bands=new Map(),probes=[],xyz=coordinates
 for(let i=0;i<xyz.length;i+=3)if(xyz[i+1]>16.35)
  probes.push(new Ray(new Vector3().fromArray(xyz,i),new Vector3(0,1,0)))
 const bounds=t=>new Box3().setFromPoints([t.a,t.b,t.c])
 function eachBand(box,fn){
  for(let j=Math.floor(5*box.min.y);j<=Math.floor(5*box.max.y);j++)fn(j)
 }
 visit(figure,t=>{
  const b=bounds(t).expandByScalar(.035)
  eachBand(b,j=>{
   if(!bands.has(j))bands.set(j,[])
   bands.get(j).push(b)
  })
 })
 const ceiling=[],seat=[],box=new Box3()
 for(const [key,primitive] of primitives){
  if(primitive===figure)continue
  const pedestal=key.startsWith('statue/')
  visit(primitive,t=>{
   if(pedestal){
    if(Math.abs(t.a.y-placement.base)<.1&&Math.abs(t.b.y-placement.base)<.1&&Math.abs(t.c.y-placement.base)<.1)seat.push(t.clone())
    return
   }
   box.setFromPoints([t.a,t.b,t.c])
   if(box.max.y>16.35&&box.min.y<18.2&&box.max.x>-1.6&&box.min.x<1.6&&box.min.z<.6&&box.max.z>-3)ceiling.push(t.clone())
   if(!box.intersectsBox(room)||!room.intersectsTriangle(t))return
   eachBand(box,j=>{
    for(const b of bands.get(j)||[])if(b.intersectsBox(box)&&b.intersectsTriangle(t))
     throw Error('Sculpture clearance below tolerance: '+key+' '+b.getCenter(new Vector3()).toArray())
   })
  })
 }
 const hit=new Vector3()
 function clearance(ray,tris){
  let d=Infinity
  for(const t of tris)if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))d=Math.min(d,hit.distanceTo(ray.origin))
  return d
 }
 const gaps=probes.map(ray=>clearance(ray,ceiling))
 assert(gaps.length&&Math.max(...gaps)<2&&Math.min(...gaps)>.09,'Crown clearance')
 let contacts=0
 for(let i=0;i<xyz.length;i+=3)if(xyz[i+1]<placement.base+.04){
  const down=new Ray(new Vector3(xyz[i],placement.base+.1,xyz[i+2]),new Vector3(0,-1,0))
  assert(clearance(down,seat)<.105,'Unsupported foot or drapery')
  contacts++
 }
 assert(contacts>0)
 console.log(contacts,'foot and drapery samples supported,',probes.length,'crown samples, minimum vertical gap',Math.min(...gaps).toFixed(3),'m')
}
