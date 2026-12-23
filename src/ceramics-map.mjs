// Bake photographic colour and physical surface response on the final shell.
// Run node src/ceramics-map.mjs [folder containing the full*.jpg originals].
import fs from 'node:fs'
import jpeg from 'jpeg-js'
import {shape,tile,width} from './ceramics-layout.mjs'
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

// Microrelief is separate from photographic highlights. R = height for the
// viewer, G = glTF roughness, B = zero metalness. One texel per 2×2 dye samples.
const surface=Buffer.alloc(width*width,255)
function bake(index,kind){
 const {geo,field}=shape(kind,index===9),{position,normal,uv}=geo.attributes,ids=geo.index.array
 const {geom,value,scale,offset,tones}=field
 const lo=geom.boundingBox.min.toArray(),hi=geom.boundingBox.max.toArray()
 const front=kind.startsWith('lead'),drake=kind==='dragon',head=kind==='mask'
 const base=drake?82:head?109:front?86:77
 const image=refs[index],alt=other[index]
 const texels=new Uint8ClampedArray(tile*tile*5),covered=new Uint8Array(tile*tile)
 const vertex=i=>{
  const p=position.array.slice(i*3,i*3+3)
  return [uv.getX(i)*tile-.5,uv.getY(i)*tile-.5,
   ...p.map((a,k)=>(a-lo[k])/(hi[k]-lo[k])),...p.map((a,k)=>(a-offset[k])/scale[k]),
   normal.getX(i),normal.getY(i),normal.getZ(i)]
 }
 const vertices=Array.from({length:position.count},(_,i)=>vertex(i))
 function paint(at,x,y,z,X,Y,Z,nx,ny,nz){
  const len=1/Math.hypot(nx,ny,nz)
  nx*=len;ny*=len;nz*=len
  const axis=front?x:z,side=front?nz*nz:nx*nx
  const [l0,c0]=image(axis,1-y)
  const [l1,c1]=alt?.(axis,1-y)??[l0,c0]
  const mix=.62-.35*side
  const l=l0+mix*(l1-l0),c=c0+mix*(c1-c0)
  // Sample the clay in local space. The same point on either bank of a UV
  // seam sees the same photograph, mineral marks, relief and glaze colour.
  const a=(z+.46*x)*201+index*19,b=(y+.53*x)*184-index*9
  const r=grain(.093*a,.073*b),s=grain(.125*b,.088*a)
  const pore=grain(1.41*a+.21*b+r,b*1.57-s)+.64*grain(a-.48*b,1.2*b+2.4*a+r)
  const stain=grain(a*.27+s,b*.31+r)+.65*grain(.27*b-.1*a,.28*a+r)
  const worn=grain(a*.109,b*.152)+stain*.51+pore*.23
  const [detail,white]=decorate(kind,index,x,y,z,worn)
  const chalk=clamp(white)
  const high=clamp((worn-1.24)*.78)*clamp((y+.15)*1.8)
  // Integrate over a narrow band normal to the skin. Sculpted edges vary
  // with light independently of stains and the white coat of the rider.
  const sample=d=>value(X+d*nx,Y+d*ny,Z+d*nz)
  const height=sample(0)+sample(1.8)+sample(-1.8)+sample(3.6)+sample(-3.6)-2.5
  const pigment=value(X,Y,Z,tones)
  const fissure=clamp(2*sample(0)-sample(-2)-sample(2),-.6,.6)
  const edge=17*height+52*fissure-142*pigment
  const warmth=clamp(c+stain*1.8+pore*.85-(head?2:5),-12,9)
  const gray=base+(.66+.25*side)*l+edge+.97*detail+5*pore+6*stain+28*high
  const shade=gray*(1-chalk)+chalk*(197+edge*.63+7*pore+10*stain+detail*.91)
  const red=kind==='broken'?25:0
  texels[at]=shade+warmth+red
  texels[at+1]=shade+2
  texels[at+2]=shade-warmth*.75+(head?4:8)-red*.5
  texels[at+3]=128+height*53+detail*1.18+fissure*44+11*pore
  texels[at+4]=162+chalk*45+stain*8+high*26+12*pore
 }
 for(let i=0;i<ids.length;i+=3){
  const a=vertices[ids[i]],b=vertices[ids[i+1]],c=vertices[ids[i+2]]
  const l=Math.ceil(Math.min(a[0],b[0],c[0])),r=Math.max(a[0],b[0],c[0])
  const top=Math.ceil(Math.min(a[1],b[1],c[1])),bottom=Math.max(a[1],b[1],c[1])
  const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],det=u*t-v*s
  if(det<=0)throw Error('Fold in '+kind+' atlas')
  for(let j=top;j<=bottom;j++)for(let k=l;k<=r;k++){
   const f=((k-a[0])*t-(j-a[1])*s)/det,g=((j-a[1])*u-(k-a[0])*v)/det
   if(f<0||g<0||f+g>1)continue
   const at=j*tile+k
   covered[at]=1
   const m=i=>a[i]+(b[i]-a[i])*f+(c[i]-a[i])*g
   paint(at*5,m(2),m(3),m(4),m(5),m(6),m(7),m(8),m(9),m(10))
  }
 }
 const near=dilate(covered,tile,tile)
 for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
  const i=y*tile+x,j=near[i],a=j*5
  const X=(index%4)*tile+x,Y=(index>>2)*tile+y,b=4*(Y*width+X)
  const distance=Math.abs(x-j%tile)+Math.abs(y-Math.floor(j/tile))
  const fade=clamp((distance-5)/8)
  for(let c=0;c<3;c++)atlas[b+c]=Math.round((1-fade)*texels[a+c]+fade*base)
  if(!(x%2||y%2)){
   const h=Y*width+2*X
   for(let k=0;k<2;k++){
    const avg=(texels[a+3+k]+texels[near[i+1]*5+3+k]+texels[near[i+tile]*5+3+k]+texels[near[i+tile+1]*5+3+k])*.25
    surface[h+k]=Math.round(avg+(k?170-avg:128-avg)*fade)
   }
   surface[h+2]=0
  }
 }
}
for(const [n,[kind]] of plates.entries())bake(n,kind)
fs.writeFileSync('assets/field/ceramics.jpg',jpeg.encode({width,height:width,data:atlas},82).data)
fs.writeFileSync('assets/field/ceramics-surface.jpg',jpeg.encode({width:width/2,height:width/2,data:surface},73).data)
