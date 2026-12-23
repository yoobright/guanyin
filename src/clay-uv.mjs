// Local unwrap for a single ceramic figure, with an eight-pixel gutter on
// a 768px tile. All decisions use the final, welded mesh in object space.
import * as T from 'three'

const size=768,gap=8
const side=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)
// Triangles are CCW in the chart. Touching along a shared edge is fine.
const apart=(a,b)=>a.some((p,i)=>b.every(q=>side(p,a[(i+1)%3],q)<=1e-14))

function islands(geo){
 const pos=geo.getAttribute('position'),ids=geo.index.array
 const points=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i))
 const edges=new Map(),faces=[],charts=[]
 for(let i=0;i<ids.length;i+=3){
  const v=[ids[i],ids[i+1],ids[i+2]],t=new T.Triangle(...v.map(j=>points[j]))
  const f={i,v,n:t.getNormal(new T.Vector3()),area:t.getArea(),near:[]}
  faces.push(f)
  v.forEach((a,k)=>{
   const b=v[(k+1)%3],key=Math.min(a,b)*points.length+Math.max(a,b)
   const other=edges.get(key)
   if(other){f.near.push(other);other.near.push(f)}
   else edges.set(key,f)
  })
 }
 // Flood from large faces. Constrain the whole chart to a cone, so that
 // winding and local scale are stable even on a tight curl or a pierced tail.
 for(const seed of faces.sort((a,b)=>b.area-a.area)){
  if(seed.used)continue
  const n=seed.n.clone()
  for(const f of seed.near)if(!f.used&&f.n.dot(seed.n)>.55)n.addScaledVector(f.n,.5)
  n.normalize()
  const u=new T.Vector3().crossVectors(n,Math.abs(n.x)<.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(n,u)
  const queue=new Set([seed]),uv=new Map(),tris=[],group=[]
  for(const f of queue){
   if(f.used||f.n.dot(n)<.51)continue
   const tri=f.v.map(i=>uv.get(i)??new T.Vector2(points[i].dot(u),points[i].dot(v)))
   if(tris.some(t=>!apart(t,tri)&&!apart(tri,t)))continue
   f.used=true
   f.v.forEach((i,j)=>uv.set(i,tri[j]))
   group.push(f);tris.push(tri)
   for(const other of f.near)if(!other.used&&f.n.dot(other.n)>.35)queue.add(other)
  }
  if(!group.length)throw Error('Invalid ceramic triangle '+seed.i/3)
  // Align a long limb or whisker with the tile rather than its diagonal.
  let best=Infinity,rect
  for(let i=0;i<18;i++){
   const a=i*Math.PI/36,c=Math.cos(a),s=Math.sin(a)
   let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity
   for(const p of uv.values()){
    const X=c*p.x-s*p.y,Y=s*p.x+c*p.y
    x=Math.min(x,X);y=Math.min(y,Y);r=Math.max(r,X);b=Math.max(b,Y)
   }
   if((r-x)*(b-y)<best){best=(r-x)*(b-y);rect={x,y,w:r-x,h:b-y,c,s}}
  }
  const {x,y,w,h,c,s}=rect
  for(const p of uv.values())p.set(c*p.x-s*p.y-x,s*p.x+c*p.y-y)
  charts.push({group,uv,w,h})
 }
 return charts.sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h))
}

// A discrete skyline leaves no room for overlapping boxes. Try both
// orientations and keep the lowest possible top at each placement.
function pack(charts,scale){
 const limit=size-gap,sky=new Uint16Array(limit),layout=[]
 for(const chart of charts){
  let fit,top=Infinity
  for(const turn of [false,true]){
   const w=Math.ceil(scale*(turn?chart.h:chart.w))+gap
   const h=Math.ceil(scale*(turn?chart.w:chart.h))+gap
   for(let x=0;x+w<=limit;x++){
    let y=0
    for(let j=x;j<x+w;j++){
     y=Math.max(y,sky[j])
     if(y+h>=top){x=j;break}
    }
    if(y+h<top){top=y+h;fit={x,y,w,turn}}
   }
  }
  if(top>limit)return
  sky.fill(top,fit.x,fit.x+fit.w)
  layout.push(fit)
 }
 return layout
}

// The exporter stores the 4×4 atlas at 1/8192, i.e. 2048 steps per
// tile. Snap before baking. Shift the sampling origin by a fraction of
// a texel if rounding would fold a narrow triangle over its neighbour.
function snap({group,uv,h},{x,y,turn},scale){
 const phases=[0,.5,-.5,.25,-.25]
 for(const dx of phases)for(const dy of phases){
  const grid=new Map(),tris=[]
  const quantize=t=>Math.round(t)/2048
  for(const [i,p] of uv){
   const a=turn?h-p.y:p.x,b=turn?p.x:p.y
   grid.set(i,new T.Vector2(quantize((x+gap+scale*a)*2048/size+dx),quantize((y+gap+scale*b)*2048/size+dy)))
  }
  for(const f of group){
   const tri=f.v.map(i=>grid.get(i))
   if(side(...tri)<=0||tris.some(t=>!apart(t,tri)&&!apart(tri,t)))break
   tris.push(tri)
  }
  if(tris.length===group.length)return grid
 }
 throw Error('Ceramic chart cannot be quantized')
}

export function clayUV(geometry){
 const charts=islands(geometry)
 let lo=0,hi=size/Math.sqrt(charts.reduce((a,t)=>a+t.w*t.h,0)),layout
 for(let i=0;i<12;i++){
  const scale=(lo+hi)/2,candidate=pack(charts,scale)
  if(candidate){lo=scale;layout=candidate}
  else hi=scale
 }
 if(!layout)throw Error('Ceramic UV tile exhausted')
 const out=new T.BufferGeometry(),uv=[],order=[],ids=new Array(geometry.index.count)
 charts.forEach((chart,j)=>{
  const local=snap(chart,layout[j],lo)
  for(const [i,p] of local){
   uv.push(p.x,p.y)
   local.set(i,order.length);order.push(i)
  }
  for(const f of chart.group)f.v.forEach((i,k)=>ids[f.i+k]=local.get(i))
 })
 for(const [name,a] of Object.entries(geometry.attributes)){
  const values=new a.array.constructor(order.length*a.itemSize)
  const copy=new T.BufferAttribute(values,a.itemSize,a.normalized)
  order.forEach((i,j)=>copy.copyAt(j,a,i))
  out.setAttribute(name,copy)
 }
 out.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 out.setIndex(ids)
 return out
}
