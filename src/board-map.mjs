// Digitize the relief and paint boundaries of the historical inscriptions.
// Local study photographs are only used as measurements. Class IDs contain
// no RGB samples. Ink, patina, grain and framing use the licensed field maps.
import jpeg from 'jpeg-js'
import fs from 'node:fs'
import {upperU,upperV,oldU,oldV,lowerScale} from './board-layout.mjs'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a,b,k)=>a+(b-a)*k
function projection([[x,y],[a,b],[c,d],[e,f]]){
 const det=(a-c)*(f-d)-(e-c)*(b-d)
 const g=((x-a+c-e)*(f-d)-(y-b+d-f)*(e-c))/det
 const h=((a-c)*(y-b+d-f)-(b-d)*(x-a+c-e))/det
 return (u,v)=>{
  const k=1+g*u+h*v
  return [(x+u*(a*(1+g)-x)+v*(e*(1+h)-x))/k,(y+u*(b*(1+g)-y)+v*(f*(1+h)-y))/k]
 }
}
function sampler({data,width,height}){
 return (x,y)=>{
  x=clamp(x,0,width-1.01);y=clamp(y,0,height-1.01)
  const k=4*((x|0)+width*(y|0)),l=k+width*4
  return [0,1,2].map(i=>mix(mix(data[k+i],data[k+i+4],x%1),mix(data[l+i],data[l+i+4],x%1),y%1))
 }
}
const read=f=>jpeg.decode(fs.readFileSync(f),{useTArray:true,maxMemoryUsageInMB:1500})
// Planar survey of the blue ground, bronze-green writing, incisions and
// carved border. Classify by local chroma. Compensate for uneven illumination.
function survey(photo,upper,width,height){
 const im=read(photo)
 if(upper?im.width!==4160||im.height!==6240:im.width!==4096||im.height!==3072)throw Error('Unexpected survey plate dimensions')
 const sample=sampler(im),at=projection(upper?
  [[1173,925],[3265,925],[3277,3550],[1141,3555]]:
  [[190,1122],[3928,1083],[3932,2857],[215,2862]])
 const field=new Uint8Array(width*height)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/(width-1),v=y/(height-1)
  const [r,g,b]=sample(...at(u,v))
  let id
  if(upper){
   const illum=.66+.48*Math.min(v*1.7,1)-.16*(2*u-1)**2
   const grey=(r*.34+g*.44+b*.22)/illum
   const mark=(g-b)>.042*g+2||((g-b)>0&&g-r>18)
   id=grey<49?0:mark?(grey<84?1:grey<105?2:3):
        grey<75?0:grey<111?4:grey<136?5:grey<158?6:grey<179?7:8
   if(v>.903&&u<.084)id=9 // flowers in the left corner
  }else{
   const grey=(r*.35+g*.45+b*.2)
   const frame=u<.064||u>.938||v<.134||v>.83
   const seal=u>.47&&u<.527&&v<.25
   const green=g>b+2&&g>r+2
   if(frame)id=10+(grey>61)+(grey>98)+(grey>124)+(grey>149)+(grey>178)
   else if(seal)id=grey<116?0:grey<165?11:grey<218?14:8
   else id=grey<85?0:green?(grey<125?1:grey<164?2:3):
    grey<149&&b-g<10?0:grey<180?4:grey<201?5:grey<222?6:grey<236?7:8
  }
  field[x+width*y]=id
 }
 return field
}
const colors=[
 [[64,59,51],[76,108,86],[99,133,107],[119,153,122],[113,134,142],[142,157,157],[159,173,170],[180,186,173],[209,208,187],[164,169,154]],
 [[57,53,48],[78,93,83],[97,123,103],[134,149,127],[90,114,157],[113,139,177],[144,162,190],[176,185,198],[202,200,190],null,
 [44,33,28],[83,64,49],[116,94,73],[146,120,92],[168,145,116],[194,170,133]]
]
export function boardMap(upper,base,photo,output){
 const source=sampler(base)
 const w=upper?upperU(760):496*lowerScale,h=upper?upperV(882):224*lowerScale
 const data=Buffer.alloc(4*w*h,255)
 const width=upper?1924:w,height=upper?2264:h
 const pigment=survey(photo,upper,width,height)
 const palette=colors[upper?0:1]
 // Micrograin measured from an unobstructed patch on the licensed board.
 const patch=upper?[156,413,158,36]:[378,46,40,15]
 const lum=p=>p[0]*.29+p[1]*.54+p[2]*.17
 const reflect=(q,T)=>Math.abs(q%(2*T)-T)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=upper?oldU(x+.5)-.5:(x+.5)/lowerScale-.5
  const b=upper?oldV(y+.5)-.5:(y+.5)/lowerScale-.5
  const tex=source(a,b)
  const t=upper?(b-155)/(566-4*clamp((a-138)/481)):y/(h-1)
  const s=upper?(a-138-3*t)/(481-3*t):x/(w-1)
  const j=clamp(Math.round(t*(height-1)),0,height-1),i=clamp(Math.round(s*(width-1)),0,width-1)
  const id=pigment[j*width+i]
  const coverage=upper?clamp(Math.min(s,t,1-s,1-t)*130)*clamp(Math.max((s-.085)*27,(.903-t)*33)):1
  if(coverage){
   const frame=id>=10
   const p=patch[0]+reflect(x+17*Math.sin(.031*y),patch[2]),q=patch[1]+reflect(y+.043*x,patch[3])
   const grain=lum(source(p,q))-.5*(lum(source(p-1,q))+lum(source(p+1,q)))
   const A=lum(tex),l=id<4?101:frame?116:173
   const strength=id===0?.09:frame?.21:.31
   let value=clamp((A-l)*strength,-23,21)+clamp(grain,-14,14)*.43
   // Filter the occupancy of adjacent pigment regions before shading.
   // A short kernel retains the stroke edges. A wider one softens the wear.
   const target=palette[id].map(k=>k*.24)
   for(let r of [1,3,6]){
    const weight=(r===1?.44:r===3?.22:.1)/8
    for(let a=-r;a<=r;a+=r)for(let b=-r;b<=r;b+=r){
     if(!a&&!b)continue
     const c=palette[pigment[clamp(j+a,0,height-1)*width+clamp(i+b,0,width-1)]]
     for(let k=0;k<3;k++)target[k]+=c[k]*weight
    }
   }
   for(let k=0;k<3;k++){
    const c=target[k]+value+(tex[k]-A)*(frame?.13:.24)
    tex[k]=mix(tex[k],c,coverage)
   }
  }
  for(let k=0;k<3;k++)data[4*(x+y*w)+k]=Math.round(clamp(tex[k],0,255))
 }
 fs.writeFileSync(output,jpeg.encode({width:w,height:h,data},89).data)
}
