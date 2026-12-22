// Upper south-eave timber, from Patrick20242023, CC BY 4.0.
// https://commons.wikimedia.org/wiki/File:独乐寺观音阁“观音之阁”匾.jpg
// Source pixels are the 1702 x 1276 original. Optional argument: source directory.
// The sixteen rectangles are fitted to visible faces. Faded lines and losses
// in the paint are approximated from the published eave views, not measured.
// Details checked against https://elkeid-me.github.io/posts/du-le-si
import fs from 'node:fs'
import path from 'node:path'
import jpeg from 'jpeg-js'
import {jointRect,atlasSize as side,pad} from './joint-uv.mjs'

const directory=process.argv[2]||'scratch/sources'
const source=path.join(directory,fs.existsSync(path.join(directory,'full9.jpg'))?'full9.jpg':'9.jpg')
const photo=jpeg.decode(fs.readFileSync(source),{useTArray:true})
if(photo.width!==1702||photo.height!==1276)throw Error('Expected full9.jpg at 1702 × 1276')
const pixels=Buffer.alloc(4*side*side,255)
const clamp=(t,hi=1)=>Math.max(0,Math.min(hi,t))

// Corners are upper left, upper right, lower right, lower left in texture
// space. Opposite tips are oriented alike, with the cut end at u=0.
// RGB values are estimated sRGB mid-tones after removing uneven illumination.
// For a roll, the final number controls the bowed lower edge in image pixels.
const tiles=[
 // Blue residue on blocks at either side of the high plaque.
 [[1303,592,1375,592,1366,628,1316,627],[131,134,159]],
 [[1531,594,1606,592,1597,629,1540,629],[143,144,162]],
 [[1317,367,1392,368,1381,408,1328,404],[155,149,151]],
 [[30,363,108,361,99,400,44,400],[149,163,165]],
 // Yellow and olive bands on the curved transverse arms.
 [[43,407,134,405,133,463,46,442],[186,157,106],16],
 [[1610,421,1518,419,1519,472,1610,453],[178,150,100],14],
 [[74,625,147,625,144,674,79,656],[159,143,102],11],
 [[1593,637,1496,638,1495,691,1591,665],[134,147,126],15],
 // Exposed vertical grain, weathered tips and patches of lost pigment.
 [[187,727,225,724,227,804,188,798],[160,130,95]],
 [[1438,728,1478,728,1475,820,1433,819],[152,120,84]],
 [[154,372,197,376,199,449,155,451],[206,182,136]],
 [[189,848,230,849,231,944,191,940],[173,149,109]],
 // Narrow strips of red, green and ochre along horizontal timbers.
 [[252,800,397,803,398,822,252,821],[146,98,71]],
 [[1090,82,1227,82,1227,99,1090,99],[158,123,86]],
 [[12,826,168,828,167,854,12,851],[151,134,97]],
 [[1164,1042,1326,1045,1326,1115,1164,1114],[162,125,84]]
]

// Catmull–Rom interpolation preserves the mottled edges of the paint.
function weights(x){
 const a=x*x,b=a*x
 return [-.5*x+a-.5*b,1-2.5*a+1.5*b,.5*x+2*a-1.5*b,.5*(b-a)]
}
function sample(x,y){
 const u=Math.floor(x),v=Math.floor(y),wx=weights(x-u),wy=weights(y-v)
 const rgb=[0,0,0]
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const k=4*((v+j-1)*photo.width+u+i-1),w=wx[i]*wy[j]
  for(let c=0;c<3;c++)rgb[c]+=photo.data[k+c]*w
 }
 return rgb
}
function project(q,curve,s,t){
 const [a,b,c,d,e,f,g,h]=q
 const x=a*(1-s)*(1-t)+c*s*(1-t)+e*s*t+g*(1-s)*t
 const y=b*(1-s)*(1-t)+d*s*(1-t)+f*s*t+h*(1-s)*t+curve*t*s*(1-s)*(2-s)*2
 return sample(x,y)
}

const lum=(r,g,b)=>.24*r+.64*g+.12*b
const mix=(a,b,k)=>a+(b-a)*k
const fold=(v,n)=>Math.abs(v%(2*n)-n)
// High frequency material comes from the same facade. The lintel gives
// long fibres and the flaking patch above it supplies broken pigment edges.
const grey=new Float32Array(photo.width*photo.height)
for(let i=0;i<grey.length;i++)grey[i]=lum(photo.data[i*4],photo.data[i*4+1],photo.data[i*4+2])
function residual(x,y,rx,ry){
 const i=x+y*photo.width,step=ry*photo.width
 return grey[i]-.25*(grey[i+rx]+grey[i-rx]+grey[i+step]+grey[i-step])
}
function blur(src,w,h,rx,ry){
 const dst=new Float32Array(w*h),tmp=new Float32Array(w*h)
 for(const [a,b,dx,dy,W,H,r] of [[src,tmp,1,w,w,h,rx],[tmp,dst,w,1,h,w,ry]]){
  for(let j=0;j<H;j++){
   const v=j*dy
   let sum=0
   for(let i=-r;i<=r;i++)sum+=a[v+clamp(i,W-1)*dx]
   for(let i=0;i<W;i++){
    b[v+i*dx]=sum/(2*r+1)
    sum+=a[v+clamp(i+r+1,W-1)*dx]-a[v+clamp(i-r,W-1)*dx]
   }
  }
 }
 return dst
}
// The two photographed ends meet beneath the projecting arm. Keep the
// weathering asymmetric and align the arc of the line with the cut profile.
function swatch(id,u,v){
 if(id>=4&&id<8){
  const start=id<6?4:6
  const left=tiles[start],right=tiles[start+1]
  const s=Math.min(1,2.17*Math.min(u,1-u))
  const t=clamp((v-.095*Math.max(0,1-10*s))/(1-.31*Math.pow(1-s,5)))
  const a=project(left[0],left[2],s,t),b=project(right[0],right[2],s,t)
  const side=clamp((u-.46)/.08)
  return a.map((c,i)=>mix(c,b[i],side))
 }
 if(id<=11)return project(tiles[id][0],0,u,v)
 if(id===12)return project(tiles[15][0],0,u,v)
 // Different rectified patches cover the long narrow faces. Mirror short
 // samples along the grain and phase-shift the second run.
 const a=project(tiles[id===13?12:id===15?14:15][0],0,fold(5.31*u+.18*id,1),v)
 const b=project(tiles[id===13?13:15][0],0,fold(7.83*u+.56,1),v)
 return a.map((c,i)=>mix(c,b[i],.37))
}
const woods=[15,12,13,14,15]
const screen=(d,edge,soft)=>clamp((edge+soft-d)/(2*soft))
// Markings follow the surviving fascia lines, the dark centre of a dou
// and the longitudinal line beneath some of the projecting timbers.
function mark(id,u,v,dx,loss){
 if(id<4){
  const x=Math.abs(u-.5),y=Math.abs(v-.535)
  const frame=Math.max(x*1.94+Math.max(0,v-.34)*.41,y*2.13)
  const outside=screen(Math.abs(frame-.827+dx),.047,.014)
  const core=screen(Math.pow(x/.145,6)+Math.pow(y/.167,6)+dx*11,1,.19)
  return (outside*(id===3?.95:.92)+core*[.89,.62,.30,.85][id])*loss
 }
 if(id<8){
  const s=Math.min(u,1-u)*2
  const path=.43-.14*Math.pow(1-clamp((s-.126)*6.1),2)
  const line=screen(Math.abs(v-path+dx),.054,.009)*clamp((s-.126)*105)
  const edge=screen(Math.abs(v-.913+.48*Math.pow(1-s,5)+dx),.028,.009)
  return (line*[.55,.25,.37,.52][id-4]+edge*.62)*loss
 }
 if(id===10||id===11){
  return screen(Math.abs(u-.531+dx),.026,.008)*clamp(14*(v-.14))*loss*(id===11?.68:.25)
 }
 if(id===14||id===16){
  const stripe=screen(Math.abs(v-.5+dx),id===14?.103:.078,.014)
  const edges=screen(Math.abs(Math.abs(v-.5)-.444+dx),.024,.009)
  return (.74*stripe+.42*edges)*loss
 }
 if(id===15){
  return screen(Math.abs(v-.197+dx),.019,.012)*.77*loss
 }
 return 0
}
// Thin, tapered seasoning checks and raised edges. They follow the fibres,
// turn across cut end grain, and do not add geometry or shadows to the mesh.
function checks(w,h,id){
 const field=new Float32Array(w*h)
 let seed=id+103
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 for(let j=0;j<w*h/2800;j++){
  const wide=j<3,axis=id>=8&&id<12&&j%3!==2
  const [W,H]=axis?[h,w]:[w,h]
  const span=(wide?.22+rand()*.48:.03+rand()*.24)*W
  const start=j===0?0:j===1?W-span:rand()*(W-span)
  const cut=rand()*.64+(wide?.83:.14),amount=wide?66:22+rand()*32
  const slope=(rand()-.5)*(axis?.105:.027)
  let c=rand()*H
  for(let t=0;t<span;t++){
   const x=Math.floor(start+t)
   c+=(rand()-.5)*.65+slope
   const wave=Math.cos(t*.078+id)*.48+c
   const k=Math.pow(Math.sin(Math.PI*t/span),.48)
   const a=(.57+.6*rand())*amount*k
   for(let y=Math.max(0,Math.floor(wave-2));y<Math.min(H,wave+4);y++){
    const i=axis?x*w+y:y*w+x
    field[i]+=a*(.44*screen(Math.abs(y-wave-cut-1),.65,.5)-screen(Math.abs(y-wave),cut*k,.63))
   }
  }
 }
 return field
}
function tile(id){
 const [L,T,W,H]=jointRect(id),w=W-2*pad,h=H-2*pad
 const checksMap=checks(w,h,id)
 const rgb=new Float32Array(3*w*h),Y=new Float32Array(w*h)
 const mean=[0,0,0],target=tiles[id<12?id:woods[id-12]][1]
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  const a=swatch(id,x/(w-1),y/(h-1))
  Y[i]=lum(...a)
  for(let k=0;k<3;k++){rgb[i*3+k]=a[k];mean[k]+=a[k]/(w*h)}
 }
 const coarse=blur(Y,w,h,Math.round(Math.min(w*.13,52)),Math.round(h*.13))
 const near=blur(Y,w,h,4,4)
 const avg=lum(...mean),eye=lum(...target),grainEnd=id>=8&&id<12
 const color=id===3?[42,45,51]:id<4?[46,53,78]:[55,39,31]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=clamp(x-pad,w-1),b=clamp(y-pad,h-1),i=b*w+a
  const u=a/(w-1),v=b/(h-1),j=4*((T+y)*side+L+x)
  const X=grainEnd?b:a,Z=grainEnd?a:b
  const y0=Z*.83+id*19+1.78*Math.sin(.009*X+.018*Z)+.7*Math.sin(.019*X-.07*Z)+4*Math.sin(X*.0048+.014*Z)
  const fibre=1047+Math.round(fold(y0,56)),grain=1169+Math.round(fold(.12*X+73*id+.019*Z,152))
  const small=residual(grain,fibre,2,1),broad=residual(grain,fibre,6,4)
  const stainX=1161+Math.round(fold(a+.38*b+27*id,171))
  const stainY=957+Math.round(fold(b+.036*a+21*id,54))
  const chip=residual(stainX,stainY,3,2)
  const broken=clamp((chip*.41+small*.5+broad*.65+(Y[i]-near[i])*.7-12)*.065)
  const patina=clamp(.95+.017*(chip+broad-.65*small)-broken)
  const wobble=.0035*Math.sin(.03*X+.77*id)+clamp(chip+15,30)*.00047-.007
  const line=clamp(mark(id,u,v,wobble,id<4?.34+.66*patina:patina))
  const base=coarse[i]
  const variation=(id<4?.63:1)*(Y[i]-base)*Math.sqrt(eye/Math.max(45,base))+.35*(base-avg)+.85*(Y[i]-near[i])
  const texture=39*Math.tanh(variation/62)+28*Math.tanh((.48*small+.52*broad)/16)+.19*chip+.85*checksMap[i]
  for(let k=0;k<3;k++){
   const chroma=rgb[3*i+k]-Y[i]-(mean[k]-avg)
   // The upper dou retain islands of blue rather than a continuous coat.
   const blue=id<3?clamp((rgb[i*3+2]-rgb[i*3]-6-chip*.33)*.041):0
   const shade=id<3?mix([179,153,120][k],[106,123,174][k],blue):target[k]
   const paint=shade+(id<3?.31:.83)*chroma+texture
   const wear=mix(paint,[174,139,95][k]+.69*texture,broken*.84)
   pixels[j+k]=Math.round(clamp(mix(wear,color[k]+.45*texture,line),255))
  }
 }
}
for(let id=0;id<17;id++)tile(id)
fs.mkdirSync('assets/field',{recursive:true})
fs.writeFileSync('assets/field/joint.jpg',jpeg.encode({data:pixels,width:side,height:side},85).data)
