// Bake the sculpted forms into the five texture projections before reduction.
// Run node src/ceramics-map.mjs [folder containing the full*.jpg originals].
import fs from 'node:fs'
import jpeg from 'jpeg-js'
import * as T from 'three'
import {figure} from './figures.mjs'
import {dragon} from './dragon.mjs'
import {mask} from './mask.mjs'
import {charts,project,unproject,tile,width,padding} from './ceramics-layout.mjs'
import {decorate} from './ceramics-relief.mjs'

const folder=process.argv[2]||'scratch/sources'
const atlas=Buffer.alloc(4*width*width,255)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const mean=c=>.27*c[0]+.55*c[1]+.18*c[2]
// Commons originals in sensor pixels. The later east and earlier west
// profiles give the four intact heads and the worn remaining fragment.
const plates=[
 ['lead',14,3479,487,43,65], ['leadLow',14,3686,1428,41,69],
 ['animal1',14,3402,533,38,41], ['animal2',14,3347,549,29,36],
 ['animal3',14,3274,564,41,40], ['animal4',14,3221,579,31,37],
 ['broken',8,992,270,47,39,true], ['mask',2,3473,530,70,64],
 ['dragon',14,3346,1420,112,92], ['dragon',8,4658,169,168,145],
 ['leadLow',8,588,121,65,98,true], ['animal1',8,711,179,68,67,true],
 ['animal2',8,806,198,49,68,true], ['animal3',8,897,222,57,64,true],
 ['animal1',14,3596,1455,52,51], ['dragon',8,4913,1611,161,135]
]
// Second exposure for the southeast figures, mirrored southwest profiles
// and a low view of the corner beam. Register these to the same local box.
const alternate=new Map([
 [0,[10,3531,604,45,57]], [2,[10,3462,634,34,40]], [3,[10,3409,641,28,37]],
 [4,[10,3340,643,40,41]], [5,[10,3286,649,31,34]], [9,[10,3194,600,92,85]],
 [10,[14,547,488,46,59,true]], [11,[14,628,525,44,42,true]],
 [12,[14,689,537,30,41,true]], [13,[14,748,555,35,42,true]],
 [7,[15,3317,303,86,92]]
])
function read(id,w,h){
 const file=['full'+id,'original'+id,id].map(k=>folder+'/'+k+'.jpg').find(f=>fs.existsSync(f))
 if(!file)throw Error('Missing source photograph full'+id)
 const image=jpeg.decode(fs.readFileSync(file),{useTArray:true,maxMemoryUsageInMB:1200})
 if(image.width!==w||image.height!==h)throw Error('Wrong photograph dimensions for '+file)
 return (x,y)=>{
  const i=4*(y*w+x)
  return [image.data[i],image.data[i+1],image.data[i+2]]
 }
}
function grid(a,w,h,x,y){
 x=clamp(x,0,w-1.0001);y=clamp(y,0,h-1.0001)
 const i=Math.floor(y)*w+Math.floor(x),s=x%1,t=y%1
 return ((1-s)*a[i]+s*a[i+1])*(1-t)+((1-s)*a[i+w]+s*a[i+w+1])*t
}
// Multi-source dilation, also used around the silhouette before mipmapping.
function dilate(inside,w,h){
 const q=new Int32Array(w*h),src=new Int32Array(w*h).fill(-1)
 let end=0
 for(let i=0;i<src.length;i++)if(inside[i])q[end++]=src[i]=i
 if(!end)throw Error('Empty projection')
 for(let i=0;i<end;i++){
  const j=q[i]
  for(const k of [j-1,j+1,j-w,j+w]){
   if(k<0||k>=src.length||src[k]>=0||Math.abs(j%w-k%w)>1)continue
   src[k]=src[j];q[end++]=k
  }
 }
 return src
}
function photograph(sample,n,[id,x,y,w,h,reverse]){
 const luma=new Float32Array(w*h),warm=new Float32Array(w*h)
 let avg=0,total=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const rgb=sample(x+(reverse?w-1-i:i),y+j),[r,,b]=rgb,l=mean(rgb),u=i/w,v=j/h
  if(id===8?l>205:b-r>30||l>(n===8&&v<.5?255:221))continue
  if(l<18||id===2&&(v<.45-.30*u||v>1.19-.59*u))continue
  luma[j*w+i]=l;warm[j*w+i]=clamp(r-b,-16,23)
  avg+=l;total++
 }
 avg/=total
 const idx=dilate(luma,w,h)
 for(let j=0;j<idx.length;j++){luma[j]=luma[idx[j]];warm[j]=warm[idx[j]]}
 // Diffuse only beyond the original profile. The paint itself stays crisp.
 for(let k=0;k<8;k++)for(let i=w+1;i<idx.length-w-1;i++)if(idx[i]!==i)
  luma[i]=.25*(luma[i-1]+luma[i+1]+luma[i-w]+luma[i+w])
 return (u,v)=>{
  const a=u*(w-1),b=v*(h-1)
  const l=grid(luma,w,h,a,b)
  const low=.25*(grid(luma,w,h,a+2,b)+grid(luma,w,h,a-2,b)+grid(luma,w,h,a,b-2)+grid(luma,w,h,a,b+2))
  return [clamp(.52*(l-avg)+.51*(l-low),-46,52),grid(warm,w,h,a,b)*.34]
 }
}
// A short, continuous patch of weathered clay from the raised ridge band.
// Separate the pits and worn highlights from the broad direction of sunlight.
function grainSource(photo){
 const w=144,h=22,a=new Float32Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=3120+i,y=1467+Math.round(i*.074)+j
  const l=(u,v)=>mean(photo(x+u,y+v))
  a[j*w+i]=clamp((l(0,0)-.25*(l(-2,0)+l(2,0)+l(0,-2)+l(0,2)))/39,-2.4,2.4)
 }
 const reflect=(q,t)=>Math.abs(Math.abs(q)%(2*t)-t)
 return (x,y)=>grid(a,w,h,reflect(x,w-1),reflect(y,h-1))
}
const refs=[],other=[]
let grain
for(const [id,w,h] of [[14,4032,3024],[8,5870,3602],[2,4000,3000],[10,4288,2848],[15,4000,3000]]){
 const sample=read(id,w,h)
 for(let i=0;i<plates.length;i++)if(plates[i][1]===id)refs[i]=photograph(sample,i,plates[i].slice(1))
 for(const [n,box] of alternate)if(box[0]===id)other[n]=photograph(sample,n,box)
 if(id===14)grain=grainSource(sample)
}

// Software orthographic rasterizer. Keep the depth and original vertex
// pigment of the first visible triangle, even for the backs and undersides.
function raster(geo,k,w,h){
 const p=geo.attributes.position,c=geo.attributes.color,ids=geo.index.array
 const coords=[],depth=new Float32Array(w*h).fill(-2),tone=new Float32Array(w*h)
 geo.computeBoundingBox()
 const b=geo.boundingBox,span=b.getSize(new T.Vector3()),v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).sub(b.min).divide(span)
  const [s,t,d]=project(k,v.x,v.y,v.z)
  coords.push([padding+s*(w-2*padding-1),padding+t*(h-2*padding-1),d,c.getX(i)])
 }
 for(let i=0;i<ids.length;i+=3){
  const [x,y,z,l]=coords[ids[i]],[u,v,t,m]=coords[ids[i+1]],[a,b,d,r]=coords[ids[i+2]]
  const det=(u-x)*(b-y)-(v-y)*(a-x)
  if(Math.abs(det)<1e-7)continue
  const lft=Math.ceil(Math.min(x,u,a)),right=Math.max(x,u,a),bottom=Math.max(y,v,b)
  for(let j=Math.ceil(Math.min(y,v,b));j<=bottom;j++)for(let p=lft;p<=right;p++){
   const s=((p-x)*(b-y)-(j-y)*(a-x))/det,q=((j-y)*(u-x)-(p-x)*(v-y))/det
   if(s<0||q<0||s+q>1)continue
   const val=z+s*(t-z)+q*(d-z),at=j*w+p
   if(val<=depth[at])continue
   depth[at]=val;tone[at]=l+s*(m-l)+q*(r-l)
  }
 }
 const near=dilate(tone,w,h)
 // Paired samples cancel a planar slope and preserve the rim on a ridge.
 const offsets=[2,w*2,4+w*4,4-w*4,9,9*w]
 const relief=i=>{
  let r=0
  for(let j=0;j<offsets.length;j++){
   const a=i-offsets[j],b=i+offsets[j]
   const h=depth[i],l=tone[a]?depth[a]:h,z=tone[b]?depth[b]:h
   r+=clamp((h-(l+z)*.5)*(j<2?92:j<4?41:21),-1,1)
  }
  return 6*r+clamp((tone[i]-.88)*76,-42,9)
 }
 return {depth,near,relief}
}
function bake(n,k,geo){
 const [left,top,w,h]=charts[k],{depth,near,relief}=raster(geo,k,w,h)
 const [kind]=plates[n],front=kind.startsWith('lead'),drake=kind==='dragon',head=kind==='mask'
 const base=drake?81:head?109:front?82:74
 const images=refs[n]
 const data=new Uint8ClampedArray(w*h*3)
 for(let i=0;i<w*h;i++){
  if(near[i]!==i)continue
  const u=(i%w-padding)/(w-2*padding-1),v=(Math.floor(i/w)-padding)/(h-2*padding-1)
  const [x,y,z]=unproject(k,u,v,depth[i])
  const axis=front?x:z
  const [a1,c1]=images(axis,1-y)
  const [a2,c2]=other[n]?.(axis,1-y)??[a1,c1]
  const mix=k===(front?1:0)?.30:.62
  const l=a1+mix*(a2-a1),c=c1+mix*(c2-c1)
  const a=(z+.46*x)*201+n*19,b=(y+.53*x)*184-n*9
  const r=grain(.093*a,.073*b),s=grain(.125*b,.088*a)
  const pore=grain(2*a+.21*b+r,b*2.14-s)+.64*grain(a-.48*b,1.2*b+2.4*a+r)
  const stain=grain(a*.27+s,b*.31+r)+.65*grain(.27*b-.1*a,.28*a+r)
  const worn=grain(a*.109,b*.152)+stain*.51+pore*.23
  const [detail,chalk]=decorate(kind,n,x,y,z,worn)
  const highlights=clamp((worn-1.24)*.78)*clamp((y+.15)*1.8)
  const warmth=clamp(c+stain*1.8+pore*.85-(head?1:7),-13,9)
  const edge=relief(i)
  const value=base+(k===(front?1:0)?.96:.68)*l+edge+detail+6*pore+6*stain+29*highlights
  const shade=value*(1-chalk)+chalk*(199+edge*.63+7*pore+11*stain+detail*.58)
  const at=i*3
  const red=kind==='broken'?32:0
  data[at]=shade+warmth+red
  data[at+1]=shade+2
  data[at+2]=shade-warmth*.75+(head?4:10)-red*.5
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=near[j*w+i]*3,b=4*(((n>>2)*tile+top+j)*width+(n%4)*tile+left+i)
  const distance=Math.abs(i-near[j*w+i]%w)+Math.abs(j-Math.floor(near[j*w+i]/w))
  const fade=clamp((distance-10)/14)
  for(let c=0;c<3;c++)atlas[b+c]=Math.round((1-fade)*data[a+c]+fade*base)
 }
}
for(const [n,[kind]] of plates.entries()){
 const piece=kind==='dragon'?dragon(n===9):kind==='mask'?mask():figure(kind)
 piece.traverse(m=>{if(m.isMesh)for(let k=0;k<charts.length;k++)bake(n,k,m.geometry)})
}
fs.writeFileSync('assets/field/ceramics.jpg',jpeg.encode({width,height:width,data:atlas},84).data)
