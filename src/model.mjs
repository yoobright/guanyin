import {entrance} from './doors.mjs'
import {galleryRail} from './gallery.mjs'
import {infill,wall,couplets} from './facade.mjs'
import {columns} from './columns.mjs'
import {paintBrackets} from './joint-uv.mjs'
import * as T from 'three'
import {plaque} from './plaques.mjs'
import {roofs} from './roofs.mjs'
const {bracket}=await import('./brackets.mjs').catch(e=>{if(process.env.STUDY)return {bracket:()=>new T.Group()};throw e})
const V=T.Vector3,pi=Math.PI
let seed=984
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const palette={}
for(const [key,hex,tex] of [
 ['wood',0x895f46],['red',0x994f3b],['dark',0x613624],['faded',0xab815c],['end',0xe0ba83],
 ['teal',0x5c6961],['gold',0xe3bd79],['iron',0x493c2d,'stone'],['bronze',0xa98755,'stone'],
 ['terra',0xad5844,'wall'],['cream',0xf7dfb6,'wall'],['mural',0xd2a277,'wall'],['paint',0xb77852],
 ['blue',0x41617a],['green',0x304938],['ink',0x3e3326],['jade',0xa3af9b,'wall'],
 ['tile',0xffffff,'tile'],['pantile',0xa39e95,'tile'],['ridge',0x88877e,'stone'],['lime',0xfffdf6,'stone'],['mortar',0xc8c3b7,'stone'],['lip',0xe2dfd7,'stone'],['ring',0xa79d92,'stone'],['wadang',0xd6d4ce,'wadang'],['edge',0xa49f92,'stone'],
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
const {foot,pillar}=columns({T,mesh,palette,bottom})
const doors=entrance({T,palette,mesh,group,box})
const bcache={}
function setBracket(side,type,pos,x,y,z){
 let key=type+pos
 let u=bcache[key]??=paintBrackets(bracket(T,type,pos,palette))
 let o=u.clone();o.position.set(x,y,z);side.add(o)
}
function wallFloor(k){
 let g=[hall,mezzanine,upper][k],scale=[1,.985,.937][k],X=10.115*scale,Z=7.13*scale,kind=['lower','deck','upper'][k]
 let f=[bottom,7.56,deck][k],top=cap[k],h=top-f,high=k===2
 faceSides(g,X,Z,(side,w,d,i)=>{
  let axis=(i%2?zs:xs).map(x=>x*scale)
  const jump=[1.72,1.22,1.87][k],rise=[1.95,1.34,2.10][k],W=2*(w+jump)
  box(side,'wood',0,top+rise+.121,jump,W,.244,.29,.87)
  box(side,'dark',0,top+rise+.272,jump,W+.07,.061,.35)
  if(k!==1)cyl(side,'paint',0,top+rise+.394,jump,.13,W+.16,.13,12).rotation.z=pi/2
  const reach=[.86,.81,.935][k]
  box(side,'wood',0,top+[1.74,1.17,1.86][k],reach,2*(w+reach),k===1?.19:.24,.17)
  // Set the recessed backing behind the painted registers.
  box(side,'dark',0,top+rise/2,-.229,w*2-.41,rise,.074,.89)
  for(let j=1;j<axis.length;j++){
   let x=axis[j],ww=x-axis[j-1],mid=x-ww/2,last=j===axis.length-1
   const buried=k===0&&(i%2?!last:i===2&&(j===1||j===4))
   pillar(side,x,0,f,top,k===0?.24:.224,false,buried)
   setBracket(side,kind,last?'corner':'column',x,top,0)
   const outer=j===1||last
   if(k===1){
    const position=outer?'cloudMiddle':i%2?'gableMiddle':i===0&&j===3?'projectingMiddle':'middle'
    setBracket(side,kind,position,mid,top,0)
   }else if(!outer)setBracket(side,kind,k===0&&i%2?'gableMiddle':'middle',mid,top,0)
   let bay=group(side,mid,f,0)
   let door=i===0&&j>=2&&j<=4 || i===2&&j===3
   if(door&&k!==1)doors(bay,ww,h-.424,high,true)
   else if(k===1)box(bay,'mural',0,(h-.424)/2,-.04,ww-.225,h-.424,.37,.45)
   else wall(bay,k,ww,h,i,j)
   infill(side,k,i,j,mid,ww,top,door)
  }
  if(i===0&&k!==1){
   plaque(side,high?'guanyin':'juzu',{box,beam,orb,cyl})
   if(!high)couplets(side)
  }
 })
 // 10 inner posts encircle the full-height central well.
 faceSides(g,6.725,3.74,(side,w,d,i)=>{
  if(!i&&!k){
   plaque(side,'pumen',{box,beam,orb,cyl})
   // The painted beam and nested bracket arms behind the interior sign.
   box(side,'mural',0,5.398,.015,4.57,.622,.272)
   for(let [y,h,z,m] of [[5.127,.074,.175,'teal'],[5.199,.044,.171,'paint'],[5.719,.126,.11,'red'],[5.83,.069,.192,'teal'],[5.977,.215,.128,'red'],[6.069,.074,.223,'paint']]){
    box(side,m,0,y,z,4.712,h,.165)
   }
   for(let x of [-2.04,0,2.04]){
    box(side,'teal',x,5.851,.207,.814,.132,.31)
    box(side,'red',x,5.93,.215,.737,.085,.319)
    for(let i=-1;i<=1;i++){
     box(side,'blue',x+.282*i,6.038,.225,.194,.131,.281)
     box(side,'paint',x+.282*i,6.056,.366,.13,.062,.019)
    }
   }
  }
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
galleryRail({gallery,deck,faceSides,box,beam,group,mesh,T})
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
 pillar(hall,x,z,1.008,7.555,.153)
 pillar(upper,x*.96,z*.956,8.53,17.11,.145)
}
roofs({T,group,box,cyl,mesh,orb,beam,lathe,faceSides,rand,roof,skirt,upper,palette})
if(!process.env.STUDY){
 let {statue}=await import('./statue.mjs')
 const fig=statue(T);fig.position.set(0,.901,-.37);layers.statue.add(fig)
}
export {root}
