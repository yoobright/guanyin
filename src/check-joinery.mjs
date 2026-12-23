// Geometric contacts in local model coordinates, before the common elevation
// calibration. The tolerances describe this mesh, not historic measurements.
import * as T from 'three'
import assert from 'node:assert/strict'
import {root} from './model.mjs'

root.updateMatrixWorld(true)
const props=[],posts=[],bases=[],blocks=[],hips=[]
const point=o=>o.getWorldPosition(new T.Vector3())
const top=o=>new T.Box3().setFromObject(o).max.y
for(const layer of root.children)layer.traverse(o=>{
 if(!o.isMesh)return
 if(o.name==='檐角撑柱')props.push(o)
 if(o.name==='柱础')bases.push(o)
 if(o.name==='内槽柱'||o.name==='外檐柱')posts.push(o)
 if(o.name==='栌斗')blocks.push(point(o))
 if(['roof','skirt'].includes(layer.name)&&o.material.name==='dark'){
  o.material.side=T.DoubleSide
  hips.push(o)
 }
})
const above=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<.0001
assert.equal(posts.length,84)
assert.equal(props.length,8)
assert.equal(bases.length,32)
for(const post of posts){
 const p=point(post),y=top(post)
 assert.equal(blocks.filter(q=>above(p,q)&&Math.abs(y-q.y)<.01).length,1,'栌斗偏离柱头 '+p.toArray())
}
for(const base of bases){
 const p=point(base),y=top(base)
 const feet=[...props,...posts].map(point)
 assert.equal(feet.filter(q=>above(p,q)&&Math.abs(y-q.y)<.004).length,1,'柱脚偏离柱础 '+p.toArray())
}
for(const prop of props){
 const p=point(prop),y=top(prop)
 const ray=new T.Raycaster(p,new T.Vector3(0,1,0))
 const hits=ray.intersectObjects(hips,false)
 assert(hits.some(h=>y>=h.point.y&&y-h.point.y<.08),'撑柱顶端未搭接角梁 '+p.toArray())
}
console.log(posts.length,'column heads,',bases.length,'column bases and',props.length,'corner struts checked')

// Present-day photos show a suspended dou below the lower registers.
// The short uprights occur in the middle gable bays at gallery level.
const named=(layer,key)=>layer.getObjectsByProperty('name',key)
const hall=root.getObjectByName('hall'),upper=root.getObjectByName('upper')
const front=named(hall,'lower_middle'),flank=named(hall,'lower_gableMiddle')
assert.equal(front.length,6)
assert.equal(flank.length,4)
for(const o of [...front,...flank]){
 assert.equal(named(o,'补间直料').length,0)
 for(const key of ['泥道栱','慢栱','令栱','交互斗'])assert.equal(named(o,key).length,1,key)
 assert.equal(named(o,'散斗').length,9)
 assert.equal(named(o,'华栱').length,0)
 assert(Math.abs(o.position.x)<(flank.includes(o)?2:5),'梢间不设补间铺作')
}
assert.equal(named(upper,'upper_middle').length,10)
for(const o of named(upper,'upper_middle'))assert.equal(named(o,'蜀柱').length,0)
for(const o of [hall,upper,root.getObjectByName('mezzanine')])assert.equal(named(o,'栱眼壁').length,18)
for(const [key,n] of Object.entries({东联:1,西联:1,内开隔扇:16,镂空横披:12,绦环板:96,裙板:32,平座望柱:8,回纹栏板:82,平座束腰栏柱:79,后檐青砖脚:4,山花上孔:2,山花下孔:1,挑台承木:3})){
 assert.equal(named(root,key).length,n,key)
}
const deck=root.getObjectByName('mezzanine')
const gallery=root.getObjectByName('gallery')
assert.equal(named(deck,'井栏望柱').length,4)
assert.equal(named(gallery,'井栏望柱').length,6)
assert.equal(named(gallery,'斜抹梁').length,4)
assert.equal(named(gallery,'平棊底板').length,4)
assert.equal(named(root,'斗八藻井').length,1)
for(const storey of [deck,upper]){
 const inner=named(storey,'内槽柱').map(point)
 for(const bottom of named(hall,'内槽柱').map(point))assert(inner.some(p=>above(p,bottom)))
}
// Shoot down through the mezzanine and upper deck separately. The same
// point in the plan may be over either the stair void or the turning landing.
function onFloor(g,y,x,z){
 const ray=new T.Raycaster(new T.Vector3(x,y+.005,z),new T.Vector3(0,-1,0),0,.01)
 return ray.intersectObject(g,true).length>0
}
for(const [x,z,mid,high] of [[0,0,false,false],[0,2.9,true,false],[4,2,false,true],
 [5.6,1,false,true],[-7.705,-3,false,true],[-8.595,-3,true,false],[-8.595,-4.65,true,true]]){
 assert.equal(onFloor(deck,7.56,x,z),mid,'暗层楼板开口')
 assert.equal(onFloor(gallery,11.04,x,z),high,'上层楼板开口')
}
console.log('Inner columns, balustrades, well openings and stair landing checked')
for(const [pos,n,jumps] of [['column',14,3],['middle',5,3],['projectingMiddle',1,3],['gableMiddle',4,2],['cloudMiddle',8,2]]){
 const sets=named(deck,'deck_'+pos)
 assert.equal(sets.length,n,pos)
 for(const set of sets){
  assert.equal(named(set,'华栱').length,jumps,pos)
  assert.equal(named(set,'补间直料').length,Number(pos==='gableMiddle'))
  assert.equal(named(set,'云形栱').length,Number(pos==='cloudMiddle'))
  assert.equal(named(set,'令栱').length,1)
  assert.equal(named(set,'瓜子栱').length,Number(jumps===3))
 }
}
assert.equal(posts.filter(o=>o.userData.buried).length,8)
assert.equal(named(root,'回纹栏板').filter(o=>Math.abs(point(o).x)>11.2&&Math.abs(point(o).z)<8.36).length,36)
assert(point(root.getObjectByName('山花下孔')).x>0,'低孔只见于东山')
const stairs=named(root,'踏道')
assert.equal(stairs.length,4)
for(const flight of stairs){
 assert.equal(named(flight,'垂带石').length,2)
 const heights=new Set(named(flight,'踏跺').map(o=>top(o).toFixed(3)))
 assert.equal(heights.size,4,'踏道级数')
}
assert.equal(named(root,'山花瓦头').length,4*14)
assert.equal(named(root,'山花瓦口').length,4*14)
for(const [level,counts] of [['上檐',[74,58]],['下檐',[86,67]]]){
 for(const [i,compass] of [...'南东北西'].entries()){
  const face=root.getObjectByName(level+compass+'面')
  const worn=named(face,'补灰瓦头')
  const n=counts[i%2]
  assert.equal(worn.length,level==='上檐'&&i===0?6:0)
  assert(worn.every(o=>point(o).x<0))
  assert.equal(named(face,'檐口瓦当').length+worn.length,n)
  assert.equal(named(face,'勾头间板瓦').length,n-1)
  for(const [timber,end] of [['圆檐椽','圆椽头'],['方飞椽','方椽头']]){
   const count=named(face,timber).length
   assert(count>n)
   assert.equal(count,named(face,end).length)
  }
  const bells=named(face,'风铎')
  assert.equal(bells.length,2)
  for(const bell of bells){
   for(const key of ['铎纽','铎身','铎舌'])assert.equal(named(bell,key).length,1)
   assert.equal(named(bell,'风招').length,2)
   assert(top(bell.getObjectByName('风招'))<top(bell.getObjectByName('铎舌')))
  }
 }
}
console.log('Eight eave runs, patched ends, rafter caps, gable verges, paired bells and four stairs checked')
// Every open end of a moulding must match its neighbour in world space,
// including the diagonal cuts where the four elevations turn the corner.
const seams=new Map()
for(const part of named(root,'下檐收边')){
 const positions=part.geometry.attributes.position
 for(const start of [0,4]){
  const end=[]
  for(let j=start;j<start+4;j++){
   const p=new T.Vector3().fromBufferAttribute(positions,j).applyMatrix4(part.matrixWorld)
   end.push(p.toArray().map(v=>Math.round(v*10000)).join(','))
  }
  const key=end.sort().join('/')
  seams.set(key,1+(seams.get(key)||0))
 }
}
assert(seams.size>0)
for(const [end,n] of seams)assert.equal(n,2,'下檐收边错位 '+end)
console.log('Bay layout, infill panels, door leaves, balcony and roof mouldings checked')

// The four riders on the gable rakes are separate from the figures on
// the eight eaves. Check the tails at the upper struts in world space.
const figures=[],riders=[],ends=[]
root.traverse(o=>{
 if(o.name==='垂脊骑兽')riders.push(o)
 if(o.name==='东正吻'||o.name==='西正吻')ends.push(o)
 if(o.isMesh&&o.material.userData.tex==='ceramics')figures.push(o)
})
assert.equal(ends.length,2)
// In the local profile used by dragonEnd, y increases downwards. Only the
// western hilt interrupts the sky above the sloping back of the finial.
for(const end of ends){
 const east=end.name==='东正吻'
 assert.equal(point(end).x>0,east)
 const pos=end.geometry.attributes.position
 let hilt=false
 for(let i=0;i<pos.count;i++)if(pos.getX(i)<70&&pos.getY(i)<179)hilt=true
 assert.equal(hilt,!east,end.name+' 背柄')
}
assert.equal(riders.length,4)
assert.equal(figures.length,51+riders.length)
// Read each assembled ridge from the eave tip towards the rider.
for(const high of [true,false]){
 const layer=root.getObjectByName(high?'roof':'skirt')
 const sequence=high?['甲走走走走垂','甲走走走走垂','甲残走走走垂','甲走走走残垂']:
  ['甲走走残垂','走走走垂','甲走走走垂','甲走走走垂']
 for(const [face,expected] of sequence.entries()){
  const figures=[]
  layer.traverse(o=>{if(o.userData.face===face&&o.name!=='套兽')figures.push(o)})
  const actual=figures.sort((a,b)=>a.userData.t-b.userData.t).map(o=>o.name[0]).join('')
  assert.equal(actual,expected,layer.name+' corner '+face)
 }
}
const triangles=pieces=>pieces.reduce((sum,o)=>sum+o.geometry.index.count/3,0)
const rakes=figures.filter(o=>riders.some(r=>r.getObjectById(o.id)))
const cornerCount=triangles(figures)-triangles(rakes)
assert(cornerCount<45648,'檐角兽件超出面数预算')
const struts=props.filter(o=>point(o).y>8).map(o=>new T.Box3().setFromObject(o,true))
const tri=new T.Triangle()
for(const fig of figures){
 const box=new T.Box3().setFromObject(fig,true)
 for(const prop of struts){
  if(!prop.intersectsBox(box))continue
  const {attributes,index}=fig.geometry
  for(let i=0;i<index.count;i+=3){
   tri.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2))
   for(const v of [tri.a,tri.b,tri.c])v.applyMatrix4(fig.matrixWorld)
   assert(!prop.intersectsTriangle(tri),'兽件与撑柱相交')
  }
 }
}
console.log(cornerCount,'corner triangles,',triangles(rakes),'rake triangles, strut clearances checked')
