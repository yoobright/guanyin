// Source numbers and attribution follow assets/field/sources.tsv.
// 9 Patrick20242023, CC BY 4.0. 8 ScareCriterion12 and 1 EditQ,
// CC BY-SA 4.0. Distribute the derived atlas under CC BY-SA 4.0.
import fs from 'node:fs'
import path from 'node:path'
import jpeg from 'jpeg-js'
import {jointRects,atlasSize as side,pad} from './joint-uv.mjs'

const directory=process.argv[2]||'scratch/sources'
function original(id,w,h){
 const file=['full'+id+'.jpg',id+'.jpg'].map(f=>path.join(directory,f)).find(fs.existsSync)
 const image=jpeg.decode(fs.readFileSync(file),{useTArray:true,maxMemoryUsageInMB:1024})
 if(image.width!==w||image.height!==h)throw Error('Incorrect dimensions for '+file)
 return image
}
const top=original(9,1702,1276),eaves=original(8,5870,3602),inside=original(1,4000,3000)
const pixels=Buffer.alloc(4*side*side,255)
const clamp=(t,hi=1)=>Math.max(0,Math.min(hi,t))
// Catmull–Rom interpolation preserves the mottled edges of the paint.
function weights(x){
 const a=x*x,b=a*x
 return [-.5*x+a-.5*b,1-2.5*a+1.5*b,.5*x+2*a-1.5*b,.5*(b-a)]
}
function sample(photo,x,y){
 const u=Math.floor(x),v=Math.floor(y),wx=weights(x-u),wy=weights(y-v)
 const rgb=[0,0,0]
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const k=4*((v+j-1)*photo.width+u+i-1),w=wx[i]*wy[j]
  for(let c=0;c<3;c++)rgb[c]+=photo.data[k+c]*w
 }
 return rgb
}
function project(photo,q,s,t,curve=0){
 const [a,b,c,d,e,f,g,h]=q
 const x=a*(1-s)*(1-t)+c*s*(1-t)+e*s*t+g*(1-s)*t
 const y=b*(1-s)*(1-t)+d*s*(1-t)+f*s*t+h*(1-s)*t+curve*t*s*(1-s)*(2-s)*2
 return sample(photo,x,y)
}

const lum=(r,g,b)=>.24*r+.64*g+.12*b
const mix=(a,b,k)=>a+(b-a)*k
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

// Coordinates are clockwise from the top left of the rectified face.
// Rolls are recorded as separate left and right ends. The ninth value
// follows the lower curve in source pixels. Only the covered centre blends.
const patch=(photo,q)=>(s,t)=>project(photo,q,s,t,q[8])
function roll(photo,left,right){
 const l=patch(photo,left),r=patch(photo,right)
 return (s,t)=>{
  const u=clamp(2.16*Math.min(s,1-s))
  const v=clamp(t/(1-.35*(1-u)**4))
  if(s<.46)return l(u,v)
  if(s>.54)return r(u,v)
  const b=r(u,v)
  return l(u,v).map((a,k)=>mix(a,b[k],(s-.46)/.08))
 }
}
// The underside of the interior bracket curves towards image right.
function innerRoll(s,t){
 const x=709+88*t+52*s*s-24*s*(1-s)
 return sample(inside,x,1006+193*s)
}
const bare=patch(inside,[1020,1496,3250,1463,3256,1539,1020,1571])
const paint=patch(inside,[1320,765,1805,758,1805,808,1321,808])
const stripe=patch(eaves,[4330,789,4352,832,4384,831,4360,789])
const soffit=patch(eaves,[4483,783,4474,833,4496,833,4507,783])
const across=(p)=>(s,t)=>p(2*Math.min(s,1-s),t)
// Second entry is the diffuse luminance after correcting for cast shadow.
// All chroma, painted lines, cracks and losses come from the photographs.
const faces=[
 [patch(top,[1315,365,1393,368,1381,408,1326,405]),137],
 [patch(top,[1379,971,1518,969,1502,1002,1396,1001]),137],
 [patch(eaves,[4108,2141,4155,2140,4147,2167,4115,2168]),131],
 [patch(eaves,[4673,2138,4718,2138,4711,2166,4679,2166]),141],
 [patch(inside,[3068,1014,3230,1009,3214,1098,3100,1094]),105],
 [roll(top,[43,407,134,405,133,463,46,442,16],
           [1610,421,1518,419,1519,472,1610,453,14]),162],
 [roll(top,[74,625,147,625,144,674,79,656,11],
           [1593,637,1496,638,1495,691,1591,665,15]),139],
 [roll(top,[1326,415,1443,415,1437,466,1335,450,12],
           [327,405,213,407,216,449,325,436,12]),148],
 [roll(eaves,[3238,2186,3301,2186,3301,2224,3240,2207,9],
             [3411,2185,3347,2185,3348,2223,3407,2206,9]),145],
 [roll(eaves,[4528,2171,4588,2174,4588,2203,4531,2192,8],
             [4656,2175,4687,2170,4689,2192,4656,2201,6]),144],
 [patch(inside,[1858,813,2370,803,2338,864,1910,869]),113],
 [patch(top,[187,727,225,724,227,804,188,798]),133],
 [patch(top,[1438,728,1478,728,1475,820,1433,819]),123],
 [patch(top,[1440,620,1487,621,1486,673,1436,673]),177],
 [patch(top,[154,372,197,376,199,449,155,451]),168],
 [patch(inside,[665,1199,942,1202,902,1320,708,1320]),114],
 [patch(inside,[1829,727,1973,724,1950,801,1851,803]),99],
 [bare,118],[paint,112],[innerRoll,121],
 [across(stripe),156],[across(soffit),148],
 [patch(top,[1490,844,1690,844,1684,880,1490,880]),127],
 [patch(top,[1181,496,1254,495,1245,534,1194,535]),121],
 [patch(top,[1516,716,1588,711,1578,744,1527,744]),142]
]
// Use the long bare beam as a relief sample only on weathered surfaces.
// No interior lacquer or beam ornament is transferred to the exterior.
// Bare timber provides the exposed fibres. Cracked paint is taken from the
// outer rail above the doorway in the same photo, without its red colour.
const width=2230,height=78
const grain=new Float32Array(width*height)
for(let i=0;i<grain.length;i++)grain[i]=lum(...bare(i%width/(width-1),Math.floor(i/width)/(height-1)))
const smooth=blur(grain,width,height,5,3)
const rail=patch(inside,[50,211,3950,92,3950,246,50,365])
const paintWidth=3900,paintHeight=160
const flakes=new Float32Array(paintWidth*paintHeight)
for(let i=0;i<flakes.length;i++)flakes[i]=lum(...rail(i%paintWidth/(paintWidth-1),Math.floor(i/paintWidth)/(paintHeight-1)))
const meanPaint=blur(flakes,paintWidth,paintHeight,14,9)
function relief(id,x,y,h){
 const u=(id*349+x)%width,v=Math.abs((id*29+y)%(height*2-2)-height+1)
 const i=v*width+u
 const j=id*997%(paintWidth-1024)+x
 const t=y*(paintHeight-1)/(h-1),a=Math.floor(t),k=a*paintWidth+j
 const b=Math.min(paintHeight-1,a+1)*paintWidth+j
 const fissure=mix(flakes[k]-meanPaint[k],flakes[b]-meanPaint[b],t-a)
 return 16*Math.tanh((grain[i]-smooth[i])/24)+57*Math.tanh(fissure/47)
}
function tile(id){
 const [L,T,W,H]=jointRects[id],w=W-2*pad,h=H-2*pad
 const [swatch,target]=faces[id]
 const rgb=new Float32Array(3*w*h),Y=new Float32Array(w*h)
 let avg=0
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  const a=swatch(x/(w-1),y/(h-1))
  Y[i]=lum(...a)
  avg+=Y[i]/(w*h)
  rgb.set(a,3*i)
 }
 const coarse=blur(Y,w,h,Math.round(Math.min(w*.13,52)),Math.round(h*.13))
 const near=blur(Y,w,h,4,4)
 const gain=clamp(Math.sqrt(target/avg),id===23?2.48:1.48)
 const contrast=id<2?.62:id===17?.64:1
 const saturation=id<2||id===22?.89:1.08
 const vertical=id>=11&&id<=14
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=clamp(x-pad,w-1),b=clamp(y-pad,h-1),i=b*w+a
  const j=4*((T+y)*side+L+x)
  const wood=id===17?0:vertical?relief(id,b,a,w):relief(id,a,b,h)
  const values=(Y[i]-coarse[i])*1.09+.72*(coarse[i]-avg)+.85*(Y[i]-near[i])
  const diffuse=target+gain*values*contrast+wood
  for(let k=0;k<3;k++){
   const chroma=rgb[i*3+k]-Y[i]
   pixels[j+k]=Math.round(clamp(diffuse+chroma*gain*saturation,255))
  }
 }
}
if(faces.length!==jointRects.length)throw Error('Photo layout mismatch')
faces.forEach((_,id)=>tile(id))
fs.mkdirSync('assets/field',{recursive:true})
fs.writeFileSync('assets/field/joint.jpg',jpeg.encode({data:pixels,width:side,height:side},87).data)
