// Rebuild only the ridge-figure texture after field.mjs.
// Data sources are the same three Commons photographs credited by export.mjs.
// Rectangles use the original sensor coordinates, not the inspection plates.
import fs from 'node:fs'
import jpeg from 'jpeg-js'

const folder=process.argv[2]||'scratch/sources'
const size=1024,tile=256,padding=12
const atlas=Buffer.alloc(4*size*size,255)
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const mean=c=>.27*c[0]+.55*c[1]+.18*c[2]
const plates=[
 [14,3479,487,43,65], [14,3686,1428,41,69],
 [14,3402,533,38,41], [14,3347,549,29,36],
 [14,3274,564,41,40], [14,3221,579,31,37],
 [8,5123,1712,42,25], [2,3473,530,70,64],
 [14,3346,1420,112,92], [8,4658,169,168,145],
 [8,5226,96,65,107], [8,5106,167,62,70],
 [8,5020,191,48,65], [8,4908,211,64,68],
 // Cell 14 contains a neutral patch of fired clay for faces turned away
 // from the camera. The far upper ridge has a broken fourth animal.
 [8,4672,263,68,43], [8,4913,1611,161,135]
]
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
function raster(w,h,grid,u,v){
 const x=clamp(u)*(w-1.0001),y=clamp(v)*(h-1.0001)
 const i=Math.floor(y)*w+Math.floor(x),s=x%1,t=y%1
 return [0,1,2].map(k=>((1-s)*grid[i][k]+s*grid[i+1][k])*(1-t)+((1-s)*grid[i+w][k]+s*grid[i+w+1][k])*t)
}
function surface(sample,n){
 const [id,x,y,w,h]=plates[n],grid=new Array(w*h),valid=[]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const rgb=sample(x+i,y+j),[r,g,b]=rgb,l=mean(rgb),u=i/w,v=j/h
  // The sky is blue in 2023/24 and almost white in 2020.
  if(id===8 ? l>201 : b-r>29 || l>(n===8&&v<.5?254:218))continue
  if(l<28 || n===7&&(v<.45-.30*u||v>1.19-.59*u))continue
  valid.push({i,j,l,rgb})
 }
 if(!valid.length)throw Error('No usable clay in source cell '+n)
 const avg=valid.reduce((s,a)=>s+a.l,0)/valid.length
 const base=n===7||n===14?128:n===8||n===9||n===15?121:113
 for(const {i,j,l,rgb} of valid){
  // Keep relief in the observed highlights but avoid baking hard shadows
  // into the parts that receive a second lighting pass on the model.
  const slip=n===8&&i>.27*w&&i<.55*w&&j<.51*h
  const v=base+clamp((l-avg)*(n===14?.19:slip?.64:.44),-42,slip?88:48)
  grid[j*w+i]=rgb.map((c,k)=>v+clamp((c-l)*.32,-8,8)+[4,2,-1][k])
 }
 // Edge extension keeps the blue and white sky out of the mip chain.
 const used=grid.map(Boolean),queue=valid.map(({i,j})=>j*w+i)
 for(let i=0;i<queue.length;i++){
  const a=queue[i]
  for(const b of [a-1,a+1,a-w,a+w]){
   if(b<0||b>=grid.length||grid[b]||Math.abs(b%w-a%w)>1)continue
   grid[b]=grid[a];queue.push(b)
  }
 }
 for(let k=0;k<14;k++)for(let i=0;i<grid.length;i++){
  if(used[i])continue
  const a=grid[i%w?i-1:i],b=grid[(i+1)%w?i+1:i],c=grid[i-w]||grid[i],d=grid[i+w]||grid[i]
  grid[i]=a.map((v,j)=>(v+b[j]+c[j]+d[j])/4)
 }
 for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
  const scale=tile-1-padding*2
  const rgb=raster(w,h,grid,(i-padding)/scale,(j-padding)/scale)
  if(n===8){
   // Restrict the white rider to the part of the plate above the saddle.
   // Otherwise its dilated edge can introduce a pale slash down the jaw.
   const u=i/tile,v=j/tile
   const pale=clamp((.46-v)*15)*clamp((.58-u)*13)*clamp((u-.23)*13)
   for(let c=0;c<3;c++)rgb[c]=Math.min(rgb[c],151+67*pale)
  }
  const offset=4*((Math.floor(n/4)*tile+j)*size+n%4*tile+i)
  for(let k=0;k<3;k++)atlas[offset+k]=Math.round(clamp(rgb[k],0,255))
 }
}
for(const [id,w,h] of [[14,4032,3024],[8,5870,3602],[2,4000,3000]]){
 const sample=read(id,w,h)
 for(let i=0;i<plates.length;i++)if(plates[i][0]===id)surface(sample,i)
}
fs.writeFileSync('assets/field/ceramics.jpg',jpeg.encode({width:size,height:size,data:atlas},94).data)
