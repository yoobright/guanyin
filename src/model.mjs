import * as T from 'three'
import fs from 'node:fs'
import {roofs} from './roofs.mjs'
const {bracket}=await import('./brackets.mjs').catch(e=>{if(process.env.STUDY)return {bracket:()=>new T.Group()};throw e})
const letters=JSON.parse(fs.readFileSync('assets/maps/letters.json'))
const V=T.Vector3,pi=Math.PI
let seed=984
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const palette={}
for(const [key,hex,tex] of [
 ['wood',0x895f46],['red',0x994f3b],['dark',0x613624],['faded',0xab815c],['end',0xe0ba83],
 ['teal',0x5c6961],['gold',0xe3bd79],['iron',0x493c2d,'stone'],['bronze',0xa98755,'stone'],
 ['terra',0xad5844,'wall'],['cream',0xf7dfb6,'wall'],['mural',0xd2a277,'wall'],['paint',0xb77852],
 ['blue',0x41617a],['green',0x304938],['ink',0x3e3326],['jade',0xa3af9b,'wall'],
 ['tile',0x777a7b,'tile'],['pantile',0x606467,'tile'],['ridge',0x88877e,'stone'],['edge',0xa49f92,'stone'],
 ['stone',0xd2c1a3,'stone'],['rock',0xaea08b,'stone'],['paving',0xbab19d,'stone'],['slate',0x867e70,'stone'],
 ['brick',0xa45842,'stone'],['bluegrey',0x687877],['deep',0x49271f]
]){let m=new T.MeshStandardMaterial({color:hex,roughness:.86});m.name=key;m.userData.tex=tex||'timber';palette[key]=m}
const unitBox=new T.BoxGeometry(),unitY=new V(0,1,0),unitX=new V(1,0,0)
const cache=new Map()
function group(parent,x=0,y=0,z=0,rot=0){let o=new T.Group();o.position.set(x,y,z);o.rotation.y=rot;parent?.add(o);return o}
function mesh(g,mat,geom,x=0,y=0,z=0){let o=new T.Mesh(geom,typeof mat==='string'?palette[mat]:mat);o.position.set(x,y,z);g.add(o);return o}
function box(g,m,x,y,z,w,h,d,div=0){
 let geo=unitBox
 if(div){const r=[w,h,d].map(a=>Math.ceil(a/div));let key=r.join('/')
 if(!cache.has(key))cache.set(key,new T.BoxGeometry(1,1,1,...r));geo=cache.get(key)}
 let o=mesh(g,m,geo,x,y,z);o.scale.set(w,h,d);return o
}
function cyl(g,m,x,y,z,r,h,R=r,n=16){
 let key=n+'-'+(R/r)
 if(!cache.has(key))cache.set(key,new T.CylinderGeometry(R/r,1,1,n,1))
 let o=mesh(g,m,cache.get(key),x,y,z);o.scale.set(r,h,r);return o
}
function orb(g,m,x,y,z,w,h,d,seg=8){
 let k='orb'+seg;if(!cache.has(k))cache.set(k,new T.SphereGeometry(1,seg,Math.max(4,seg/2)))
 let o=mesh(g,m,cache.get(k),x,y,z);o.scale.set(w,h,d);return o
}
function beam(g,m,a,b,h,d=h,round=false){
 let p=new V(...a),q=new V(...b),mid=p.clone().lerp(q,.5),len=p.distanceTo(q),dir=q.sub(p).normalize()
 let o=round?cyl(g,m,...mid.toArray(),h/2,len,d/2,10):box(g,m,...mid.toArray(),len,h,d)
 if(round)o.quaternion.setFromUnitVectors(unitY,dir)
 else {
  let side=dir.clone().cross(unitY)
  if(side.lengthSq()<.00001)side.set(0,0,1)
  else side.normalize()
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir,side.clone().cross(dir),side))
 }
 return o
}
function frame(g,m,x,y,z,w,h,b,d){
 for(let s of [-1,1]){
 box(g,m,x+s*(w-b)/2,y,z,b,h,d);box(g,m,x,y+s*(h-b)/2,z,w-2*b,b,d)
 }}
function lathe(g,m,x,y,z,pts,n=16){
 return mesh(g,m,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),x,y,z)
}
function faceSides(g,X,Z,fn){
 for(let i=0;i<4;i++){
  const w=i%2?Z:X,d=i%2?X:Z,s=group(g,0,0,0,i*pi/2)
  s.translateZ(d)
  fn(s,w,d,i)
 }
}
const root=group(),layers={}
for(let s of ['base','hall','skirt','mezzanine','gallery','upper','roof','statue']){let node=layers[s]=group(root);node.name=s}
const {base,hall,skirt,mezzanine,gallery,upper,roof}=layers
const xs=[-10.115,-6.725,-2.375,2.375,6.725,10.115],zs=[-7.13,-3.74,0,3.74,7.13]
const bottom=.9,deck=11.04,cap=[5.1,9.21,14.52],innerX=[-6.725,-2.375,2.375,6.725],innerZ=[-3.74,0,3.74]
function stonework(g,X,Z,z0){
 const pl=group(g,0,0,z0)
 box(pl,'slate',0,.39,0,2*X-.13,.78,2*Z-.13)
 for(let j=0;j<4;j++){
  let h=[.25,.23,.23,.19][j],y=[.125,.365,.595,.805][j],dx=j===3?.065:0
  faceSides(pl,X+dx,Z+dx,(side,w,d,i)=>{
   let n=Math.ceil(w*2/(j===3?1.88:1.13))
   let x=-w+(i%2?.28:0),end=-x
   for(let k=0;k<n;k++){
    let l=(end-x)/(n-k)*(k===n-1?1:.77+.46*rand())
    box(side,j===3?'paving':rand()>.33?'stone':'rock',x+l/2,y,-.14+rand()*.011,l-.013,h-.011,.28,.75)
    x+=l
   }
  })
 }
 const nx=Math.ceil(2*X/1.4),nz=Math.ceil(2*Z/.84),w=(2*X-.45)/nx,d=(2*Z-.45)/nz
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(pl,rand()<.18?'rock':'paving',(i+.5-nx/2)*w,.813,(j+.5-nz/2)*d,w-.009,.171+rand()*.004,d-.009)
}
stonework(base,13.35,10.30,0)
const moon=group(base);moon.scale.y=8/9
stonework(moon,8.13,3.81,14.161)
function steps(x,z,angle,w,front=true){
 const a=group(base,x,0,z,angle)
 if(front)a.scale.y=8/9
 for(let j=0;j<5;j++){
 let n=Math.ceil(w/1.36)
 for(let i=0;i<n;i++)box(a,'rock',(i-(n-1)/2)*w/n,(5-j)*.090,.19+j*.444,w/n-.007,(5-j)*.18-.005,.443)
 box(a,'paving',0,(5-j)*.18-.03,.38+j*.444,w,.052,.046)
 }
 for(let sign of [-1,1]){
 let u=sign*(w+.31)/2
 beam(a,'stone',[u,.87,-.025],[u,.04,2.31],.18,.32)
 for(let j=0;j<5;j++)box(a,'rock',u,(5-j)*.086,.195+j*.444,.31,(5-j)*.172,.44)
 }}
steps(0,18.03,0,5.66);steps(0,-10.34,pi,4.22,false)
for(let s of [-1,1])steps(8.18*s,11.63,s*pi/2,1.78)
function foot(g,x,z,r){
 lathe(g,'rock',x,.889,z,[[0,0],[r*1.44,0],[r*1.48,.044],[r*1.43,.106],[r*1.29,.133],[r,.136],[0,.136]],16)
}
function pillar(g,x,z,low,high,r,inner=false){
 if(low===bottom){foot(g,x,z,r);low+=.12}
 let h=high-low
 lathe(g,inner?'wood':'red',x,low,z,[[0,0],[r,0],[r*1.018,.1],[r*1.012,h*.39],[r*.984,h*.74],[r*.93,h*.96],[r*.89,h],[0,h]],16)
 cyl(g,'dark',x,high-.052,z,r*.96,.106)
}
function lattice(g,x,y,w,h,z,step){
 let pane=group(g,x,y,z)
 frame(pane,'faded',0,0,0,w,h,.035,.035)
 for(let sign of [-1,1])for(let k=-Math.floor((w+h)/2/step);k<=Math.floor((w+h)/2/step);k++){
  let c=k*step,x0=Math.max(-w/2,-h/2-c),x1=Math.min(w/2,h/2-c)
  if(x1-x0<.02)continue
  let o=box(pane,'paint',(x0+x1)/2,sign*((x0+x1)/2+c),sign*.009,(x1-x0)*1.4142,.029,.026)
  o.rotation.z=sign*pi/4
 }
}
function doors(g,w,h,isHigh,open){
 let gap=.185,W=w-2*gap,leaf=W/4

 for(let s of [-1,1])box(g,'wood',s*(W/2-.06),h/2,0,.12,h,.3)
 let trans=isHigh?0:.69,H=h-trans-.18
 box(g,'wood',0,h-.083,0,W,.166,.31)
 box(g,'dark',0,.075,0,W,.15,.38)
 if(!isHigh){
  let tw=(W-.3)/3
  box(g,'wood',0,H+.025,0,W,.12,.27)
  for(let i=-1;i<=1;i++){
   let y=H+trans/2+.034
   frame(g,'red',tw*i,y,0,tw,trans-.04,.085,.156)
   lattice(g,tw*i,y,tw-.17,trans-.20,0,.156)
  }
 }
 for(let i=0;i<4;i++){
 let j=group(g,(i-1.5)*leaf,.125,.038)
 if(open&&(i===1||i===2)){
  let sign=i===1?-1:1
  j.position.x=sign*(W/2-.15)
  j.position.z=-leaf/2-.09
  j.rotation.y=sign*pi/2
 }
 let a=leaf-.024,b=H-.14,mid=b*(isHigh?.25:.42)
 frame(j,'red',0,b/2,0,a,b,.095,.12)
 box(j,'red',0,mid/2,-.019,a-.18,mid,.064)
 frame(j,'paint',0,mid/2,.018,a-.2,mid-.17,.051,.043)
 box(j,'red',0,mid,0,a-.16,.095,.121)
 let th=b-.32-mid
 frame(j,'wood',0,mid+th/2+.047,.014,a-.18,th,.041,.074)
 lattice(j,0,mid+th/2+.047,a-.245,th-.08,.024,isHigh?.14:.148)
 box(j,'red',0,b-.16,0,a-.17,.17,.084)
 box(j,'faded',0,b-.222,.047,a-.18,.022,.01)
 if(i===1||i===2)orb(j,'bronze',i===1?a/2-.08:-a/2+.08,mid-.055,.085,.052,.072,.03)
 }
}
function label(g,ch,x,y,z,w,h,m){
 const path=new T.ShapePath()
 for(const [cmd,...args] of letters[ch]){
  if(cmd==='Z'){path.currentPath.closePath();continue}
  path[({M:'moveTo',L:'lineTo',C:'bezierCurveTo',Q:'quadraticCurveTo'})[cmd]](...args)
 }
 // Assign each inner contour to the smallest enclosing stroke. The order of
 // the font's contours is independent of their nesting.
 const loops=path.subPaths.map(p=>({p,xy:p.getPoints(5),area:T.ShapeUtils.area(p.getPoints(5))}))
 const solids=loops.filter(t=>t.area>0).sort((a,b)=>a.area-b.area)
 for(let a of solids){a.s=new T.Shape();a.s.curves=a.p.curves}
 for(let hole of loops.filter(t=>t.area<0)){
  const {x,y}=hole.xy[0]
  const shell=solids.find(({xy})=>{
   let inside=false
   for(let j=0,k=xy.length-1;j<xy.length;k=j++){
    let a=xy[j],b=xy[k]
    if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside
   }
   return inside
  })
  if(shell)shell.s.holes.push(hole.p)
 }
 const geo=new T.ExtrudeGeometry(solids.map(t=>t.s),{depth:1,bevelEnabled:false,curveSegments:3})
 geo.center();geo.computeBoundingBox()
 const dims=geo.boundingBox.getSize(new V())
 let o=mesh(g,m,geo,x,y,z)
 o.scale.set(w/dims.x,h/dims.y,.025)
}
function board(g,high,y,z){
 const b=group(g,0,y,z);b.rotation.x=high?.26:.14
 let w=high?2.45:3.22,h=high?2.86:1.36
 box(b,'dark',0,0,0,w,h,.166)
 box(b,high?'jade':'blue',0,0,.09,w-.24,h-.24,.04,.31)
 frame(b,high?'wood':'faded',0,0,.134,w,h,.13,.107)
 frame(b,'bronze',0,0,.18,w-.19,h-.19,.031,.038)
 frame(b,'gold',0,0,.152,w-.305,h-.305,.021,.026)
 for(let sign of [-1,1]){
  for(let j=0;j<7;j++)orb(b,'bronze',sign*(w/2-.04),(.5-j/6)*(h-.1),.147,.073,.09,.06)
  beam(b,'dark',[sign*(w/2-.13),h/2-.13,0],[sign*(w/2-.13),h/2+.17,-.33],.08)
 }
 if(high){
  for(let [i,c] of Array.from('觀音之閣').entries())label(b,c,i<2?.532:-.532,i%2?-.58:.58,.121,.916,1.05,'green')
  for(let j=-8;j<=8;j++)orb(b,'faded',j*.129,-h/2+.035,.09,.1,.105+.15*Math.cos(pi*j/16)**4,.06)
 }else for(let [i,c] of Array.from('具足圓成').entries())label(b,c,(1.5-i)*.68,0,.121,.59,.796,'gold')
}
const bcache={}
function setBracket(side,type,pos,x,y,z){
 let key=type+pos
 let u=bcache[key]??=bracket(T,type,pos,palette)
 let o=u.clone();o.position.set(x,y,z);side.add(o)
}
function wallFloor(k){
 let g=[hall,mezzanine,upper][k],scale=[1,.985,.937][k],X=10.115*scale,Z=7.13*scale,kind=['lower','deck','upper'][k]
 let f=[bottom,7.56,deck][k],top=cap[k],h=top-f,high=k===2
 faceSides(g,X,Z,(side,w,d,i)=>{
  let axis=(i%2?zs:xs).map(x=>x*scale)
  const jump=[1.72,1.22,1.87][k],rise=[1.95,1.34,2.10][k],W=2*(w+jump)
  box(side,'wood',0,top-.23,0,w*2,.43,.36,.89)
  box(side,'dark',0,top+.028,0,w*2+.18,.105,.41)
  box(side,'wood',0,top+rise+.121,jump,W,.244,.29,.87)
  box(side,'dark',0,top+rise+.272,jump,W+.07,.061,.35)
  if(k!==1)cyl(side,'paint',0,top+rise+.394,jump,.13,W+.16,.13,12).rotation.z=pi/2
  const reach=[.86,.81,.935][k]
  box(side,'wood',0,top+[1.74,1.17,1.86][k],reach,2*(w+reach),k===1?.19:.24,.17)
  box(side,'dark',0,top+rise/2,-.184,w*2,rise+.18,.17,.8)
  for(let l=k===1?0:1;l<3;l++){
   box(side,l===1?'dark':'wood',0,top+.68+l*.322,0,w*2+.15,.31,.307)
  }
  if(k!==1)box(side,'dark',0,top+1.811,0,w*2+.34,.655,.358)
  for(let j=1;j<axis.length;j++){
   let x=axis[j],ww=x-axis[j-1],mid=x-ww/2,last=j===axis.length-1
   pillar(side,x,0,f,top,k===0?.24:.224)
   setBracket(side,kind,last?'corner':'column',x,top,0)
   if(k===1||k===2&&j>1&&!last)setBracket(side,kind,'middle',mid,top,0)
   let bay=group(side,mid,f,0)
   let door=i===0&&j>=2&&j<=4 || i===2&&j===3
   if(door&&k!==1)doors(bay,ww,h-.424,high,i===0)
   else{
    box(bay,k===1?'mural':'terra',0,(h-.24)/2,-.04,ww-.225,h-.24,.37,.45)
    if(k!==1){
     box(bay,'cream',0,h-.592,.154,ww-.39,.278,.034,.48)
     if(k===0)for(let r=0;r<5;r++){
      let n=r%2?7:8
      for(let t=0;t<n;t++)box(bay,'brick',(t-(n-1)/2)*(ww-.346)/n,.056+r*.112,.134,(ww-.36)/n-.009,.104,.07)
     }
    }
   }
   // Polychrome infill, with a small central reserve and stepped edges.
   let xw=ww-.37,fill=group(side,0,0,-.175)
   box(fill,k===1?'mural':'cream',mid,top+.367,.016,xw,.69,.25,.47)
   box(fill,'paint',mid,top+.24,.147,xw-.31,.384,.032)
   box(fill,'mural',mid,top+.217,.166,xw-.49,.256,.025)
   for(let t of [-1,1]){
    box(fill,'bluegrey',mid+t*xw*.30,top+.352,.189,xw*.25,.048,.022)
    orb(fill,'teal',mid+t*xw*.21,top+.312,.18,.096,.074,.025)
   }
   if(k===0){
    orb(fill,'paint',mid,top+.305,.198,.328,.178,.026)
    orb(fill,'cream',mid,top+.305,.214,.222,.115,.024)
    orb(fill,'bluegrey',mid,top+.309,.236,.12,.072,.021)
   }
  }
  if(i===0&&k!==1){
   board(side,high,high?15.20:5.485,high?1.98:1.215)
   if(!high)for(let s of [-1,1]){
    box(side,'ink',s*2.375,2.984,.294,.342,3.32,.089)
    frame(side,'bronze',s*2.375,2.984,.34,.321,3.232,.014,.01)
   }
  }
 })
 // 10 inner posts encircle the full-height central well.
 faceSides(g,6.725,3.74,(side,w,d,i)=>{
  let axis=i%2?innerZ:innerX
  box(side,'wood',0,top-.177,0,w*2,.355,.34,.85)
  box(side,'dark',0,top+1.476,0,w*2+.3,.298,.44)
  box(side,'red',0,top+1.51,.96,w*2+2.1,.36,.387)
  for(let j=1;j<axis.length;j++){
   let x=axis[j]
   pillar(side,x,0,f,top,.293,true)
   setBracket(side,'inner','column',x,top,0)
   let len=[7.13,7.13*.985,7.13*.937][k]*(i%2?10.115/7.13:1)-d
   box(side,'wood',x,top+1.27,len/2,.345,.51,len+.44)
   if(k===1){
    let a=axis[j-1]
    beam(side,'red',[a+.2,f+.06,0],[x-.21,top-.22,0],.192,.203)
    beam(side,'red',[a+.21,top-.22,.12],[x-.21,f+.06,.12],.163,.15)
   }
  }
 })
}
for(let k=0;k<3;k++)wallFloor(k)
function ring(g,X,Z,x,z,y,thick,mat){
 // Use separate floor strips so each flight emerges through an opening.
 let minZ=g===mezzanine?-4.43:-3.63,maxZ=g===mezzanine?-1.18:-.085
 function slab(a,b,c,d){if(b-a>.001&&d-c>.001)box(g,mat,(a+b)/2,y,(c+d)/2,b-a,thick,d-c,.89)}
 slab(-x,x,-Z,-z);slab(-x,x,z,Z);slab(x,X,-Z,Z)
 slab(-X,-8.80,-Z,Z);slab(-7.38,-x,-Z,Z)
 slab(-8.80,-7.38,-Z,minZ);slab(-8.80,-7.38,maxZ,Z)
 for(let x0 of [-8.83,-7.35])box(g,'dark',x0,y-.18,(minZ+maxZ)/2,.165,.26,maxZ-minZ+.4)
}
ring(mezzanine,10.07,7.12,5.94,3.29,7.37,.38,'wood')
ring(gallery,11.32,8.45,5.86,3.24,10.878,.324,'wood')
function railing(p,x0,x1,y,z,posts,small=false){
 let w=x1-x0,x=(x1+x0)/2,mat=small?'wood':'red'
 box(p,mat,x,y+.165,z,w,.174,.142)
 box(p,'dark',x,y+.236,z,w,.036,.164)
 box(p,mat,x,y+.921,z,w,.086,.125)
 box(p,'faded',x,y+.974,z,w,.031,.122)
 for(let j=0;j<posts;j++){
  let xpos=x0+w*j/posts
  if(j===0||small){
   box(p,mat,xpos,y+.545,z,.142,1.09,.143)
   cyl(p,'bronze',xpos,y+1.119,z,.1,.096,.067,8)
   orb(p,'bronze',xpos,y+1.205,z,.066,.102,.066)
  }else{
   box(p,'faded',xpos,y+.57,z,.071,.7,.073)
   box(p,'paint',xpos,y+.727,z,.162,.237,.115)
   box(p,'bronze',xpos,y+.79,z+.064,.205,.075,.029)
   cyl(p,'end',xpos,y+.544,z,.047,.13,.098,8)
  }
 }
}
faceSides(gallery,11.32,8.45,(side,w,d,i)=>{
 function edge(a,b,z){
  for(let [y,h,depth,mat] of [[10.703,.245,.247,'red'],[10.865,.104,.261,'teal'],[10.957,.084,.345,'faded'],[11.018,.042,.383,'dark']])box(side,mat,(a+b)/2,y,z,b-a,h,depth)
  railing(side,a,b,deck,z,Math.round((b-a)/1.03))
 }
 if(i===0){
  box(side,'wood',0,10.86,.285,4.96,.36,.71)
  edge(-w,-2.4,0);edge(-2.4,2.4,.65);edge(2.4,w,0)
  for(let s of [-1,1]){
   box(side,'red',s*2.4,10.79,.324,.2,.37,.68)
   box(side,'red',s*2.4,deck+.936,.324,.116,.106,.679)
   box(side,'red',s*2.4,deck+.49,s>0?.65:0,.162,1.09,.155)
  }
 }else edge(-w,w,0)
})
for(let g of [gallery,mezzanine])faceSides(g,5.97,3.335,(side,w,d,i)=>railing(side,-w,w,g===gallery?deck:7.56,0,i%2?6:11,true))
// Two flights along the western side of the well.
for(let j=0;j<2;j++){
 let g=j?mezzanine:hall,lo=j?7.56:bottom,hi=j?deck:7.56,steps=j?15:27,z0=j?-4.52:4.4,z1=j?-.1:-4.4,x=-8.09
 for(let k=0;k<steps;k++)box(g,'wood',x,lo+(hi-lo)*(k+1)/steps-.074,z0+(z1-z0)*(k+.5)/steps,1.19,.144,.389)
 for(let s of [-1,1])beam(g,'dark',[x+.51*s,lo-.034,z0],[x+.51*s,hi-.21,z1],.219,.125)
}
for(let s of [-1,1])for(let t of [-1,1]){
 let x=11.74*s,z=8.82*t
 foot(hall,x,z,.185)
 pillar(hall,x,z,1.008,7.335,.153)
 pillar(upper,x*.96,z*.956,8.6,16.72,.145)
 for(let [g,y,sc] of [[hall,7.24,1],[upper,16.63,.96]]){
  for(let i=0;i<3;i++)cyl(g,i===1?'bronze':'wood',x*sc,y-.09*i,z*(sc===1?1:.956),.263-.034*i,.115,.272-.034*i,12)
 }
}
roofs({T,group,box,cyl,mesh,orb,beam,lathe,faceSides,rand,roof,skirt,upper,palette})
if(!process.env.STUDY){
 let {statue}=await import('./statue.mjs')
 const fig=statue(T);fig.position.set(0,.901,-.37);layers.statue.add(fig)
}
export {root}
