// The roll, bedding and floral panel adjoining the corner figures.
// The x axis follows the hips. Each relief repeats after five roll joints.
import fs from 'node:fs'
import jpeg from 'jpeg-js'
const dir=process.argv[2]||'scratch/sources'
const image=jpeg.decode(fs.readFileSync(dir+'/full8.jpg'),{useTArray:true,maxMemoryUsageInMB:1200})
if(image.width!==5870||image.height!==3602)throw Error('Expected full8.jpg')
const clamp=(x,b=1)=>Math.max(0,Math.min(b,x))
function sample(x,y){
 const i=4*(Math.floor(y)*image.width+Math.floor(x)),row=4*image.width,a=x%1,b=y%1
 const read=i=>image.data[i]*.29+image.data[i+1]*.58+image.data[i+2]*.13
 return ((1-a)*read(i)+a*read(i+4))*(1-b)+((1-a)*read(i+row)+a*read(i+row+4))*b
}
const width=1024,height=512,data=Buffer.alloc(width*height*4,255)
const fold=(x,s)=>Math.abs(x%(2*s)-s)
const line=(x,r)=>clamp(1-Math.abs(x)/r)
let seed=984
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const u=x/width
 const panel=y>=320,roll=y>=192&&y<256,rim=y>=256&&y<320
 const v=clamp((y-(panel?328:rim?264:roll?200:8))/(roll||rim?47:175))
 const a=4579+259*u,b=1662+30*u+45*v
 const l=sample(a,b),fine=sample(4580+fold(x*.67,.98*260),1665+fold(.77*y,41)+.11*fold(x*.67,.98*260))
 const wear=(fine-183)*.32+(random()-.5)*15
 const q=fold(u*5+.0014*Math.sin(13*v)+.004*v, .5)
 const strip=sample(4915+u*423,1757+5.4*v-18.6*(u-.39)**2)
 let light=178,tint=4
 if(panel){
  light=151+1.16*(l-177)+wear*.6+10*line(q,.066)
  light+=23*line(v-.036,.027)-45*line(v-.058,.018)
  light+=21*line(v-.954,.031)-42*line(v-.93,.017)
  tint=7
 }else if(roll){
  light=139+.59*(strip-163)+.8*wear+36*Math.sin((v+.1)*Math.PI)
  light-=37*line(q,.026)-19*line(q-.026,.022)
  tint=12
 }else{
  const offset=.0015*Math.sin(v*25)+.0011*Math.cos(v*19)
  const joint=fold(u*3+.5+offset,.5)
  light=(rim?190:172)+wear+.28*(strip-175)+8*Math.sin(31*u+v)
  light-=27*line(joint,.007)+33*clamp((v-.62)*2.5)
  light+=14*line(v-.10,.105)-34*line(v-.993,.043)
  if(random()<.008)light-=random()*73
 }
 const i=4*(x+y*width)
 for(let k=0;k<3;k++)data[i+k]=Math.round(clamp(light+[tint,1,-tint][k],255))
}
fs.writeFileSync('assets/field/hip.jpg',jpeg.encode({width,height,data},89).data)
