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
  if(full){
   // End elevation (Li Wenbo): a blade-like curl above the wide cheeks.
   // Narrow the complete section before fusing the shell.
   const p=geo.attributes.position
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i)
    const neck=Math.min(1,Math.max(0,(205-y)/64))
    const spine=Math.min(1,Math.max(0,(107-x)/38))
    const width=1-.42*neck-.31*spine*(1-neck)
    p.setZ(i,p.getZ(i)*width)
   }
  }
  const {geom}=fire(geo,full?{resolution:196,target:2450,passes:6}:{resolution:112,target:556})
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
 // The lower lip and tongue sit proud of a recessed clay cheek. Match
 // the measured divisions at the upper roll and sill of the relief field.
 const {band,finishMesh}=sculpture(g,(x,y,z)=>{
  const front=Math.min(1,Math.max(0,(x-80)/34))
  const curl=Math.min(1,Math.max(0,(y-155)/60))
  const end=Math.min(1,Math.max(0,(76-x)/19,(x-175)/18))
  const u=2*(x-27)+.09*z+end*(x>175?-1:1)*(.65*Math.abs(z)+5)
  const v=2*(y-74+front*curl*(19+.21*(y-212)))+.10*z+end*.19*z
  return [((east?384:0)+u)/1024,Math.min(504,v)/768]
 })
 const hook=east?
  [[104,112,12,15],[100,119,10,13],[99,127,6,9],[100,130,3,6]]:
  [[108,116,14,16],[106,125,13,15],[110,131,10,13],[117,134,6,9],[121,131,3,5]]
 band([[102,293,27,29],[98,274,29,32],[96,244,27,36],[100,219,31,37],
  [107,197,34,29],[124,177,30,27],[139,155,23,24],[145,133,21,22],
  [140,118,19,21],[130,111,16,19],[117,110,15,16],...hook],16)
 // East lacks the projecting hilt seen on the west. Compare Dule temple
 // roof scape 2011 11, the 2020 elevation and the winter view (full14).
 band([[48,243,5,16],[61,218,9,25],[64,202,9,24],[89,193,8,22],[108,182,6,19],[121,161,3,12]],10,.87)
 if(!east){
  band([[83,209,5,5],[75,190,7,7],[71,185,5,5],[64,173,4,4],[62,168,7,7],[60,163,5,6]],8,.35)
  for(let i=0;i<3;i++)band([[66+i*3,177+i*6,5,5],[67+i*3,179+i*6,5,5]],7,.62)
 }
 // Ridge cap inside the mouth, with the nose just overhanging its top.
 band([[79,215,17,27],[114,212,21,36],[145,211,13,36],[171,205,12,31],
  [183,198,12,28],[193,200,10,24],[200,194,3,16]],12,1.08)
 band([[100,226,14,30],[125,226,14,30],[148,225,15,30],[170,225,15,29]],11,.47)
 for(const y of [237,248,260])
  band([[103,y,13,28],[132,y,15,28],[154,y,15,28],[170,y,13,28]],11,.44)
 band([[93,270,17,34],[120,268,13,36],[147,267,8,35],[161,268,6,29],[167,264,3,25]],10,.73)
 for(const side of [-1,1]){
  const strip=(rows,t=1,n=8)=>band(rows.map(([x,y,r,z,d=r])=>[x,y,r,d,z*side]),n,t)
  // S-curved tongue, lower rolled lip and the upper border of the recess.
  strip([[112,230,5,30],[120,232,4,32],[130,237,4,31],[141,236,4,30],
   [150,241,3,29],[159,243,1.7,27]],1.35)
  strip([[104,229,5,35],[112,251,6,34],[126,260,5,34],[142,264,5,33],[161,265,4,28]],1.24)
  strip([[111,235,6,34],[121,220,6,34],[136,217,5,36],[151,214,5,34],[170,205,5,31]],1.27)
  strip([[122,218,4,35],[136,216,4,39],[153,214,4,35],[166,208,3,33]],.51)
  strip([[89,203,6,26],[118,208,11,36],[147,205,8,39],[166,201,7,34],[182,191,7,30],[196,195,4,26]],1.08)
  strip([[68,208,4,22],[101,193,7,31],[120,183,10,34],[141,193,8,29],[151,203,3,28]],1.14)
  strip([[119,196,4,41],[129,193,10,41],[139,197,5,39]],.55,10)
  strip([[125,194,2,50],[129,193,5,51],[132,193,3,49]],.14)
  strip([[175,192,4,34],[181,190,5,36],[188,192,2,35]],.42)
  strip([[128,207,6,41],[104,213,8,38],[87,222,6,36],[73,239,6,30],[83,250,4,33],[92,241,2,35]],1.04)
  strip([[60,246,4,25],[74,257,5,29],[91,265,7,33],[99,278,4,32]],.98)
  strip([[58,221,6,17],[62,207,9,20],[90,195,5,28],[117,179,4,24],[135,151,2,21]],.88)
  strip([[148,155,2,21],[149,135,4,19],[142,119,3,19],[129,111,1,16]],1.17)
  for(let j=0;j<4;j++)strip([[92+j*8,195-9*j,3,24],[103+j*8,199-9*j,5,29-j*2],[113+j*8,197-9*j,2,31-j*2]],.91)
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
   else{
    // Both rows are south-face photographs. The western row reads from
    // the mouth towards the middle, the eastern row in reverse order.
    const east=path[0][0]>0
    uv.push((12+1000*(east?u:1-u))/1024,((east?652:524)+k*103)/768)
   }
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
