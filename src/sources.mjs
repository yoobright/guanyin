// Fetch missing texture originals and verify local copies against the credits.
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import http from 'node:http'
import {join} from 'node:path'
const dir=process.argv[2]||'scratch/sources'
const [header,...rows]=(await fs.readFile('assets/field/sources.tsv','utf8')).trim().split(/\r?\n/)
const fields=header.split('\t')
http.setGlobalProxyFromEnv?.()
await fs.mkdir(dir,{recursive:true})
for(const row of rows){
 const cells=row.split('\t')
 const {id,image_url:original,sha256}=Object.fromEntries(fields.map((name,i)=>[name,cells[i]]))
 if(!/^full\d+$/.test(id)||!original||!/^[a-f0-9]{64}$/.test(sha256))throw Error('Invalid source record: '+id)
 const file=id+'.jpg',path=join(dir,file)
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
