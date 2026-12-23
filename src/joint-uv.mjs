// Bracket parts are mapped in the timber's own coordinate system. Use wider
// rectangles for long stock and separate the cut ends from the long grain.
import * as T from 'three'
const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true})
surface.userData.tex='joint'
export const atlasSize=2048,pad=12
// Split each row on multiples of eight so JPEG blocks stay on one face.
const row=(y,h,n,w=atlasSize/n)=>Array.from({length:n},(_,i)=>
 [i*w,y,i===n-1?atlasSize-i*w:w,h])
export const jointRects=[
 ...row(0,224,5,408),                          // dou
 ...row(224,256,2),...row(480,256,2),...row(736,256,2), // rolls
 ...row(992,320,6,336),                        // ends and interior details
 ...row(1312,184,1),...row(1496,184,2),...row(1680,184,2),[0,1864,1024,184],[1024,1864,512,184],[1536,1864,512,184]
]
export const jointRect=i=>jointRects[i]
const vec=()=>new T.Vector3()
const clamp=x=>Math.min(1,Math.max(0,x))
export function paintBrackets(group){
 let serial=0
 const inner=group.name.startsWith('inner'),upper=group.name.startsWith('upper'),outer=group.name.endsWith('_corner')
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  const bowl=o.name.endsWith('斗'),arm=/泥道栱|慢栱|令栱|瓜子栱|抹角栱|云形栱/.test(o.name)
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
    s=nx>nz?p.z:p.x
    const root=o.name==='栌斗'
    if(inner)tile=root?15:4
    else if(upper)tile=root?1:[0,23,24][(seed+Number(nx>nz))%3]
    else tile=outer||seed%4===0?3:2
    if(ny>.9999){tile=17;t=p.z;s=.75*offset+.19*p.x}
   }else if(end){
    tile=inner?16:tip?13:o.name==='耍头'?14:11+seed%2
    s=p.z
   }else if(arm&&!flat){
    tile=inner?10:upper?(o.name.includes('令栱')?5:o.name.includes('慢栱')?7:6):outer?9:8
    s=seed%2?1-p.x:p.x
   }else if(tip||o.name==='补间直料'){
    tile=tip?13:seed%2?11:12
    if(flat)t=p.z
   }else{
    // Interior lacquer and exposed exterior ochre stay on different stock.
    if(inner)tile=flat?19:18
    else if(flat&&n.y<0)tile=outer?21:20
    else tile=ang||upper&&axial?22:17
    const len=clamp(size.x/(tile===17?2.58:1.65))
    s=p.x*len+(1-len)*offset
    if(flat)t=p.z
   }
   const [x,y,w,h]=jointRects[tile]
   uv.push((x+pad+.5+(w-2*pad-1)*clamp(s))/atlasSize,(y+pad+.5+(h-2*pad-1)*clamp(t))/atlasSize)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.userData.fixed=true;o.material=surface
 })
 return group
}
