// Upper south-eave timber, from Patrick20242023, CC BY 4.0.
// https://commons.wikimedia.org/wiki/File:独乐寺观音阁“观音之阁”匾.jpg
// Source pixels are the 1702 x 1276 original. Optional argument: source directory.
// The sixteen rectangles are fitted to visible faces, not to a ground survey.
import fs from 'node:fs'
import path from 'node:path'
import jpeg from 'jpeg-js'

const directory=process.argv[2]||'scratch/sources'
const source=path.join(directory,fs.existsSync(path.join(directory,'full9.jpg'))?'full9.jpg':'9.jpg')
const photo=jpeg.decode(fs.readFileSync(source),{useTArray:true})
if(photo.width!==1702||photo.height!==1276)throw Error('Expected full9.jpg at 1702 × 1276')
const side=1024, cell=256, gutter=12, active=cell-2*gutter
const pixels=Buffer.alloc(4*side*side,255)
const clamp=(t,hi=1)=>Math.max(0,Math.min(hi,t))

// Corners are upper left, upper right, lower right, lower left in texture
// space. Opposite tips are oriented alike, with the cut end at u=0.
// RGB values are estimated sRGB mid-tones after removing uneven illumination.
// For a roll, the final number controls the bowed lower edge in image pixels.
const tiles=[
 // Blue residue on blocks at either side of the high plaque.
 [[1303,592,1375,592,1366,628,1316,627],[100,108,130]],
 [[1531,594,1606,592,1597,629,1540,629],[105,111,128]],
 [[1317,367,1392,368,1381,408,1328,404],[130,135,153]],
 [[30,363,108,361,99,400,44,400],[139,140,149]],
 // Yellow and olive bands on the curved transverse arms.
 [[43,407,134,405,133,463,46,442],[175,149,105],16],
 [[1610,421,1518,419,1519,472,1610,453],[178,155,113],14],
 [[74,625,147,625,144,674,79,656],[135,133,98],11],
 [[1593,637,1496,638,1495,691,1591,665],[129,125,88],15],
 // Exposed vertical grain, weathered tips and patches of lost pigment.
 [[187,727,225,724,227,804,188,798],[136,99,71]],
 [[1438,728,1478,728,1475,820,1433,819],[140,108,82]],
 [[154,372,197,376,199,449,155,451],[187,157,113]],
 [[189,848,230,849,231,944,191,940],[153,139,102]],
 // Narrow strips of red, green and ochre along horizontal timbers.
 [[252,800,397,803,398,822,252,821],[146,78,61]],
 [[1090,82,1227,82,1227,99,1090,99],[161,92,70]],
 [[12,826,168,828,167,854,12,851],[102,120,96]],
 [[1164,1042,1326,1045,1326,1115,1164,1114],[159,116,80]]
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
function blur(src,r){
 const n=active,dst=new Float32Array(n*n),tmp=new Float32Array(n*n)
 for(const [a,b,dx,dy] of [[src,tmp,1,n],[tmp,dst,n,1]]){
  for(let j=0;j<n;j++){
   const v=j*dy
   let sum=0
   for(let i=-r;i<=r;i++)sum+=a[v+clamp(i,n-1)*dx]
   for(let i=0;i<n;i++){
    b[v+i*dx]=sum/(2*r+1)
    sum+=a[v+clamp(i+r+1,n-1)*dx]-a[v+clamp(i-r,n-1)*dx]
   }
  }
 }
 return dst
}
const lum=([r,g,b])=>.24*r+.64*g+.12*b
// A high-frequency luminance residual from an evenly lit piece of the same
// lintel keeps the enlarged swatches from losing all sense of wood scale.
const grain=(x,y)=>photo.data[4*((1049+y)*photo.width+1170+x)+1]
const reflect=(v,n)=>Math.abs(v%(2*n)-n)
function detail(u,v,id){
 const x=reflect(u+37*id,148),y=reflect(v+13*id,56)
 const a=grain(x,y)-.25*(grain(x-1,y)+grain(x+1,y)+grain(x,y-1)+grain(x,y+1))
 return 11*Math.tanh(a/19)
}
function tile([quad,target,curve=0],id){
 const n=active, raw=[],light=new Float32Array(n*n),mean=[0,0,0]
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const col=project(quad,curve,u/(n-1),v/(n-1))
  light[raw.length]=lum(col)
  raw.push(col)
  for(let c=0;c<3;c++)mean[c]+=col[c]/(n*n)
 }
 const avg=lum(mean)
 // Remove most broad changes in brightness; retain dark lines and broken
 // paint. Limit gain on shaded patches and roll off clipped highlights.
 const low=blur(blur(light,24),26),near=blur(light,3)
 for(let v=0;v<cell;v++)for(let u=0;u<cell;u++){
  const i=clamp(v-gutter,n-1)*n+clamp(u-gutter,n-1)
  const p=4*((v+(id>>2)*cell)*side+u+(id%4)*cell)
  const y=light[i], base=low[i]
  const gain=Math.max(.72,Math.min(1.65,Math.sqrt(lum(target)/Math.max(28,base))))
  const fine=detail(clamp(u-gutter,n-1),clamp(v-gutter,n-1),id)
  const l=56*Math.tanh(((y-base)*gain+.35*(base-avg)+.45*(y-near[i]))/56)+fine
  for(let c=0;c<3;c++){
   const chroma=raw[i][c]-y-(mean[c]-avg)
   pixels[p+c]=Math.round(clamp(target[c]+l+.88*chroma,255))
  }
 }
}
tiles.forEach(tile)
fs.mkdirSync('assets/field',{recursive:true})
fs.writeFileSync('assets/field/joint.jpg',jpeg.encode({data:pixels,width:side,height:side},95).data)
