// Ridge elevations use the springing of the uppermost tile course as zero.
// The chīwěn profile follows the west end of Liang's fig. 53. Station
// coordinates are registered to the west-end crop of the 2020 south face.
import * as T from 'three'
import {fire,stations} from './earthen.mjs'
const finish=new T.MeshStandardMaterial({vertexColors:true})
finish.userData.tex='crest'
const {sin,cos,PI}=Math
function sculpture(parent,project){
 const pos=[],rgb=[],indices=[]
 function add(x,y,z,t){
  pos.push(x,y,z);rgb.push(t,t,t)
  return pos.length/3-1
 }
 // Sweep an elliptical section in the plane of the curl, varying the
 // thickness normal to the gable. The two cheeks have independent relief.
 function band(rows,n=9,tone=1){
  rows=stations(rows.map(([x,y,r,d=r,z=0,l=1])=>[x,y,r,d,z,l]),5,2)
  n=Math.max(16,n*2)
  let prev
  for(let j=0;j<rows.length;j++){
   const [x,y,r,d=r,z=0,l=1]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)]
   const vx=b[0]-a[0],vy=b[1]-a[1],length=Math.hypot(vx,vy)
   const ring=[]
   for(let k=0;k<n;k++){
    const u=k*2*PI/n
    ring.push(add(x-vy*r*cos(u)/length,y+vx*r*cos(u)/length,z+d*sin(u),l*tone))
   }
   if(prev)for(let k=0;k<n;k++){
    const i=(k+1)%n
    indices.push(prev[k],prev[i],ring[k],prev[i],ring[i],ring[k])
   }
   if(!j||j===rows.length-1){
    const p=add(x,y,z,l*tone)
    for(let k=0;k<n;k++)indices.push(p,ring[(k+(j?0:1))%n],ring[(k+(j?1:0))%n])
   }
   prev=ring
  }
 }
 function finishMesh(full=false){
  const geo=new T.BufferGeometry()
  for(const [key,arr,d] of [['position',pos,3],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,d))
  geo.setIndex(indices)
  const {geom}=fire(geo,full?{resolution:196,target:2570,passes:7}:{resolution:112,target:576})
  const points=geom.attributes.position,uv=[]
  for(let i=0;i<points.count;i++)uv.push(...project(points.getX(i),points.getY(i),points.getZ(i)))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.userData.fixed=true
  const o=new T.Mesh(geom,finish)
  parent.add(o)
  return o
 }
 return {band,finishMesh}
}
export function dragonEnd(g,s,a,y){
 const east=s===1
 // Match the foreshortened jaw and the eye in the elevated projection.
 const {band,finishMesh}=sculpture(g,(x,y,z)=>{
  const lip=Math.exp(-(((y-213)/24)**2))
  const u=2*(x-27)+.065*z+35*lip*Math.exp(-(((x-125)/38)**2))
  const v=2*(y-74)+.055*z+34*lip*Math.min(1,Math.max(0,(x-86)/33))
  return [((east?384:0)+u)/1024,v/768]
 })
 // Dark mask below, long curved back, and a tight outward scroll.
 band([[105,314,36,31],[104,288,42,34],[107,252,46,37],[105,221,44,36],
  [108,198,39,32],[124,177,28,27],[139,155,23,24],[145,133,21,22],
  [140,118,19,21],[130,111,16,19],[117,111,15,16],[109,117,13,14],
  [109,125,10,11],[114,130,7,8],[118,130,4,6],[120,129,2,3]],16)
 // Dorsal crest and sword handle.
 band([[48,243,5,16],[61,218,9,25],[89,199,8,22],[108,182,6,19],[121,161,3,12]],10,.87)
 band([[83,209,5,5],[71,185,4,4],[64,173,4,4],[63,169,7,7],[61,164,4,4]],8,.35)
 for(let i=0;i<3;i++)band([[68+i*3,177+i*6,5,5],[69+i*3,179+i*6,5,5]],7,.62)
 // The lower jaw and lips turn over the ridge cap. No exposed flat
 // billboard or rectangular cutout closes the mouth.
 band([[79,235,15,27],[115,231,26,38],[150,221,17,39],[179,212,15,34],[193,212,11,28],[200,206,4,16]],12,1.08)
 band([[91,290,13,35],[121,290,11,43],[146,284,8,36],[159,276,5,32],[163,269,3,30]],10,.77)
 for(const side of [-1,1]){
  const strip=(rows,t=1,n=8)=>band(rows.map(([x,y,r,z,d=r])=>[x,y,r,d,z*side]),n,t)
  strip([[82,213,6,26],[116,221,12,36],[152,219,9,39],[177,204,10,33],[188,204,5,26]],1.08)
  strip([[99,249,7,37],[119,246,7,41],[142,235,5,39],[156,233,3,36]],.48)
  strip([[104,268,3,37],[117,278,5,42],[133,282,5,41],[153,278,3,35],[161,270,2,30]],1.25)
  strip([[71,216,3,22],[99,205,7,31],[118,197,11,34],[139,205,8,29],[151,216,3,28]],1.14)
  strip([[115,210,4,42],[125,207,11,41],[135,211,5,39]],.55,10)
  strip([[121,208,2,52],[125,207,5,52],[128,207,3,52]],.14)
  strip([[173,211,4,36],[179,209,6,38],[185,211,2,36]],.42)
  strip([[137,232,2,36],[144,231,6,39],[144,249,1,36]],1.24)
  strip([[129,217,6,41],[103,221,8,38],[85,231,6,36],[71,245,6,30],[82,258,4,33],[91,249,2,35]],1.04)
  strip([[60,252,4,25],[73,266,5,29],[92,277,8,33],[99,299,4,32]],.98)
  strip([[58,226,6,17],[62,214,9,20],[90,201,5,28],[117,179,4,24],[135,151,2,21]],.88)
  strip([[148,155,2,21],[149,135,4,19],[142,119,3,19],[129,111,1,16]],1.17)
  for(let j=0;j<4;j++)strip([[92+j*8,202-9*j,3,24],[103+j*8,206-9*j,5,29-j*2],[113+j*8,204-9*j,2,31-j*2]],.91)
 }
 const o=finishMesh(true)
 // Width and height are independent of the depth of the neck.
 o.name=east?'东正吻':'西正吻'
 o.scale.set(.0084,-.0086,-.0087)
 o.rotation.y=east?PI:0
 o.position.set(s*(a-.025),y+.0086*314-.035,0)
 o.translateX(-112*.0084)
}
// Each side has ten relief panels between the mouth and the central bay.
export function panels(g,path,depth,h,center=false){
 const points=[],uv=[],indices=[]
 for(let i=0;i<path.length;i++){
  const [x,y,z]=path[i]
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   points.push(x,y+h*(.5-k),z+depth*(j-.5))
   const u=i/(path.length-1)
   if(center)uv.push((788+213*u)/1024,(377+119*k)/768)
   else uv.push((12+1000*u)/1024,(j*128+524+k*103)/768)
   if(i&&k){
    const b=i*4+j*2
    if(j)indices.push(b-4,b-3,b,b-3,b+1,b)
    else indices.push(b-4,b,b-3,b-3,b,b+1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals();geo.userData.fixed=true
 const o=new T.Mesh(geo,finish);o.name='正脊花板';g.add(o)
}
export function pavilion(g,top,{group,box,cyl,orb,lathe,beam}){
 const b=group(g,0,top,0)
 box(b,'ridge',0,.527,0,.43,.458,.51)
 panels(b,[[-.188,.533,0],[.188,.533,0]],.52,.385,true)
 box(b,'mortar',0,.766,0,.473,.038,.55)
 box(b,'lip',0,.825,0,.39,.085,.4)
 box(b,'edge',0,.88,0,.48,.112,.49)
 box(b,'lime',0,1.136,0,.372,.444,.346)
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   cyl(b,'mortar',s*.186,1.132,t*.174,.024,.512,.024,7)
   box(b,'slate',s*.18,1.324,t*.173,.088,.095,.084)
   beam(b,'ridge',[s*.313,1.406,t*.313],[s*.078,1.61,t*.078],.065,.054)
  }
  box(b,'slate',0,1.125,s*.175,.117,.301,.018)
  box(b,'slate',s*.187,1.125,0,.018,.301,.117)
  // Paired open mouths, turned towards the pavilion.
  const {band,finishMesh}=sculpture(b,(x,y,z)=>[(800+x*183+z*36)/1024,(300-y*172+z*50)/768])
  band([[.447,.36,.065,.155],[.532,.425,.107,.192],[.548,.628,.112,.184],[.492,.764,.085,.165],[.397,.783,.062,.163],[.302,.801,.047,.155],[.259,.846,.026,.111]],9)
  band([[.53,.477,.094,.147],[.43,.461,.053,.134],[.341,.474,.043,.134],[.273,.521,.027,.119]],8)
  band([[.528,.715,.047,.078],[.556,.845,.042,.069],[.655,.928,.012,.018]],7)
  for(const k of [-1,1]){
   const z=k*.175
   band([[.56,.51,.043,.045,z],[.47,.634,.045,.055,z],[.48,.716,.071,.051,z],[.404,.741,.044,.043,z],[.318,.752,.024,.029,z]],8,1.37)
   band([[.532,.687,.024,.026,z*1.21],[.49,.695,.034,.032,z*1.21],[.47,.702,.025,.021,z*1.21]],7,.31)
   band([[.47,.428,.015,.025,z],[.404,.413,.022,.025,z],[.311,.439,.014,.015,z]],7,1.24)
  }
  const o=finishMesh()
  if(s<0)o.rotation.y=PI
 }
 box(b,'edge',0,1.367,0,.665,.077,.65)
 for(const s of [-1,1])for(let j=-4;j<=4;j++){
  const c=j*.069
  beam(b,'mortar',[c,1.43,s*.335],[c*.19,1.597,s*.085],.034,.032,true)
  beam(b,'mortar',[s*.335,1.43,c],[s*.085,1.597,c*.19],.034,.032,true)
 }
 box(b,'slate',0,1.427,0,.593,.075,.583)
 const cap=lathe(b,'edge',0,1.457,0,[[.414,0],[.232,.055],[.091,.169],[0,.185]],4)
 cap.rotation.y=PI/4
 cyl(b,'bronze',0,1.71,0,.019,.24,.012,8)
 orb(b,'slate',0,1.703,0,.055,.074,.055)
}
