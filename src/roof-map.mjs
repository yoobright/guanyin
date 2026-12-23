// Source pixel coordinates in the original, uncropped Commons photographs.
// See assets/field/sources.tsv. No source photos are needed by the viewer.
import fs from 'node:fs'
import jpeg from 'jpeg-js'
const dir=process.argv[2]||'scratch/sources'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(x,a))
const fold=(x,n)=>Math.abs(Math.abs(x)%(2*n)-n)
function source(i,w,h){
 const im=jpeg.decode(fs.readFileSync(dir+'/full'+i+'.jpg'),{useTArray:true,maxMemoryUsageInMB:1100})
 if(im.width!==w||im.height!==h)throw Error('Wrong photograph full'+i)
 const sample=(x,y,k=0)=>{
  const a=Math.floor(x),b=Math.floor(y),s=x-a,t=y-b,j=(b*w+a)*4+k,e=j+4*w,d=im.data
  return ((1-s)*d[j]+s*d[j+4])*(1-t)+((1-s)*d[e]+s*d[e+4])*t
 }
 return sample
}
const south=source(8,5870,3602),east=source(4,5184,3456),winter=source(14,4032,3024)
const tone=(src,x,y)=>.3*src(x,y)+.6*src(x,y,1)+.1*src(x,y,2)
const out=(name,w,h,q,paint)=>{
 const data=Buffer.alloc(w*h*4,255)
 const response=name==='crest'?Buffer.alloc(w*h,255):null
 for(let v=0,j=0;v<h;v++)for(let u=0;u<w;u++,j+=4){
  const [l,c,relief,rough]=paint(u,v)
  if(response&&u%2===0&&v%2===0){
   const at=v*w+2*u
   response[at]=clamp(Math.round(128+relief),0,255)
   response[at+1]=clamp(Math.round(rough),0,255)
   response[at+2]=0
  }
  for(let k=0;k<3;k++)data[j+k]=clamp(Math.round(l+[c,0,-1.35*c][k]),0,255)
 }
 if(response)fs.writeFileSync('assets/field/'+name+'-surface.jpg',jpeg.encode({width:w/2,height:h/2,data:response},82).data)
 fs.writeFileSync('assets/field/'+name+'.jpg',jpeg.encode({width:w,height:h,data},q).data)
}
// Samples of chipped mortar in a sheltered strip of the groin. Remove
// exposure before reusing the fine aggregate on the foreshortened edges.
function mineral(i,j){
 const t=fold(i*.72+j*.51,138),x=3121+t,y=1467+.074*t+fold(j*.87-i*.19,19)
 const l=tone(winter,x,y)
 return clamp(l-(tone(winter,x-2,y)+tone(winter,x+2,y)+tone(winter,x,y+2)+tone(winter,x,y-2))*.25,-48,48)
}
// Along the concave return under the scroll a side projection can miss
// the photographed silhouette. Extend the last band of clay into the UV
// gutter, reflecting it about the edge before the mouth comes forward.
function neck(x,y){
 const border=clamp(163-.61*(y-153),146,163)
 const over=Math.max(0,x-border)
 const blend=clamp((y-127)/12)*clamp((211-y)/8)*clamp((192-x)/9)
 return x-blend*(over+Math.min(19,over*.78))
}
out('crest',1024,768,84,(i,j)=>{
 const tooth=mineral(i,j)
 if(j>=512){
  const southFace=j<640,u=clamp((i-12)/1000),v=clamp((j%128-12)/103)
  // Keep all ten distinct panels on each half of the ridge. The 2020
  // frame is slightly tilted and the right half is receding.
  const x=southFace?1997+835*u:3019+837*u
  const y=(southFace?274+4*u:276-10*u)+v*39
  const a=tone(south,x,y)
  return [104+1.19*(a-149)+tooth*.18,-4+(south(x,y)-south(x,y,2))*.13,.8*clamp(a-152,-65,65)+.38*tooth,201+.35*tooth]
 }
 if(i>=768&&j>=360){
  // Relief on the square base below the central shrine.
  const x=2909+38*clamp((i-788)/213),y=273+40*clamp((j-377)/119)
  return [116+1.14*(tone(south,x,y)-155)+tooth*.18,-4,.41*tooth,186]
 }
 if(i>=768){
  const a=fold(i*.65,122),b=fold(j*.66,34)
  return [78+tooth*.38+.52*(tone(south,4617+a,1677+.1*a+b)-164),1,.56*tooth,164]
 }
 const right=i>=384,y=74+j*.5,x=neck(27+(i%384)*.5,y)
 // Align the two eye ridges, mouth corners and scrolls separately.
 const px=right?3775+129-(x-128)*.977:1820+x
 const py=right?52+57+(y-94)*.982:12+y
 const l=tone(south,px,py)
 const d=tone(south,px-1.6,py)+tone(south,px+1.6,py)+tone(south,px,py-1.6)+tone(south,px,py+1.6)
 const wx=2401+226-(x-126)*.56,wy=449+105+(y-94)*.531
 const alt=tone(winter,wx,wy)
 const chalk=clamp((l-178)/44)*clamp((alt-143)/63)
 const face=clamp((239-l)/15)
 const tone1=clamp(102+.76*(l-116)+.56*(l-.25*d),34,184)
 const base=98+55*clamp((218-y)/53)
 const light=face*tone1+(1-face)*base
 const wear=clamp((alt-89)*.21,-13,26)
 // Only the local ridge response, never the broad white patch of weathering,
 // drives the fine relief. The paler, abraded patches scatter more light.
 const relief=clamp(l-d*.25,-27,27)*1.15*face+.53*tooth
 return [light+tooth*.23+wear*.56+chalk*11,y<186?-3:-6,relief,163+chalk*47+.2*tooth]
})
// Eight barrel samples from two oblique views. Trace each curved course
// from the eave to the collar. Remove only the broad baked-in sunlight.
const channels=[
 [784,197,936,83],[831,190,978,79],[876,185,1020,76],[922,180,1065,72],
 [22,166,181,93],[70,170,229,95],[119,170,277,96],[170,171,325,97]
]
out('tile',768,768,79,(i,j)=>{
 const slot=Math.floor(i/96),u=i/96-slot,v=j/768
 const [x0,y0,x1,y1]=channels[slot],src=slot<4?east:winter
 const r=fold(v*3.2+slot*.4,.47)+.013
 const x=(src===east?2385:766)+x0+(x1-x0)*r+33*(u-.5)
 const y=(src===east?2117:1426)+y0+(y1-y0)*r-9*Math.sin(r*Math.PI)
 const l=tone(src,x,y),a=tone(src,x-2,y)+tone(src,x+2,y)+tone(src,x,y-2)+tone(src,x,y+2)
 const clay=clamp((l-(src===east?169:192))*.26,-18,19)
 const cross=(v*10+.094*(slot%3)+.104*Math.cos(Math.PI*(u-.5))+.004*Math.sin(i*.76))%1
 const joint=-68*clamp((.058-cross)/.037)+25*clamp((.043-Math.abs(cross-.065))/.026)-15*clamp((cross-.922)*13)
 const seams=clamp(Math.abs(u-.5)*13-5)
 const mortar=clamp((clay-8)*.072)
 const grit=mineral(i,j)*.33+clamp((l-a*.25)*.32,-33,31)
 return [152+clay+grit+joint+12*mortar-21*seams,clamp(-3+.12*(src(x,y)-src(x,y,2)-20),-7,5)]
})
