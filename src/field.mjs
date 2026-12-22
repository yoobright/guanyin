// Photogrammetric texture preparation. Source photos are kept outside the
// distributable. All pixel coordinates here refer to the originals, not thumbs.
import fs from 'node:fs'
import jpeg from 'jpeg-js'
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
function write(path,width,height,fn){
 const data=Buffer.alloc(width*height*4,255)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  let rgb=fn(i,j)
  for(let c=0;c<3;c++)data[(j*width+i)*4+c]=Math.round(clamp(rgb[c],255))
 }
 fs.writeFileSync(path+'.jpg',jpeg.encode({data,width,height},96).data)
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
crop(upper,out+'guanyin',455,153,760,882)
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
})
crop(upper,album+'19',1180,265,522,978)
crop(front,album+'29',3532,1880,972,1130)
crop(front,album+'39',4420,1710,852,760)
crop(front,album+'18',2530,2066,810,446)
crop(front,album+'28',4560,42,935,398)
crop(front,album+'38',4830,1562,717,307)
crop(front,album+'48',400,70,815,368)
crop(front,album+'58',330,1530,702,330)
const clear=original(14)
crop(clear,album+'49',2430,2116,655,410)
crop(clear,album+'54',3069,461,615,262)
crop(clear,album+'64',3280,1380,570,285)

// Side projections. Tiles carry a 6px gutter and nearest valid ceramic color
// inside gaps in the silhouette so that mipmaps cannot sample the sky.
// Source rectangles are relative to the above inspection plates.
const elevation=original(2)
const plates=[
 [clear,3069,461,410,26,43,65],       // effigy
 [clear,3280,1380,406,48,41,69],      // seated lower figure
 [clear,3069,461,333,72,38,41],
 [clear,3069,461,278,88,29,36],
 [clear,3069,461,205,103,41,40],
 [clear,3069,461,152,118,31,37],
 [front,4830,1562,293,150,42,25],
 [elevation,3460,519,13,12,69,61],    // corner beam animal
 [clear,3280,1380,66,40,112,92],      // rider and dragon
 [front,4560,42,98,127,168,145],
 [front,4560,42,666,54,65,107],
 [front,4560,42,546,125,62,70],
 [front,4560,42,460,149,48,65],
 [front,4560,42,348,169,64,68],
 [front,4560,42,263,194,54,61],
 [front,4830,1562,83,49,161,135]
]
function plate([im,ox,oy,x,y,w,h],n){
 const cells=[]
 for(let v=0;v<h;v++)for(let u=0;u<w;u++){
  const p=sample(im,x+ox+u,y+oy+v),[r,g,b]=p,l=.27*r+.54*g+.19*b
  const sky=im===front?l>199:b-r>31||l>(n===8&&v<h*.53?254:220)
  const valid=!sky&&l>24&&!(n===7&&(v<h*.45-u*.3||v>h*1.22-u*.62))
  if(valid)cells.push({u,v,p,l})
 }
 const mid=cells.reduce((a,c)=>a+c.l,0)/cells.length
 if(!Number.isFinite(mid))throw Error('Empty projection')
 const lut=Array(w*h)
 for(let {u,v,p,l} of cells){
  const tone=(n===7?128:n===8||n===9||n===15?122:109)+(n===8?.58:.65)*(l-mid)
  lut[v*w+u]=p.map((x,i)=>tone+(x-l)*.28+[3,2,0][i])
 }
 // Dilate the matte in source space before bilinear interpolation.
 const coverage=Array.from(lut,Boolean)
 let fringe=cells
 while(fringe.length){
  const next=[]
  for(let {u,v} of fringe)for(let [a,b] of [[u-1,v],[u+1,v],[u,v-1],[u,v+1]]){
   if(a<0||a>=w||b<0||b>=h||lut[b*w+a])continue
   lut[b*w+a]=lut[v*w+u];next.push({u:a,v:b})
  }
  fringe=next
 }
 // Soften only the extrapolated area on surfaces hidden in the photograph.
 for(let iter=0;iter<34;iter++)for(let j=0;j<w*h;j++){
  if(coverage[j])continue
  const a=lut[j%w===0?j:j-1],b=lut[j%w===w-1?j:j+1],c=lut[j-w]||lut[j],d=lut[j+w]||lut[j]
  lut[j]=[0,1,2].map(k=>(a[k]+b[k]+c[k]+d[k])*.25)
 }
 return (s,t)=>{
  const a=clamp(s)*(w-1.001),b=clamp(t)*(h-1.001)
  const u=a%1,v=b%1,j=Math.floor(b)*w+Math.floor(a)
  return [0,1,2].map(k=>(1-v)*((1-u)*lut[j][k]+u*lut[j+1][k])+v*((1-u)*lut[j+w][k]+u*lut[j+w+1][k]))
 }
}
const atlas=plates.map(plate)
// A small piece of the projecting beast's flank supplies high-frequency
// surface variation. Remove the slow changes in brightness before reuse.
const flank=(x,y)=>sample(front,4730+x,265+y)[1]
const mirror=v=>Math.abs(v%42-21)
function patina(i,j){
 const x=mirror(i),y=mirror(j)
 return flank(x,y)-.25*(flank(x-2,y)+flank(x+2,y)+flank(x,y-2)+flank(x,y+2))
}
write(out+'ceramics',1024,1024,(i,j)=>{
 const base=atlas[(j>>8)*4+(i>>8)]((i%256-12)/231,(j%256-12)/231)
 const delta=.84*patina(i+j,j)+.55*patina(j+7,i+23)
 return base.map(v=>v+Math.max(-27,Math.min(27,delta)))
})

// One round tile end from the top edge of the upper-inscription photograph.
write(out+'wadang',50,40,(x,y)=>sample(upper,1387+x,y).map((v,c)=>(v-211)*1.33+148+[0,8,22][c]))
