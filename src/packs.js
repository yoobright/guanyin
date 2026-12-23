import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import {gunzipSync} from 'fflate'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function bytesFor(key){
 const inline=window.inlineData?.[key]
 if(inline){
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(inline):Uint8Array.from(atob(inline),s=>s.charCodeAt(0))
  delete window.inlineData[key]
  return bytes
 }
 const response=await fetch(key+'.glb.gz')
 if(!response.ok)throw Error(key+': HTTP '+response.status)
 return new Uint8Array(await response.arrayBuffer())
}
export async function readPack(key){
 let bytes=await bytesFor(key)
 // A server may have applied the gzip content encoding before fetch returns.
 if(bytes[0]===31&&bytes[1]===139){
  if(window.DecompressionStream){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  }else bytes=gunzipSync(bytes)
 }
 if(new DataView(bytes.buffer).getUint32(0,true)!==0x46546c67)throw Error('Invalid glTF '+key)
 const {scene}=await loader.parseAsync(bytes.buffer,'')
 return scene
}
export const materials={facade:'wood',column:'wood',joint:'wood',ceramics:'ornaments',hip:'ornaments',statue:'statue',guanyin:'boards',juzu:'boards',pumen:'boards'}
