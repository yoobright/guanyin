import fs from 'node:fs'
import validator from 'gltf-validator'
import {gunzipSync} from 'node:zlib'
const packed=fs.readFileSync('public/guanyin.glb.gz')
const b=gunzipSync(packed)
if(fs.existsSync('独乐寺观音阁.glb')&&!b.equals(fs.readFileSync('独乐寺观音阁.glb')))throw Error('GLB differs from download')
const r=await validator.validateBytes(b)
console.log(r.info, r.issues.numErrors,'errors,',r.issues.numWarnings,'warnings',r.issues.messages.slice(0,3))
if(r.issues.numErrors)process.exitCode=1
