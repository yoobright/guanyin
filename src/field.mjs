// Photogrammetric texture preparation. Source photos are kept outside the
// distributable. All pixel coordinates here refer to the originals, not thumbs.
import fs from 'node:fs'
import jpeg from 'jpeg-js'
import {boardMap} from './board-map.mjs'
const originals=process.argv[2]||'scratch/sources'
function original(i){
 const path=['full'+i,'original'+i,i].map(name=>originals+'/'+name+'.jpg').find(p=>fs.existsSync(p))
 if(!path)throw Error('Missing photograph full'+i+' in '+originals)
 const im=jpeg.decode(fs.readFileSync(path),{useTArray:true,maxMemoryUsageInMB:1200})
 const dims={1:[4000,3000],2:[4000,3000],8:[5870,3602],9:[1702,1276],14:[4032,3024],15:[4000,3000]}
 const [w,h]=dims[i]
 if(im.width!==w||im.height!==h)throw Error('Expected original '+w+'×'+h+' for '+path)
 return im
}
const clamp=(x,upper=1)=>Math.min(upper,Math.max(0,x))
function sample({data,width,height},X,Y){
 const x=clamp(X,width-1.001),y=clamp(Y,height-1.001)
 const a=x%1,b=y%1,p=4*(Math.floor(x)+Math.floor(y)*width),q=p+width*4
 return [0,1,2].map(i=>(data[p+i]*(1-a)+data[p+i+4]*a)*(1-b)+(data[q+i]*(1-a)+data[q+i+4]*a)*b)
}
function write(path,width,height,fn,study){
 const data=Buffer.alloc(width*height*4,255)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  let rgb=fn(i,j)
  for(let c=0;c<3;c++)data[(j*width+i)*4+c]=Math.round(clamp(rgb[c],255))
 }
 const base=jpeg.encode({data,width,height},96).data
 if(study){
  if(fs.existsSync(study))boardMap(path.endsWith('/guanyin'),jpeg.decode(base,{useTArray:true}),study,path+'.jpg')
  else console.info('Keeping the supplied HD material for',path)
 }else fs.writeFileSync(path+'.jpg',base)
}
function crop(im,target,x,y,w,h){
 write(target,w,h,(i,j)=>sample(im,x+i,y+j))
}
// Map a unit square to a quadrilateral using a projective transform.
function rectify(im,[[x,y],[a,b],[c,d],[e,f]]){
 const D=(a-c)*(f-d)-(e-c)*(b-d)
 const g=((x-a+c-e)*(f-d)-(y-b+d-f)*(e-c))/D
 const h=((a-c)*(y-b+d-f)-(b-d)*(x-a+c-e))/D
 return (u,v)=>{
  const w=1+g*u+h*v
  return sample(im,(x+u*(a*(1+g)-x)+v*(e*(1+h)-x))/w,(y+u*(b*(1+g)-y)+v*(f*(1+h)-y))/w)
 }
}
fs.mkdirSync('assets/field',{recursive:true})
const out='assets/field/',album='public/photos/'
const upper=original(9)
write(out+'guanyin',760,882,(x,y)=>sample(upper,x+455,y+153),originals+'/upper-study.jpg')
const inner=original(1),inscription=rectify(inner,[[1353,918],[2910,874],[2899,1344],[1373,1372]])
write(out+'pumen',1550,462,(x,y)=>inscription(x/1549,y/461))
crop(inner,album+'1',1050,528,2060,1180)
const front=original(8),side=original(15)
const main=rectify(front,[[2691,2186],[3186,2190],[3182,2414],[2691,2410]])
const spare=rectify(side,[[1954,1874],[2186,1851],[2207,1947],[1975,1967]])
// Incense burner finial overlaps a short length of the bottom rail. Register
// the alternate exposure by its blue field, then feather only that occlusion.
write(out+'juzu',496,224,(x,y)=>{
 const p=main(x/495,y/223)
 const mask=clamp((y-173)/9)*clamp((48-Math.abs(x-245))/10)
 if(!mask)return p
 const q=spare((x-31)/431,(y-38)/153)
 return p.map((c,i)=>c*(1-mask)+(q[i]*1.18+9)*mask)
},originals+'/lower-study.jpg')
crop(upper,album+'19',1180,265,522,978)
crop(front,album+'29',3532,1880,972,1130)
crop(front,album+'39',4420,1710,852,760)
crop(front,album+'18',2530,2066,810,446)
crop(front,album+'28',4560,42,935,398)
crop(front,album+'38',4830,1562,717,307)
crop(front,album+'48',400,70,815,368)
crop(front,album+'78',1746,58,460,373)
crop(front,album+'88',2706,110,454,264)
crop(front,album+'58',330,1530,702,330)
const clear=original(14)
crop(clear,album+'49',2430,2116,655,410)
crop(clear,album+'54',3069,461,615,262)
crop(clear,album+'64',3280,1380,570,285)
