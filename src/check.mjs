import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import validator from 'gltf-validator'
import {MeshoptDecoder} from 'meshoptimizer'

const ext='EXT_meshopt_compression'
const details={wood:['column','joint'],statue:['statue'],boards:['guanyin','juzu','pumen'],ornaments:['ceramics']}
const layers={
 guanyin:['upper'],juzu:['hall'],pumen:['hall'],ceramics:['roof','skirt'],wadang:['roof','skirt'],
 column:['hall','mezzanine','upper'],joint:['hall','mezzanine','upper']
}
const credits=fs.readFileSync('assets/field/sources.tsv','utf8').trim().split(/\r?\n/).slice(1).map(row=>{
 const [,title,,,author,license,licenseURL,url]=row.split('\t')
 return {title,author,license,licenseURL,url}
})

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
  const image=gl.images[gl.textures[tex.index].source]
  assert.equal(image.name,name)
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
for(const [name,storeys] of Object.entries(layers)){
 for(const layer of storeys)assert(source.primitives.has(layer+'/'+name),'Missing '+name+' on '+layer)
 assert(source.images.get(name).pixels.equals(fs.readFileSync('assets/field/'+name+'.jpg')),name+' field image mismatch')
}
console.log('7 field JPEGs, layer bindings, UVs and source licences verified')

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
  assert.deepEqual(Object.keys(p.attributes).sort(),Object.keys(original.attributes).sort())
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
  assert.equal(pos.componentType,5122)
  assert.equal(pos.type,'VEC3')
  assert.equal(xyz.stride,8)
  const vertices=new Int16Array(xyz.raw.buffer),min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
  for(let j=0;j<pos.count;j++)for(let k=0;k<3;k++){
   const v=vertices[4*j+k]
   min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)
  }
  assert.deepEqual(min,pos.min,key+' POSITION minimum')
  assert.deepEqual(max,pos.max,key+' POSITION maximum')
 }
 console.log(part,tris,'triangles,',decoded.length,'meshopt streams verified')
}
