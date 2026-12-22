import * as T from 'three'
import {figure} from './figures.mjs'
import {dragon} from './dragon.mjs'
import {mask} from './mask.mjs'
import {uvFor} from './ceramics-layout.mjs'
import {MeshoptSimplifier} from 'meshoptimizer'
await MeshoptSimplifier.ready
const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
clay.userData.tex='ceramics'
const cache=new Map()

// Reduce before splitting texture charts. Existing sculpted normals and dark
// details are attributes of the collapse cost. Pin feet, crest and extremities.
function reduce(geo,kind,box){
 const {position:p,normal:n,color:c}=geo.attributes
 const attr=new Float32Array(4*p.count),lock=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++){
  const face=(kind.startsWith('lead')||kind.startsWith('animal'))&&p.getY(i)>.66
  const weight=c.getX(i)<.58?3.5:face?1.85:kind==='dragon'&&p.getY(i)>.48?1.55:1
  for(let k=0;k<3;k++){
   const v=p.getComponent(i,k)
   if(v===box.min.getComponent(k)||v===box.max.getComponent(k))lock[i]=1
   attr[4*i+k]=n.getComponent(i,k)*weight
  }
  attr[4*i+3]=c.getX(i)
 }
 const mask=kind==='mask',w=mask?.0037:.00738
 const error=mask?.009:kind==='dragon'?.017:kind.startsWith('lead')?.019:.022
 const target=3*Math.floor(geo.index.count*(mask?.105:.168)/3)
 const [ids]=MeshoptSimplifier.simplifyWithAttributes(
  Uint32Array.from(geo.index.array),p.array,3,attr,4,[w,w,w,w*2.7],lock,target,error,['ErrorAbsolute'])
 return ids
}

// Assign a face as a whole to a projection. Lock the same UV on both
// sides of each edge until the tangent plane changes projection.
function unwrap(source,kind,plate,box,dims){
 const ids=reduce(source,kind,box)
 const {position:p,normal:n,color:c}=source.attributes
 const positions=[],normals=[],colors=[],indices=[],uv=[]
 const remap=new Int32Array(5*p.count).fill(-1)
 const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 function vertex(i,chart){
  const id=chart*p.count+i
  if(remap[id]>=0)return remap[id]
  const j=positions.length/3
  remap[id]=j
  v.fromBufferAttribute(p,i)
  positions.push(v.x,v.y,v.z)
  normals.push(n.getX(i),n.getY(i),n.getZ(i))
  const x=(v.x-box.min.x)/dims.x,y=(v.y-box.min.y)/dims.y,z=(v.z-box.min.z)/dims.z
  const shade=Math.pow(c.getX(i),1.48)
  colors.push(shade,shade,shade)
  uv.push(...uvFor(plate,chart,x,y,z))
  return j
 }
 for(let i=0;i<ids.length;i+=3){
  a.fromBufferAttribute(p,ids[i])
  b.fromBufferAttribute(p,ids[i+1]).sub(a)
  d.fromBufferAttribute(p,ids[i+2]).sub(a)
  b.cross(d)
  const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z)
  const chart=x>.83*Math.max(y,z)?0:z>y?(b.z>0?1:2):(b.y>0?3:4)
  for(let k=0;k<3;k++)indices.push(vertex(ids[i+k],chart))
 }
 const geo=new T.BufferGeometry()
 for(const [name,values,count] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
  geo.setAttribute(name,new T.Float32BufferAttribute(values,count))
 geo.setIndex(indices)
 geo.userData.fixed=true
 return geo
}
function piece(kind,index,high){
 const key=[kind,index,kind==='dragon'&&high].join('/')
 if(!cache.has(key)){
  const mesh=kind==='dragon'?dragon(high):kind==='mask'?mask():figure(kind)
  const box=new T.Box3().setFromObject(mesh),dims=box.getSize(new T.Vector3())
  mesh.traverse(o=>{
   if(!o.isMesh)return
   o.geometry=unwrap(o.geometry,kind,index,box,dims)
   o.material=clay
  })
  mesh.position.set(-(box.min.x+box.max.x)*.5,-box.min.y,-(box.min.z+box.max.z)*.5)
  const group=new T.Group();group.add(mesh)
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
  place('dragon',east?8:15,1.717,.66,1.125)
 }
 place('mask',7,-.125,.41,1,-.474)
}
