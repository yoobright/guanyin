import * as T from 'three'
import {shape} from './ceramics-layout.mjs'
const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
clay.userData.tex='ceramics'
const cache=new Map()

function piece(kind,index,high){
 const key=[kind,index,kind==='dragon'&&high].join('/')
 if(!cache.has(key)){
  const {geo}=shape(kind,high)
  const mapped=geo.clone(),uv=mapped.attributes.uv
  for(let i=0;i<uv.count;i++)
   uv.setXY(i,((index%4)+uv.getX(i))/4,((index>>2)+uv.getY(i))/4)
  mapped.userData.fixed=true
  const mesh=new T.Mesh(mapped,clay)
  const box=new T.Box3().setFromObject(mesh),dims=box.getSize(new T.Vector3())
  // Keep a parent for the local shear applied to each placed figure.
  const carrier=new T.Group()
  carrier.add(mesh)
  carrier.position.set(-(box.min.x+box.max.x)*.5,-box.min.y,-(box.min.z+box.max.z)*.5)
  const group=new T.Group();group.add(carrier)
  cache.set(key,{group,dims})
 }
 const {group,dims}=cache.get(key)
 return [group.clone(),dims]
}
// A separate pair of riders closes each gable rake over the tile field.
export function rakeRider(parent,x,y,z,angle){
 const [fig,d]=piece('dragon',9,true),scale=.676/d.y
 fig.scale.set(scale,scale,scale)
 fig.rotation.y=angle
 fig.position.set(x,y,z)
 fig.name='垂脊骑兽'
 parent.add(fig)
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
    // On the southeastern waist eave the seated guardian faces across
    // the ridge. The opposite profile remains in line with its ridge.
    if(kind==='leadLow'&&face===0)geo.rotateY(-1.34)
    if(kind==='leadLow'&&face===3)geo.rotateY(1.25)
    if(kind==='lead'&&east)geo.rotateY(-1.49)
    for(let i=0;i<p.count;i++){
     let y=p.getY(i)+sub.position.y
     p.setZ(i,p.getZ(i)+tangent*y*.8)
    }
    // Inverse-transpose of the shear keeps normals continuous at UV seams.
    const n=geo.attributes.normal,v=new T.Vector3()
    for(let i=0;i<n.count;i++){
     v.fromBufferAttribute(n,i)
     v.y-=tangent*.8*v.z
     v.normalize()
     n.setXYZ(i,v.x,v.y,v.z)
    }
   })
  }else o.scale.set(.35/d.x,(high?.419:.345)/d.y,.591/d.z)
  side.add(o)
 }
 const east=face===0||face===1
 if(high){
  place(east?'lead':'leadLow',east?0:10,.285,.461,1.15)
  const sizes=[.302,.29,.292,.279]
  for(let j=0;j<4;j++){
   const broken=j===3&&!east
   place(broken?'broken':'animal'+(j+1),broken?6:(east?2:11)+j,.795+j*.381,
     broken?.142:sizes[j],1.22)
  }
  place('dragon',9,2.535,.641,1.14)
 }else{
  place('leadLow',1,.176,.488,1.07)
  place('animal1',14,.614,.307,1.16)
  place('animal2',3,.925,.266,1.14)
  if(east)place('broken',6,1.25,.142,1.05)
  else place('animal3',4,1.25,.278,1.04)
  place('dragon',east?8:15,1.694,.66,1.105)
 }
 place('mask',7,-.125,.41,1,-.474)
}
