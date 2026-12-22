// Optional. Fetch the separate archive of public originals or verify a local copy.
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const dir=process.argv[2]||'scratch/originals'
const catalog=JSON.parse(await fs.readFile('assets/field/survey/sources.json','utf8'))
await fs.mkdir(dir,{recursive:true})
for(const [file,{original,sha256}] of Object.entries(catalog)){
 const path=join(dir,file)
 let data,exists=true
 try{data=await fs.readFile(path)}
 catch(e){
  if(e.code!=='ENOENT')throw e
  exists=false
  const res=await fetch(original,{headers:{'User-Agent':'GuanyinPavilion/1.0 (https://github.com/yoobright/guanyin)'},signal:AbortSignal.timeout(90000)})
  if(!res.ok)throw Error(file+' HTTP '+res.status)
  data=Buffer.from(await res.arrayBuffer())
 }
 if(createHash('sha256').update(data).digest('hex')!==sha256)throw Error('Source differs from indexed original: '+file)
 if(!exists)await fs.writeFile(path,data,{flag:'wx'})
 console.log('Verified',file)
}
for(const file of ['sources.json','samples.csv','README.md']){
 await fs.copyFile('assets/field/survey/'+file,join(dir,file),fs.constants.COPYFILE_EXCL).catch(e=>{if(e.code!=='EEXIST')throw e})
}
