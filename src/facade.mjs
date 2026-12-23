// +Z points out of each elevation. The rendering of exposed paint is tied
// to a bay, not to the direction of the camera.
import * as T from 'three'
import {panels,width,height,pad} from './facade-atlas.mjs'

const material=new T.MeshStandardMaterial()
material.userData.tex='facade'
function stock(parent,name,key,x,y,front,w,h,d,{reverse=false,nx=1,ny=1,v0=0,v1=1}={}){
 const geo=new T.BoxGeometry(w,h,d,nx,ny,1),uv=geo.attributes.uv,p=geo.attributes.position
 const [a,b,W,H]=panels[key]
 for(let i=0;i<uv.count;i++){
  let u=uv.getX(i),v=1-uv.getY(i)
  if(Math.abs(geo.attributes.normal.getX(i))>.5)u=p.getX(i)<0?.06*u:1-.06*u
  if(Math.abs(geo.attributes.normal.getY(i))>.5)v=p.getY(i)>0?.1*v:1-.1*v
  v=v0+(v1-v0)*v
  if(reverse)u=1-u
  if(key==='lime')[u,v]=[v,u]
  uv.setXY(i,(a+pad+.5+u*(W-2*pad-1))/width,(b+pad+.5+v*(H-2*pad-1))/height)
 }
 geo.userData.fixed=true
 const part=new T.Mesh(geo,material)
 part.position.set(x,y,front-d*.5)
 part.name=name
 parent.add(part)
 return part
}

// South elevation, left to right as viewed from the courtyard. The pale
// cartouche belongs only to the east outer bay. The western painting has
// lost most of its surface. Other sides reuse analogous surviving fragments.
const paintings=[
 ['lowerWest','lowerEast','lowerPlain','lowerEast','lowerOuter'],
 ['deckOuter','deck','deck','deck','deckOuter'],
 ['upperPlain','upperWest','upperWest','upperEast','upperOuter']
]
export function infill(side,k,i,j,mid,w,top,door){
 const mountain=i%2===1,outer=j===1||j===(mountain?4:5)
 const high=k===2,deck=k===1
 const field=paintings[k][j-1]
 const rear=i===2
 const backPaint=high?['upperPlain','upperPlain','lowerWest','flaked','upperPlain']:
  ['lowerWest','flaked','lowerPlain','flaked','lowerWest']
 const key=i===0?field:deck?'deck':rear?backPaint[j-1]:outer?'lowerWest':'flaked'
 const reverse=i===0?k===0&&j===2:(j+i)%2===0
 const H=deck?.545:high?.66:.63
 // The ground of the painting meets the top of the lintel and returns
 // behind the spread of the mudao gong. There are no raised ornaments.
 stock(side,'栱眼壁',key,mid,top+H/2,-.026,w-.074,H,.163,{reverse,nx:7,ny:2})
 stock(side,'阑额',door?'red':'timber',mid,top-.212,.147,w-.238,.424,.328,{reverse,nx:5})
 const step=deck?.265:high?.36:.33
 for(let r=0;r<(deck?3:4);r++){
  const paint=deck?'green':high?['green','red','bare','timber'][r]:['stone','bare','ochre','bare'][r]
  const z=r%2?.008:-.01
  stock(side,'柱头枋',paint,mid,top+H+(r+.5)*step,z,w-.048,step-.004,.182,{reverse:(j+r)%2===0,nx:6})
 }
}

export function wall(parent,k,w,h,i,j){
 const high=k===2,side=i%2===1
 // On the long, uninterrupted gable walls the intermediate columns
 // are buried in the masonry. The south-facing end bays are recessed.
 const rear=i===2
 // At ground level walling runs across the intermediate north posts.
 // Upstairs the shafts stand proud of the red wash on all elevations.
 const flush=(side||rear)&&!high
 const front=flush?.252:.123
 const left=flush?(j===1||rear&&j===4?.176:0):.152
 const right=flush?(j===(side?4:5)||rear&&j===2?.176:0):.152
 const x=(left-right)/2,span=w-left-right
 const white=high?.09:rear?.129:side?.165:.278,base=high?0:rear?.473:side?.42:.58
 const reverse=(j+i)%2===0
 const top=h-.424-white
 stock(parent,'粉带','lime',x,top+white/2,front,span,white,front+.227,{reverse,nx:3})
 stock(parent,'朱墙',high?'upperWash':'wash',x,(top+base)/2,front,span,top-base,front+.227,{reverse,nx:4,ny:4})
 if(!high){
  stock(parent,rear?'后檐青砖脚':'砖墙脚',rear?'grey':'brick',x,base/2,front+.02,span,base,front+.247,{reverse,nx:5,ny:2})
 }
}

// The lower roof terminates outside the posts. Cut both ends of the
// mouldings on the hip diagonals so the photographed lines turn the corner.
export function curb(side,half,t,base){
 const runs=Math.round(2*half/4),step=2*half/runs,top=9.211
 const layers=[[0,.16,.237],[.16,.23,.29],[.23,.29,.315],[.29,.35,.296],
  [.35,.75,.258],[.75,.83,.291],[.83,.93,.306],[.93,1,.323]]
 for(const [v0,v1,out] of layers)for(let j=0;j<runs;j++){
  const end=j===runs-1,mid=(j+.5)*step-half
  const y=top-(top-base)*(v0+v1)/2,h=(top-base)*(v1-v0)
  const part=stock(side,'下檐收边','curb',mid,y,-t+out,step,h,out+.06,{v0,v1,reverse:!!(j%2)})
  const geo=part.geometry,p=geo.attributes.position
  for(let k=0;k<p.count;k++){
   const x=p.getX(k),edge=x<0?j===0:end
   if(edge)p.setX(k,x+Math.sign(x)*(part.position.z+p.getZ(k)+t))
  }
  // No coplanar end faces where the adjoining pieces already touch.
  geo.setIndex(Array.from(geo.index.array.slice(12)))
 }
}

export function couplets(side){
 for(const s of [-1,1]){
  // Back of the boards is seated against the crown of the round post.
  stock(side,s<0?'西联':'东联',s<0?'left':'right',s*2.375,2.935,.303,.387,3.35,.078,{ny:9})
 }
}
