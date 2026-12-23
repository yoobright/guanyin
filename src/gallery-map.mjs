// South gallery, including the four distinct panels under the projecting bay.
// Source rectangles are measured in full sensor pixels (assets/field/sources.tsv).
import fs from 'node:fs'
import jpeg from 'jpeg-js'
const path=process.argv[2]||'scratch/sources'
const width=1024,height=256,data=Buffer.alloc(width*height*4,255)
const clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
function load(n,w,h){
 const p=jpeg.decode(fs.readFileSync(path+'/full'+n+'.jpg'),{useTArray:true,maxMemoryUsageInMB:1000})
 if(p.width!==w||p.height!==h)throw Error('Gallery source full'+n)
 return (x,y,c)=>{
  const i=(Math.floor(x)+w*Math.floor(y))*4+c,a=x%1,b=y%1,r=p.data
  return (1-b)*(r[i]*(1-a)+r[i+4]*a)+b*(r[i+4*w]*(1-a)+r[i+4*w+4]*a)
 }
}
const south=load(8,5870,3602),winter=load(14,4032,3024)
// Four-pixel borders prevent bleed where adjacent ornaments share an atlas.
function patch(x,y,w,h,sample){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=clip((i-4)/(w-8)),v=clip((j-4)/(h-8)),idx=4*(x+i+width*(y+j))
  const color=[0,1,2].map(k=>sample(u,v,k))
  const lum=.3*color[0]+.6*color[1]+.1*color[2]
  for(let k=0;k<3;k++)data[idx+k]=clip(Math.round(.79*lum+1.05*(color[k]-lum)),18,226)
 }
}
const frames=[[2593,2730,1806,1891],[2770,2910,1918,2008],[2954,3096,2036,2127],[3141,3275,2159,2245]]
frames.forEach(([a,b,c,d],j)=>patch(j*256,0,256,64,(u,v,k)=>{
 const l=south(a+u*(b-a),1266+35*v,k),r=winter(c+u*(d-c),1209+17*v,k)
 return .63*l+.37*r
}))
// Follow the waist and shoulder of each carved support to exclude the
// window, the sky and the black central doorway.
const spindles=[[2749,1179,66,14],[2934,1180,63,14],[3113,1179,64,14],[3669,1206,61,12]]
spindles.forEach(([x,y,h,r],i)=>patch(i*64,64,64,128,(u,v,k)=>{
 const t=v*7,j=Math.min(6,Math.floor(t)),profile=[.88,1,.95,.76,.45,.64,.46,.37]
 const w=profile[j]+(t-j)*(profile[j+1]-profile[j])
 return south(x+(2*u-1)*r*w,y+v*h,k)
}))
for(let i=0;i<2;i++)patch(256+i*64,64,64,80,(u,v,k)=>south((i?3307:2542)+u*18,1110+33*v,k))
patch(256,144,128,48,(u,v,k)=>south(2916+33*u,1267+32*v,k))
patch(384,64,640,48,(u,v,k)=>south(2600+671*u,1162+1.2*u+12*v,k))
patch(384,112,640,48,(u,v,k)=>south(2530+792*u,1304-2*u+35*v,k))
patch(384,160,640,48,(u,v,k)=>south(1538+782*u,1362+4*u+25*v,k))
patch(0,192,384,64,(u,v,k)=>south(2539+21*u,1149+93*v,k))
patch(384,208,640,48,(u,v,k)=>winter(1760+536*u,1256+17*v,k))
fs.writeFileSync('assets/field/gallery.jpg',jpeg.encode({width,height,data},84).data)
