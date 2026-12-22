import fs from 'node:fs'
import validator from 'gltf-validator'
import {gunzipSync} from 'node:zlib'
const packed=fs.readFileSync('public/guanyin.glb.gz')
const b=gunzipSync(packed)
if(fs.existsSync('独乐寺观音阁.glb')&&!b.equals(fs.readFileSync('独乐寺观音阁.glb')))throw Error('GLB differs from download')
const r=await validator.validateBytes(b)
console.log(r.info, r.issues.numErrors,'errors,',r.issues.numWarnings,'warnings',r.issues.messages.slice(0,3))
if(r.issues.numErrors)process.exitCode=1
// A correct texture on disk must also survive packing and be bound to the
// intended surfaces in both storeys. Validate the embedded jpeg byte for byte.
const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
const offset=28+b.readUInt32LE(12)
for(const [name,layers] of Object.entries({guanyin:['upper'],juzu:['hall'],pumen:['hall'],ceramics:['roof','skirt'],wadang:['roof','skirt']})){
 const mid=gltf.materials.findIndex(m=>m.name===name)
 for(const layer of layers){
  const mesh=gltf.meshes.find(m=>m.name===layer)
  if(!mesh.primitives.some(p=>p.material===mid&&p.attributes.TEXCOORD_0!==undefined))throw Error('Missing '+name+' on '+layer)
 }
 const {baseColorTexture}=gltf.materials[mid].pbrMetallicRoughness
 const image=gltf.images[gltf.textures[baseColorTexture.index].source]
 const v=gltf.bufferViews[image.bufferView],a=offset+v.byteOffset
 const file=fs.readFileSync('assets/field/'+name+'.jpg')
 if(!b.subarray(a,a+v.byteLength).equals(file))throw Error('Image differs from field texture '+name)
 if(!image.extras?.sources?.every(s=>s.author&&s.licenseURL&&s.url))throw Error('Missing source credit for '+name)
}
console.log('Field textures, UVs, layer bindings and source credits verified')
