import * as T from 'three'
import {figure} from './figures.mjs'
import {dragon} from './dragon.mjs'
import {mask} from './mask.mjs'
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
 const mask=kind==='mask',w=mask?.0045:.009
 const error=mask?.0045:kind==='dragon'||kind.startsWith('lead')?.011:.014
 const target=3*Math.floor(geo.index.count*(mask?.15:.30)/3)
 const [ids]=MeshoptSimplifier.simplifyWithAttributes(
  Uint32Array.from(geo.index.array),p.array,3,attr,4,[w,w,w,w*2.7],lock,target,error,['ErrorAbsolute'])
 return ids
}

// Keep the pale slip on complete connected parts, including both arms, rather
// than cutting through the rider or a dragon's brow with a texture threshold.
function riderParts(geo){
 const p=geo.attributes.position,I=geo.index.array
 const parent=Uint32Array.from({length:p.count},(_,i)=>i)
 const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
 for(let i=0;i<I.length;i+=3){
  const r=root(I[i])
  parent[root(I[i+1])]=r
  parent[root(I[i+2])]=r
 }
 const high=new Float32Array(p.count),front=new Float32Array(p.count).fill(-Infinity)
 for(let i=0;i<p.count;i++){
  const r=root(i)
  high[r]=Math.max(high[r],p.getY(i))
  front[r]=Math.max(front[r],p.getZ(i))
 }
 return Uint8Array.from(parent,i=>high[root(i)]>.64&&front[root(i)]<.17)
}

// The knees and cuirass of the lower guardian are seen from the front.
// All other observed plates are side views. Switch planes on grazing facets
// instead of stretching eyes, ears or riders across their upper surfaces.
function unwrap(source,kind,plate,high,box,dims){
 const ids=reduce(source,kind,box)
 const {position:p,normal:n,color:c}=source.attributes
 const positions=[],normals=[],colors=[],indices=[],uv=[]
 const remap=new Int32Array(5*p.count).fill(-1)
 const front=kind==='leadLow',mask=kind==='mask'
 const slip=kind==='dragon'&&!high?riderParts(source):null
 const scale=Math.max(dims.x,dims.y,dims.z)
 const center=box.getCenter(new T.Vector3())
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
  const rider=slip?.[i]
  let shade=c.getX(i)
  let cell=plate,s=z,t=1-y
  if(chart===1){
   s=x
  }else if(chart>=2){
   // Reuse only observed clay, without copying a second silhouette into
   // the back or underside. Scale the unobserved axes equally in metres.
   cell=14
   s=.5+(v.x-center.x)/scale
   t=.5-(chart===3?v.z-center.z:v.y-center.y)/scale
   if(front&&chart===2)s=.5+(v.z-center.z)/scale
   shade*=mask?.99:kind==='dragon'?.88:.77
   if(chart===3&&n.getY(i)<0)shade*=.90
   if(rider){
    cell=8
    s=.389+.106*(s-.5)
    t=.260+.112*(t-.5)
   }
  }
  // Preserve the light slip on the lower rider; darker inset eyes are
  // distinct geometry and retain their pigment.
  if(rider&&c.getX(i)>.7)shade=1
  colors.push(shade,shade,shade)
  uv.push(((cell%4)*256+12.5+231*s)/1024,((cell>>2)*256+12.5+231*t)/1024)
  return j
 }
 for(let i=0;i<ids.length;i+=3){
  a.fromBufferAttribute(p,ids[i])
  b.fromBufferAttribute(p,ids[i+1]).sub(a)
  d.fromBufferAttribute(p,ids[i+2]).sub(a)
  b.cross(d)
  const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z)
  // 0 side, 1 observed front, 2 unobserved end, 3 top/underside, 4 back.
  let chart
  if(front&&b.z>.84*Math.max(x,y))chart=1
  else if(!front&&x>.84*Math.max(y,z))chart=0
  else if(front&&z>Math.max(x,y))chart=4
  else chart=y>(front?Math.max(x,z):z)?3:2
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
   o.geometry=unwrap(o.geometry,kind,index,high,box,dims)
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
    // On the southeastern waist eave the seated guardian faces across
    // the ridge. The opposite profile remains in line with its ridge.
    if(kind==='leadLow'&&face===0)geo.rotateY(-1.34)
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
