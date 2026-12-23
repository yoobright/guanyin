// Fuse the clay before reducing it. All work here is offline. The viewer
// receives an indexed shell with continuous normals, including at UV cuts.
import * as T from 'three'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
await simplify.ready

// Cardinal splines across stations, including the varying section radii.
// Clamp the radius to the adjacent keys so small returns cannot invert.
export function stations(keys,steps,radius=3){
 const out=[]
 for(let i=0;i<keys.length-1;i++){
  const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)]
  out.push(b)
  for(let j=1;j<steps;j++){
   const t=j/steps
   out.push(b.map((v,k)=>{
    const dv=c[k]-v
    const x=v+t*t*(3-2*t)*dv+.5*t*(1-t)*((1-t)*(c[k]-a[k])-t*(d[k]-v))
    return k<radius?x:Math.min(Math.max(v,c[k]),Math.max(Math.min(v,c[k]),x))
   }))
  }
 }
 out.push(keys.at(-1))
 return out
}

// Accumulate signed crossings of closed rings on three orthogonal grids.
// Each vote counts occupied volume once, even where several strokes meet.
function fill(pos,ids,shape){
 const [w,h,d]=shape,stride=[1,w,w*h],field=new Float32Array(w*h*d)
 const delta=new Int16Array(field.length)
 // Orient the disconnected source strokes independently.
 const parent=Int32Array.from({length:pos.length/3},(_,i)=>i)
 function find(i){
  while(i!==parent[i])i=parent[i]=parent[parent[i]]
  return i
 }
 for(let i=0;i<ids.length;i+=3){
  const a=find(ids[i])
  parent[find(ids[i+1])]=parent[find(ids[i+2])]=a
 }
 const vol=new Float64Array(parent.length)
 for(let i=0;i<ids.length;i+=3){
  const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2]
  vol[find(ids[i])]+=pos[a]*((pos[b+1]-pos[a+1])*(pos[c+2]-pos[a+2])-(pos[b+2]-pos[a+2])*(pos[c+1]-pos[a+1]))
 }
 for(let k=0;k<3;k++){
  const x=(k+1)%3,y=(k+2)%3,s=stride[k]
  delta.fill(0)
  for(let i=0;i<ids.length;i+=3){
   const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2]
   const u=pos[a+x],v=pos[a+y],z=pos[a+k]
   const bx=pos[b+x]-u,by=pos[b+y]-v,cx=pos[c+x]-u,cy=pos[c+y]-v
   const det=bx*cy-by*cx
   if(Math.abs(det)<1e-10)continue
   const l=Math.ceil(u+Math.min(0,bx,cx)),r=u+Math.max(0,bx,cx)
   const t=Math.ceil(v+Math.min(0,by,cy)),bottom=v+Math.max(0,by,cy)
   const sign=det*vol[find(ids[i])]<0?1:-1
   for(let q=t;q<=bottom;q++)for(let p=l;p<=r;p++){
    const f=((p-u)*cy-(q-v)*cx)/det,g=((q-v)*bx-(p-u)*by)/det
    if(f<0||g<0||f+g>1)continue
    const at=Math.ceil(z+f*(pos[b+k]-z)+g*(pos[c+k]-z))
    delta[q*stride[y]+p*stride[x]+at*s]+=sign
   }
  }
  for(let j=0;j<shape[y];j++)for(let i=0;i<shape[x];i++){
   let p=i*stride[x]+j*stride[y],depth=0
   for(let a=0;a<shape[k];a++,p+=s){
    depth+=delta[p]
    if(depth>0)field[p]++
   }
  }
 }
 for(let i=0;i<field.length;i++)field[i]=field[i]>1?1:0
 return field
}

// Compact binomial filter rounds the clay joints while keeping open mouths,
// undercuts, pierced tails and the triangular spaces beneath crouching legs.
function blur(field,strides,passes){
 let a=field,b=new Float32Array(a.length)
 for(let k=0;k<passes;k++)for(const s of strides){
  for(let i=s;i<a.length-s;i++)b[i]=(a[i-s]+2*a[i]+a[i+s])*.25
  const tmp=b;b=a;a=tmp
 }
 return a
}

// Surface nets. A vertex is the centroid of the edge crossings of one cell.
// Each crossed grid edge contributes one oriented quad.
function contour(field,shape,stride,level){
 const [w,h,d]=shape,layer=w*h
 const vertices=[],indices=[],lookup=new Int32Array(field.length)
 const edges=[]
 for(let i=0;i<8;i++)for(let j=0;j<3;j++)if(!(i&(1<<j))){
  const x=i&1,y=i>>1&1,z=i>>2
  edges.push([x+y*w+z*layer,x,y,z,j])
 }
 for(let z=1;z<d-2;z++)for(let y=1;y<h-2;y++)for(let x=1,i=z*layer+y*w+1;x<w-2;x++,i++){
  const solid=field[i]>level
  if(solid===(field[i+1]>level)&&solid===(field[i+w]>level)&&solid===(field[i+w+1]>level)&&
    solid===(field[i+layer]>level)&&solid===(field[i+layer+1]>level)&&
    solid===(field[i+layer+w]>level)&&solid===(field[i+layer+w+1]>level))continue
  let X=0,Y=0,Z=0,n=0
  for(const [off,u,v,t,k] of edges){
   const a=field[i+off],b=field[i+off+stride[k]]
   if((a>level)===(b>level))continue
   const r=(level-a)/(b-a)
   X+=u+(k===0?r:0);Y+=v+(k===1?r:0);Z+=t+(k===2?r:0);n++
  }
  const a=lookup[i]=vertices.length/3
  vertices.push(x+X/n,y+Y/n,z+Z/n)
  for(let k=0;k<3;k++){
   if(solid===(field[i+stride[k]]>level))continue
   const s=stride[(k+(solid?1:2))%3],t=stride[(k+(solid?2:1))%3]
   const b=lookup[i-s],c=lookup[i-s-t],d=lookup[i-t]
   indices.push(a,b,c,a,c,d)
  }
 }
 return [Float32Array.from(vertices),Uint32Array.from(indices)]
}

// Retain only the connected exterior. Tiny closed pockets in the modelled
// slip must not consume the triangle budget intended for the silhouette.
function shell(points,ids){
 const group=Int32Array.from({length:points.length/3},(_,i)=>i)
 function root(a){
  while(a!==group[a])a=group[a]=group[group[a]]
  return a
 }
 for(let i=0;i<ids.length;i+=3){
  const a=root(ids[i])
  group[root(ids[i+1])]=group[root(ids[i+2])]=a
 }
 const count=new Int32Array(group.length)
 let main=0
 for(const i of ids){
  const a=root(i)
  if(++count[a]>count[main])main=a
 }
 const selected=ids.filter(i=>root(i)===main)
 const [map,n]=simplify.compactMesh(selected),pos=new Float32Array(n*3)
 for(let i=0;i<map.length;i++)if(map[i]<n){
  for(let k=0;k<3;k++)pos[3*map[i]+k]=points[3*i+k]
 }
 return [pos,selected]
}

export function fire(source,{resolution=144,target=1200,passes=4,level=.47,weight=.72}={}){
 source.computeBoundingBox()
 const box=source.boundingBox,span=box.getSize(new T.Vector3()).toArray()
 const unit=Math.max(...span)/resolution
 const origin=box.min.toArray().map((a,k)=>a-unit*(8.371+k*.103))
 const shape=span.map(s=>Math.ceil(s/unit)+17)
 const stride=[1,shape[0],shape[0]*shape[1]]
 const raw=Float64Array.from(source.attributes.position.array,(v,k)=>(v-origin[k%3])/unit)
 const density=blur(fill(raw,source.index.array,shape),stride,passes)
 const [w,h,d]=shape
 // Transfer the dark recesses of the original carving to the fired surface.
 // Each sample fades into the body, so there are no sharp colour triangles.
 const tones=new Float32Array(density.length),colors=source.attributes.color
 for(let i=0;i<colors.count;i++){
  const tone=.9-colors.getX(i)
  if(Math.abs(tone)<.09)continue
  const x=raw[3*i],y=raw[3*i+1],z=raw[3*i+2]
  for(let k=Math.floor(z)-3;k<=z+4;k++)for(let j=Math.floor(y)-3;j<=y+4;j++)for(let l=Math.floor(x)-3;l<=x+4;l++){
   const q=((l-x)**2+(j-y)**2+(k-z)**2)/16
   if(q>1)continue
   const a=l+w*(j+h*k),b=tone*(1-q)**2
   if(Math.abs(b)>Math.abs(tones[a]))tones[a]=b
  }
 }
 function value(x,y,z,grid=density){
  if(x<0||y<0||z<0||x>=w-1||y>=h-1||z>=d-1)return 0
  const i=(x|0)+w*((y|0)+h*(z|0)),u=x%1,v=y%1,t=z%1
  const row=i=>grid[i]+(grid[i+1]-grid[i])*u
  return ((1-v)*row(i)+v*row(i+w))*(1-t)+((1-v)*row(i+w*h)+v*row(i+w*h+w))*t
 }
 function gradient(x,y,z,r=1){
  return new T.Vector3(value(x-r,y,z)-value(x+r,y,z),value(x,y-r,z)-value(x,y+r,z),
    value(x,y,z-r)-value(x,y,z+r)).normalize()
 }
 const [fine,index]=shell(...contour(density,shape,stride,level))
 const attr=new Float32Array(fine.length)
 for(let i=0;i<fine.length;i+=3)gradient(fine[i],fine[i+1],fine[i+2]).toArray(attr,i)
 const [low]=simplify.simplifyWithAttributes(index,fine,3,attr,3,[weight,weight,weight],null,
    target*3,8,['ErrorAbsolute'])
 const [pos,ids]=shell(fine,low)
 const p=Array.from({length:pos.length/3},(_,i)=>new T.Vector3().fromArray(pos,3*i))
 const neighbours=p.map(()=>new Set())
 for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
  const a=ids[i+j],b=ids[i+(j+1)%3]
  neighbours[a].add(b);neighbours[b].add(a)
 }
 // Tangential relaxation keeps the reduced rings regular. Reproject onto
 // the smooth field instead of moving features towards the centre.
 for(let pass=0;pass<4;pass++){
  const next=p.map((v,i)=>{
   const q=new T.Vector3()
   for(const j of neighbours[i])q.add(p[j])
   q.divideScalar(neighbours[i].size).sub(v)
   const n=gradient(v.x,v.y,v.z)
   q.addScaledVector(n,-q.dot(n)).multiplyScalar(.31).add(v)
   return q.addScaledVector(n,(value(q.x,q.y,q.z)-level)*2.9)
  })
  p.splice(0,p.length,...next)
 }
 const geom=new T.BufferGeometry()
 for(let i=0;i<p.length;i++)p[i].toArray(pos,i*3)
 geom.setAttribute('position',new T.BufferAttribute(pos,3))
 geom.setIndex(new T.BufferAttribute(ids,1))
 geom.computeBoundingBox()
 // Match all six measured extremities, especially the seated foot plane.
 const lo=geom.boundingBox.min.toArray(),size=geom.boundingBox.getSize(new T.Vector3()).toArray()
 const scale=span.map((a,i)=>a/size[i]),offset=box.min.toArray().map((a,i)=>a-lo[i]*scale[i])
 for(let i=0;i<pos.length;i++)pos[i]=pos[i]*scale[i%3]+offset[i%3]
 geom.computeBoundingBox()
 geom.computeVertexNormals()
 const normal=geom.attributes.normal
 const color=new Float32Array(pos.length).fill(1)
 for(let i=0;i<p.length;i++){
  const v=p[i],n=gradient(v.x,v.y,v.z,1.8)
  const b=new T.Vector3().fromBufferAttribute(normal,i)
  if(n.dot(b)>.15)b.lerp(n,.61).normalize()
  b.toArray(normal.array,3*i)
  color.fill(1-.68*value(v.x,v.y,v.z,tones),3*i,3*i+3)
 }
 geom.setAttribute('color',new T.BufferAttribute(color,3))
 // At very tight folds the smooth normal must remain on the outer side
 // of every incident face. Apply small corrections before cutting the UVs.
 const face=new T.Triangle(),n=new T.Vector3(),v=new T.Vector3()
 for(let pass=0;pass<8;pass++)for(let j=0;j<ids.length;j+=3){
  face.set(p[ids[j]],p[ids[j+1]],p[ids[j+2]]).getNormal(n)
  for(let k=j;k<j+3;k++){
   v.fromBufferAttribute(normal,ids[k])
   const s=v.dot(n)
   if(s<.10)v.addScaledVector(n,.10-s).normalize().toArray(normal.array,3*ids[k])
  }
 }
 return {geom,value,scale,offset,tones}
}
