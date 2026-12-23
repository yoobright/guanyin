import fs from 'node:fs'
import * as T from 'three'

// Liang Sicheng, frontispiece plans and longitudinal section, figs. 25, 61.
// World elevations include the 0.90 m terrace. The figure starts at the
// soles; its thin foot plate is part of the mesh. The lotus is separate.
export const placement={height:14.55,base:2.98,z:-.96}

// Read only the embedded, indexed mesh of this particular source asset.
// Avoid a browser image decoder and retain the original three byte streams.
const file=fs.readFileSync('assets/guanyin.glb')
const end=20+file.readUInt32LE(12)
if(file.toString('ascii',0,4)!=='glTF'||file.readUInt32LE(4)!==2||file.readUInt32LE(8)!==file.length||
   file.toString('ascii',end+4,end+8)!=='BIN\0')throw Error('Invalid statue GLB')
const doc=JSON.parse(file.subarray(20,end))
const primitive=doc.meshes[0].primitives[0],mat=doc.materials[primitive.material],pbr=mat.pbrMetallicRoughness
function bytes(index){
 const v=doc.bufferViews[index],start=end+8+(v.byteOffset||0)
 if(v.buffer!==0||v.byteStride||start+v.byteLength>file.length)throw Error('Invalid statue buffer')
 return file.subarray(start,start+v.byteLength)
}
function attribute(index,type,size){
 const a=doc.accessors[index],data=bytes(a.bufferView)
 const Format={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 if(a.type!==type||a.sparse||!Format||a.byteOffset||data.byteLength!==size*a.count*Format.BYTES_PER_ELEMENT)
  throw Error('Unsupported statue accessor '+index)
 const values=new Format(data.buffer,data.byteOffset,a.count*size)
 if(!values.every(Number.isFinite))throw Error('Invalid statue attribute '+index)
 return new T.BufferAttribute(values,size)
}
function texture(name,map){
 const {bufferView,mimeType}=doc.images[doc.textures[map.index].source]
 return {name,mimeType,data:bytes(bufferView)}
}
export const statueMaps=[
 texture('statue',pbr.baseColorTexture),
 texture('statue-rm',pbr.metallicRoughnessTexture),
 texture('statue-normal',mat.normalTexture)
]

export function statue(){
 const a=primitive.attributes,geo=new T.BufferGeometry()
 geo.setAttribute('position',attribute(a.POSITION,'VEC3',3))
 geo.setAttribute('normal',attribute(a.NORMAL,'VEC3',3))
 geo.setAttribute('uv',attribute(a.TEXCOORD_0,'VEC2',2))
 geo.setIndex(attribute(primitive.indices,'SCALAR',1))
 geo.userData.fixed=true
 // The supplied TANGENT is a VEC3 with non-finite entries. Rebuild both
 // the tangent and its handedness from the untouched UV seams.
 geo.computeTangents()
 const {normal,tangent}=geo.attributes,n=new T.Vector3(),t=new T.Vector3()
 for(let i=0;i<tangent.count;i++){
  t.fromBufferAttribute(tangent,i)
  if(t.lengthSq()>.999)continue
  n.fromBufferAttribute(normal,i)
  t.set(0,0,1)
  if(Math.abs(n.z)>.9)t.set(1,0,0)
  t.cross(n).normalize()
  tangent.setXYZW(i,t.x,t.y,t.z,1)
 }
 geo.computeBoundingBox()
 const {min,max}=geo.boundingBox
 const figure=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide}))
 figure.material.name=figure.material.userData.tex='statue'
 figure.name='十一面观音'
 figure.scale.setScalar(placement.height/(max.y-min.y))
 figure.position.set(0,placement.base-min.y*figure.scale.y,placement.z)
 return figure
}
