import {entrance} from './doors.mjs'
import {galleryRail} from './gallery.mjs'
import {wellFloors} from './wells.mjs'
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
 ['tile',0xffffff,'tile'],['pantile',0xddd9ce,'tile'],['ridge',0x88877e,'stone'],['lime',0xfffdf6,'stone'],['mortar',0xc8c3b7,'stone'],['lip',0xe2dfd7,'stone'],['ring',0xa79d92,'stone'],['wadang',0xd6d4ce,'wadang'],['edge',0xa49f92,'stone'],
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
// The terrace has a thick middle course of pale stone with smaller
// levelling pieces under a long, grey coping (EditQ, 独乐观音阁).
// Recess the mortar a little. Only the exposed faces of the stones and
// pavement are needed over the solid core.
const flagstone=new T.PlaneGeometry().rotateX(-pi/2)
function facing(side,mat,x,y,w,h){
 const c=.012+rand()*.035,d=.012+rand()*.037
 const outline=[[c,0],[w,0],[w,h-d],[w-d,h],[0,h],[0,c]]
 const vertices=[],indices=[0,1,2,0,2,3,0,3,4,0,4,5]
 for(const [u,v] of outline)vertices.push(u,v,.004+rand()*.006)
 for(let i=0;i<6;i++){
  const [u,v]=outline[i],j=(i+1)%6
  vertices.push(u+(u<w/2?-.008:.008),v+(v<h/2?-.009:.009),-.021)
  indices.push(i,i+6,j,j,i+6,j+6)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 mesh(side,mat,geo,x,y,0)
}
function stonework(g,X,Z,z0){
 const pl=group(g,0,0,z0)
 pl.name=z0?'月台':'台基'
 box(pl,'slate',0,.443,0,2*X-.032,.886,2*Z-.032)
 faceSides(pl,X,Z,(side,w,d,i)=>{
  // The rear and flank joints retain the darker weathered mortar.
  if(!z0&&i!==0)box(side,'iron',0,.353,-.038,2*w-.04,.706,.052)
  const courses=[0,.215,.555,.70,.9]
  for(let j=0;j<4;j++){
   const cap=j===3,span=w+(cap?(i%2?-.235:.055):-.005)
   const n=Math.ceil(span*2/[.92,.81,.46,1.49][j])
   let x=-span
   for(let k=0;k<n;k++){
    const l=(span-x)/(n-k)*(k===n-1?1:.67+.66*rand())
    if(cap){
     box(side,'paving',x+l/2,.8,-.09,l-.012,.20,.29)
    }else{
     const lo=courses[j]+.014+rand()*.013
     const h=courses[j+1]-lo-.008-rand()*.015
     facing(side,j===2&&rand()<.37?'stone':'lime',x+.012,lo,l-.024,h)
    }
    x+=l
   }
  }
 })
 const nx=Math.ceil(2*X/1.4),nz=Math.ceil(2*Z/.84),w=(2*X-.48)/nx,d=(2*Z-.48)/nz
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  mesh(pl,rand()<.18?'rock':'paving',flagstone,(i+.5-nx/2)*w,.897+rand()*.003,(j+.5-nz/2)*d).scale.set(w-.009,1,d-.009)
 }
}
stonework(base,13.35,10.30,0)
const moon=group(base);moon.scale.y=8/9
stonework(moon,8.13,3.81,14.161)
// Four exposed risers, the coping itself forming the upper landing.
// The stone cheeks run continuously to grade, past the lowest riser.
// Compare the south and east flights in EditQ's oblique view with the
// north flight in 茹月's photograph from the northeast.
function steps(x,z,angle,w,height){
 const a=group(base,x,0,z,angle),rise=height/4,tread=height*.50
 a.name='踏道'
 for(let j=0;j<4;j++){
  const h=(4-j)*rise-(j===0?.003:0),n=w>1.9?3:2
  for(let i=0;i<n;i++){
   // The upper block tucks under the coping without a coincident face.
   const length=j===0?.093:tread
   const slab=box(a,'paving',(i-(n-1)/2)*w/n,h/2,tread*j-length/2,w/n-.005,h,length)
   slab.name='踏跺'
  }
 }
 // Cross-section in the vertical plane, extruded across the stair.
 const profile=new T.Shape()
 profile.moveTo(-.09,0)
 profile.lineTo(tread*4,0)
 profile.lineTo(0,height)
 profile.lineTo(-.09,height-.015)
 profile.closePath()
 const cheek=new T.ExtrudeGeometry(profile,{depth:.28,bevelEnabled:false}).rotateY(-pi/2)
 for(const edge of [-w/2,w/2+.28])mesh(a,'stone',cheek,edge,0,0).name='垂带石'
}
steps(0,18.035,0,2.10,.8)
steps(0,-10.365,pi,1.48,.9)
for(let s of [-1,1])steps(8.195*s,11.63,s*pi/2,1.70,.8)
const {foot,pillar}=columns({T,mesh,palette,bottom})
const doors=entrance({T,palette,mesh,group,box})
const bcache={}
function setBracket(side,type,pos,x,y,z){
 let key=type+pos
 let u=bcache[key]??=paintBrackets(bracket(T,type,pos,palette))
 let o=u.clone();o.position.set(x,y,z);side.add(o)
}
function wallFloor(k){
 let g=[hall,mezzanine,upper][k],X=[10.115,9.755,9.705][k],Z=[7.13,6.77,6.72][k],kind=['lower','deck','upper'][k]
 let f=[bottom,7.56,deck][k],top=cap[k],h=top-f,high=k===2
 faceSides(g,X,Z,(side,w,d,i)=>{
  // The column lines of the inner bays continue vertically. Only the
  // two outside bays retreat at each level (1932 survey, pp. 51–54).
  const axis=(i%2?zs:xs).slice()
  axis[0]=-w;axis[axis.length-1]=w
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
   pillar(side,x,0,f,top,k===2?(last?.26:.245):k===0?.24:.224,false,buried)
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
   pillar(side,x,0,f,top,[.2525,.26,.27][k],true)
   setBracket(side,'inner','column',x,top,0)
   const len=(i%2?X:Z)-d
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
wellFloors({mezzanine,gallery,deck,box,group,mesh,T})
galleryRail({gallery,deck,faceSides,box,beam,group,mesh,T})
// Return stair in the west end bay. Two parallel flights share a
// landing north of the mezzanine opening (survey fig. 25).
for(const [g,x,lo,hi,steps,z0,z1] of [
 [hall,-7.705,bottom,7.56,27,4.4,-4.43],
 [mezzanine,-8.595,7.56,deck,15,-4.53,-.085]
]){
 const tread=(z1-z0)/steps,rise=(hi-lo)/steps
 for(let k=0;k<steps;k++){
  const y=lo+(k+1)*rise,z=z0+tread*(k+.5)
  box(g,'wood',x,y-.042,z,.849,.084,Math.abs(tread)+.022)
  box(g,'dark',x,y-.105,z+tread*.42,.805,.122,.044)
 }
 for(let sign of [-1,1]){
  const edge=x+sign*.39
  beam(g,'dark',[edge,lo-.03,z0],[edge,hi-.03,z1],.225,.092)
 }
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
 layers.statue.add(statue())
 const {altar}=await import('./altar.mjs')
 altar({T,g:layers.statue,group,box,mesh,palette})
}
export {root}
