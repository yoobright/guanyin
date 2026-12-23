// Rectify pigment into local coordinates on the wall. Coordinates are pixels
// in the uncropped originals identified in assets/field/sources.tsv.
import fs from 'node:fs'
import jpeg from 'jpeg-js'
import {width,height,pad,panels} from './facade-atlas.mjs'
const dir=process.argv[2]||'scratch/sources'
const image=Buffer.alloc(width*height*4,255)
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const load=n=>jpeg.decode(fs.readFileSync(dir+'/full'+n+'.jpg'),{useTArray:true,maxMemoryUsageInMB:1200})
const south=load(8),winter=load(14),angle=load(15)
function sample(im,x,y,k){
 const a=x%1,b=y%1,i=((x|0)+(y|0)*im.width)*4+k,j=i+4*im.width,p=im.data
 return ((1-a)*p[i]+a*p[i+4])*(1-b)+((1-a)*p[j]+a*p[j+4])*b
}
const lerp=(a,b,t)=>a+(b-a)*t
const mirror=(x,l,r)=>l+Math.abs(((x-l+r-l)%(2*(r-l))+2*(r-l))%(2*(r-l))-(r-l))
// Top left, top right, bottom right, bottom left. Fold only the margins
// hidden behind the curved roll ends. Do not project the dou onto the wall.
function paint(name,im,quad,{exposure=1,fix,colour=[1,1,1],contrast=1}={}){
 const [X,Y,w,h]=panels[name]
 const timber=['bare','ochre','green','timber','red','stone'].includes(name)
 const [a,b,c,d,e,f,g,i]=quad
 for(let j=0;j<h;j++)for(let t=0;t<w;t++){
  const u=clamp((t-pad)/(w-1-2*pad)),v=clamp((j-pad)/(h-1-2*pad))
  let x=lerp(lerp(a,c,u),lerp(g,e,u),v),y=lerp(lerp(b,d,u),lerp(i,f,u),v)
  if(fix)[x,y]=fix(x,y,u,v)
  // High-frequency grain from the full winter view of the same lintel.
  // Keep the original colour of each board and the horizontal grain axis.
  let grain=0
  if(timber){
   const gx=2806+u*290,gy=1949+v*24
   grain=sample(winter,gx,gy,1)-.25*(sample(winter,gx-2,gy,1)+sample(winter,gx+2,gy,1)
    +sample(winter,gx,gy-2,1)+sample(winter,gx,gy+2,1))
  }
  for(let k=0;k<3;k++){
   const m=sample(im,x,y,k)
   const blur=(sample(im,x+1.3,y,k)+sample(im,x-1.3,y,k)+sample(im,x,y-1.3,k)+sample(im,x,y+1.3,k))*.25
   let value=(m-132)*contrast+132+.36*(m-blur)+.45*grain
   if(name==='grey'){
    const l=.25*sample(im,x,y,0)+.6*sample(im,x,y,1)+.15*sample(im,x,y,2)
    value=(l-126)*.82+132+(value-m)*.5
   }
   image[((X+t)+(Y+j)*width)*4+k]=clamp(Math.round(value*exposure*colour[k]),0,255)
  }
 }
}
const field=(l,r,middle)=> (x,y,u,v)=>{
 const s=clamp((v-.67)*6)
 x=mirror(x,l-30*s,r+30*s)
 if(middle&&v<.268)y+=clamp((37-Math.abs(x-middle))/12)*(.268-v)*154
 return [x,y]
}
paint('lowerEast',south,[3370,2299,4000,2293,3998,2379,3370,2386],
 {fix:field(3448,3914,3670),exposure:.95,contrast:1.14})
paint('lowerOuter',south,[4068,2291,4540,2287,4540,2374,4068,2378],
 {fix:field(4140,4470),exposure:.95,contrast:1.09})
paint('lowerWest',south,[1391,2279,1781,2282,1781,2359,1391,2354],
 {fix:(x,y)=>[mirror(x,1420,1695),y],exposure:.93})
paint('lowerPlain',south,[4141,2289,4473,2286,4474,2373,4142,2379],
 {fix:(x,y)=>[mirror(x,4340,4472),y],exposure:.91})
// The north paint and grey dado are inferred from the observed colour
// zones using fragments of mortar and brick from the open southern sources.
paint('flaked',south,[1380,2282,1702,2284,1702,2361,1384,2355],
 {fix:(x,y)=>[mirror(x,1414,1692),y],exposure:.86,contrast:1.36,colour:[1,.81,.77]})
paint('grey',winter,[2835,2360,3164,2367,3168,2431,2836,2423],
 {colour:[.88,.89,.91]})
paint('upperEast',south,[3330,900,3938,894,3937,976,3330,981],
 {fix:field(3398,3876,3638),exposure:.95})
paint('upperOuter',south,[3998,893,4390,876,4396,965,4002,973],
 {fix:(x,y)=>[mirror(x,4092,4336),y],exposure:.95})
paint('upperWest',south,[1925,889,2524,900,2524,978,1925,969],
 {fix:field(1990,2455,2217),exposure:.95})
paint('upperPlain',south,[1460,883,1831,896,1833,965,1464,959],
 {fix:(x,y)=>[mirror(x,1532,1775),y],exposure:.94})
paint('deck',south,[3700,1572,3910,1572,3910,1635,3700,1638],
 {fix:(x,y)=>[mirror(x,3753,3880),y],exposure:.97})
paint('deckOuter',south,[4034,1574,4465,1566,4465,1622,4034,1636],
 {fix:(x,y)=>[mirror(x,4108,4398),y],exposure:.94})
// Both boards survive legibly in the same oblique photograph. Retain the
// actual brushwork, its uneven gilding and the dark edges of the boards.
paint('left',angle,[1876,2002,1908,2000,1904,2323,1873,2323],{contrast:1.12})
paint('right',angle,[2292,1972,2331,1970,2348,2316,2309,2318],{contrast:1.12})
paint('lime',south,[4113,2445,4113,2476,4518,2471,4518,2439])
paint('wash',winter,[2818,2016,3131,2017,3154,2355,2837,2351],
 {exposure:.94,colour:[.97,1.03,1.07],fix:(x,y,u,v)=>[mirror(x,2824+18*v,3120+23*v-32*clamp((v-.86)/.13)),y]})
paint('brick',winter,[2835,2360,3164,2367,3168,2431,2836,2423],{exposure:.87,colour:[1,1.01,1.05]})
paint('timber',south,[4090,2387,4518,2380,4517,2425,4090,2434],{exposure:.94,contrast:1.12})
paint('red',south,[3370,2394,3987,2387,3987,2429,3370,2442],{exposure:.93})
paint('ochre',south,[3484,2256,3567,2255,3567,2286,3484,2287],{exposure:.92})
paint('green',south,[1993,839,2180,841,2180,877,1993,872],{exposure:1.09})
paint('bare',south,[4212,2179,4402,2178,4402,2217,4212,2219],{exposure:1.09})
// The strip between the first row of dou is still visibly paler.
paint('stone',south,[4238,2245,4368,2244,4368,2282,4238,2284],{
 fix:(x,y,u,v)=>v<.33?[3485+89*u,2232+45*v]:[x,y],exposure:1.07})
paint('curb',south,[3390,1644,3990,1635,3990,1738,3390,1748],{exposure:1.04})
paint('upperWash',south,[4047,1040,4375,1031,4373,1144,4049,1148],{exposure:.88,colour:[1,.95,.95]})
fs.writeFileSync('assets/field/facade.jpg',jpeg.encode({width,height,data:image},91).data)
// The viewer requests photographic details only on opening the album.
for(const [id,im,x,y,w,h] of [
 [85,angle,870,2275,1190,502],[81,south,2394,325,1100,372],
 [82,south,2615,1710,1160,468],[83,winter,3185,514,468,329],
 [31,load(31),1275,272,752,517],[34,load(4),3670,1790,1060,1325],[68,south,3205,2015,1480,506],[75,angle,1530,1897,1220,525],[98,south,2200,1070,1600,548]]){
 const data=Buffer.alloc(w*h*4)
 for(let j=0;j<h;j++){
  const start=((y+j)*im.width+x)*4
  data.set(im.data.subarray(start,start+w*4),j*w*4)
 }
 fs.writeFileSync('public/photos/'+id+'.jpg',jpeg.encode({width:w,height:h,data},89).data)
}
