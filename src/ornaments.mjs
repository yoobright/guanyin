import * as T from 'three'
import {figure} from './figures.mjs'
import {dragon} from './dragon.mjs'
import {mask} from './mask.mjs'
const clay=new T.MeshStandardMaterial()
clay.userData.tex='ceramics'
const cache=new Map()
// Orthographic side projection onto sculpted volumes. Extend the observed
// side to the far side. Thickness is inferred. A small lateral shift on
// surfaces turned towards the eaves prevents pinching along the center line.
function piece(kind,index,high){
 const key=[kind,index,high].join('/')
 if(!cache.has(key)){
  const mesh=kind==='dragon'?dragon(high):kind==='mask'?mask():figure(kind)
  const box=new T.Box3().setFromObject(mesh),dims=box.getSize(new T.Vector3())
  mesh.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry,p=geo.attributes.position,uv=[],pos=new T.Vector3()
   const color=geo.attributes.color
   for(let i=0;i<p.count;i++){
    pos.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(box.min).divide(dims)
    let s=T.MathUtils.clamp(pos.z+.042*(pos.x-.5),0,1),t=1-pos.y
    if(kind==='mask'){
     // The camera saw the side of the upturned tip above the cheek.
     t=T.MathUtils.clamp(t*.69+.29*(1-s),0,1)
    }
    const paleRider=kind==='dragon'&&!high&&t<.455&&s<.61
    if(paleRider&&color){
     // The lower light-colored rider survives in both source photographs.
     color.setXYZ(i,1,1,1)
    }
    uv.push(((index%4)*128+6.5+s*115)/512,((index>>2)*128+6.5+t*115)/512)
   }
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.userData.fixed=true
   o.material=clay
  })
  mesh.position.set(-(box.min.x+box.max.x)*.5,-box.min.y,-(box.min.z+box.max.z)*.5)
  const group=new T.Group();group.add(mesh)
  cache.set(key,{group,dims})
 }
 const {group,dims}=cache.get(key)
 return [group.clone(),dims]
}
export function ornaments(side,hp,high,face){
 // Preserve a portion of the original upward pitch under each set of feet.
 function place(kind,index,t,height,width=1,dy=.404){
  const [o,d]=piece(kind,index,high)
  const s=height/d.y
  const toe=hp(t,dy)
  o.scale.set(s*width,s,s*width)
  o.position.set(...toe)
  o.rotation.order='YXZ';o.rotation.y=Math.PI/4
  if(kind!=='mask'){
   const tangent=(hp(t-.04,0)[1]-hp(t+.04,0)[1])/(.08*Math.SQRT2)
   o.rotation.x=-Math.atan(tangent)
   // Keep the body upright over the sloping feet.
   const sub=o.children[0]
   sub.traverse(m=>{
    if(!m.isMesh)return
    let geo=m.geometry=m.geometry.clone(),p=geo.attributes.position
    for(let i=0;i<p.count;i++){
     let y=p.getY(i)+sub.position.y
     p.setZ(i,p.getZ(i)+tangent*y*.8)
    }
    geo.computeVertexNormals()
   })
  }else o.scale.set(.35/d.x,(high?.419:.345)/d.y,.591/d.z)
  side.add(o)
 }
 const east=face===0||face===1
 if(high){
  place('lead',east?0:10,.215,.501,1.15)
  const sizes=[.351,.332,.33,.312]
  for(let j=0;j<4;j++){
   const broken=j===3&&!east
   place(broken?'broken':'animal'+(j+1),broken?6:(east?2:11)+j,.692+j*.427,
     broken?.142:sizes[j],1.09)
  }
  place('dragon',9,2.551,.711,1.11)
 }else{
  place('leadLow',1,.167,.505,1.04)
  place('animal1',2,.547,.341)
  place('animal2',3,.873,.291)
  if(east)place('broken',6,1.197,.142,1.05)
  else place('animal3',4,1.197,.278,1.04)
  place('dragon',east?8:15,1.722,.671,1.10)
 }
 place('mask',7,-.125,.41,1,-.474)
}
