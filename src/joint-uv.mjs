// Map exposed joinery in its own frame, before it is rotated into the building.
// Dou faces and the end grain of an ang use different parts of the photograph.
import * as T from 'three'
const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true})
surface.userData.tex='joint'
const vec=()=>new T.Vector3()
const clamp=x=>Math.min(1,Math.max(0,x))
export function paintBrackets(group){
 let serial=0
 group.traverse(o=>{
  if(!o.isMesh||o.name==='随栱残彩')return
  let g=o.geometry
  const bowl=o.name.endsWith('斗'),arm=/泥道栱|慢栱|令栱|瓜子栱|抹角栱/.test(o.name)
  const tip=o.name==='昂嘴'||o.name==='耍头'
  const seed=++serial+Math.floor((o.position.z+o.position.y)*100)
  if(arm)g=o.geometry=divideArm(g)
  g.computeBoundingBox()
  const lo=g.boundingBox.min,size=g.boundingBox.getSize(vec())
  const a=g.attributes,uv=[],p=vec(),n=vec()
  for(let i=0;i<a.position.count;i++){
   p.fromBufferAttribute(a.position,i).sub(lo).divide(size)
   n.fromBufferAttribute(a.normal,i)
   const end=Math.abs(n.x)>.68,below=Math.abs(n.y)>.74
   let u=end?p.z:p.x,v=below?p.z:1-p.y,tile
   if(bowl){
    tile=(seed+(end?1:0))%4
    if(o.name==='栌斗')tile=2+seed%2
   }else if(end){
    tile=tip?10:(o.name.includes('华栱')?11:8+seed%2)
    v=1-p.y
   }else if(arm&&!below){
    // Bring the curl back towards the middle on the far end.
    tile=(o.name.includes('令栱')?4:6)+seed%2
    u=2*Math.min(p.x,1-p.x)
   }else{
    tile=tip?15:o.name.includes('华栱')?14:12+seed%2
   }
   uv.push(((tile%4)*256+12.5+231*clamp(u))/1024,((tile>>2)*256+12.5+231*clamp(v))/1024)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.userData.fixed=true;o.material=surface
 })
 return group
}
// Insert a center seam in long roll profiles. The two mirrored UV runs then
// meet at the same atlas location. Other faces retain shared, indexed edges.
function divideArm(g){
 g.computeBoundingBox()
 const middle=g.boundingBox.getCenter(vec()).x
 const names=['position','normal','color']
 const [pos,norm,color]=names.map(k=>Array.from(g.attributes[k].array))
 const index=[],seen=new Map()
 function edge(i,j){
  if(i>j)return edge(j,i)
  const key=i*65536+j
  if(seen.has(key))return seen.get(key)
  const t=(middle-pos[3*i])/(pos[3*j]-pos[3*i]),next=pos.length/3
  for(const data of [pos,norm,color])for(let k=0;k<3;k++)data.push((1-t)*data[i*3+k]+t*data[j*3+k])
  seen.set(key,next)
  return next
 }
 const idx=g.index.array
 for(let i=0;i<idx.length;i+=3){
  const tri=[idx[i],idx[i+1],idx[i+2]],s=tri.map(j=>pos[3*j]-middle)
  if(!s.some(a=>a>0)||!s.some(a=>a<0)){index.push(...tri);continue}
  for(const sign of [1,-1]){
   const poly=[]
   for(let j=0;j<3;j++){
    const k=(j+1)%3
    if(s[j]*sign>=0)poly.push(tri[j])
    if(s[j]*s[k]<0)poly.push(edge(tri[j],tri[k]))
   }
   for(let j=2;j<poly.length;j++)index.push(poly[0],poly[j-1],poly[j])
  }
 }
 const result=new T.BufferGeometry()
 names.forEach((k,i)=>result.setAttribute(k,new T.Float32BufferAttribute([pos,norm,color][i],3)))
 result.setIndex(index)
 return result
}
