// Bracket parts are mapped in the timber's own coordinate system. Use wider
// rectangles for long stock and separate the cut ends from the long grain.
import * as T from 'three'
const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true})
surface.userData.tex='joint'
export const atlasSize=2048,pad=12
export function jointRect(i){
 if(i<4)return [i*512,0,512,256]
 if(i<8)return [(i%2)*1024,256+((i-4)>>1)*256,1024,256]
 if(i<12)return [(i-8)*384,768,384,384]
 if(i===12)return [1536,768,512,384]
 return [0,1152+(i-13)*224,2048,224]
}
const rects=Array.from({length:17},(_,i)=>jointRect(i))
const vec=()=>new T.Vector3()
const clamp=x=>Math.min(1,Math.max(0,x))
export function paintBrackets(group){
 let serial=0
 const upper=group.name.startsWith('upper'),outer=group.name.endsWith('_corner')
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  const bowl=o.name.endsWith('斗'),arm=/泥道栱|慢栱|令栱|瓜子栱|抹角栱/.test(o.name)
  const tip=o.name==='昂嘴',ang=o.name.endsWith('下昂'),axial=o.name.includes('华栱')
  const seed=++serial+Math.floor(Math.abs(o.position.z+o.position.y)*100)
  g.computeBoundingBox()
  const lo=g.boundingBox.min,size=g.boundingBox.getSize(vec())
  const a=g.attributes,uv=[],p=vec(),n=vec()
  const slope=ang?(size.z>.19?.216*Math.SQRT1_2:.216):0
  const aligned=i=>a.position.getY(i)+slope*a.position.getX(i)
  let low=Infinity,high=-Infinity
  for(let i=0;i<a.position.count;i++){
   low=Math.min(low,aligned(i));high=Math.max(high,aligned(i))
  }
  const offset=seed*.618033989%1
  for(let i=0;i<a.position.count;i++){
   p.fromBufferAttribute(a.position,i).sub(lo).divide(size)
   n.fromBufferAttribute(a.normal,i)
   const nx=Math.abs(n.x),ny=Math.abs(n.y),nz=Math.abs(n.z)
   const end=nx>ny&&nx>nz,flat=ny>nx&&ny>nz
   let s=p.x,t=1-(aligned(i)-low)/(high-low),tile
   if(bowl){
    s=end?p.z:p.x
    tile=upper?(seed+(end?1:0))%3:(seed%3===0||outer&&o.name==='交互斗'?3:1+seed%2)
    if(o.name==='栌斗')tile=upper?2:3
    if(flat){tile=12;t=p.z}
   }else if(end){
    tile=tip||o.name==='耍头'?10:axial?11:8+seed%2
    s=p.z
   }else if(arm&&!flat){
    tile=upper?(o.name.includes('令栱')?4:o.name.includes('慢栱')?5:6):6+seed%2
    s=seed%2?1-p.x:p.x
   }else if(tip||o.name==='蜀柱'){
    tile=12
    if(flat)t=p.z
   }else{
    // Fit an angled soffit to its own strip. Take shorter faces from
    // different sections of the strip at the same physical grain scale.
    tile=flat&&n.y<0?(arm?14:16):(axial||ang||o.name==='耍头'?15:13)
    const len=clamp(size.x/2.58)
    s=p.x*len+(1-len)*offset
    if(flat)t=p.z
   }
   const [x,y,w,h]=rects[tile]
   uv.push((x+pad+.5+(w-2*pad-1)*clamp(s))/atlasSize,(y+pad+.5+(h-2*pad-1)*clamp(t))/atlasSize)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.userData.fixed=true;o.material=surface
 })
 return group
}
