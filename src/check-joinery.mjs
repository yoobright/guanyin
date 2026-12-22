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

// The four riders on the gable rakes are separate from the figures on
// the eight eaves. Check the tails at the upper struts in world space.
const figures=[],riders=[],ends=[]
root.traverse(o=>{
 if(o.name==='垂脊骑兽')riders.push(o)
 if(o.name==='东正吻'||o.name==='西正吻')ends.push(o)
 if(o.isMesh&&o.material.userData.tex==='ceramics')figures.push(o)
})
assert.equal(ends.length,2)
assert.equal(riders.length,4)
assert.equal(figures.length,52+riders.length)
const triangles=pieces=>pieces.reduce((sum,o)=>sum+o.geometry.index.count/3,0)
const rakes=figures.filter(o=>riders.some(r=>r.getObjectById(o.id)))
const cornerCount=triangles(figures)-triangles(rakes)
assert(cornerCount<50000,'檐角兽件超出面数预算')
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
