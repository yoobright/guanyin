import * as T from 'three'
import {upperU,upperV} from './board-layout.mjs'

// Preserve the photographed contours and proportions without embossing
// a dense vertex grid on every square centimetre of the painted field.
const clamp=x=>Math.min(1,Math.max(0,x))
function interp(path,x){
 for(let i=1;i<path.length;i++){
  const [l,a]=path[i-1],[r,b]=path[i]
  if(x<=r)return a+(b-a)*clamp((x-l)/(r-l))
 }
 return path.at(-1)[1]
}
export function plaque(parent,name,{box,beam,cyl,orb}){
 const upper=name==='guanyin',inner=name==='pumen'
 const b=new T.Group()
 parent.add(b)
 b.position.set(0,upper?15.34:inner?5.50:5.47,upper?1.69:inner?.44:.95)
 b.rotation.x=upper?.585:inner?.105:.245
 const mat=new T.MeshStandardMaterial()
 mat.userData.tex=name
 const uvAt=upper?(x,y)=>[upperU(x+.5)/upperU(760),upperV(y+.5)/upperV(882)]:
  inner?(x,y)=>[(x+.5)/1550,(y+.5)/462]:(x,y)=>[(x+.5)/496,(y+.5)/224]
 function surface(nx,ny,point,reverse=false){
  const xyz=[],uv=[],index=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,u,v]=point(i/nx,j/ny)
   xyz.push(x,y,z);uv.push(...uvAt(u,v))
   if(i<nx&&j<ny){
    const a=j*(nx+1)+i,c=a+nx+1
    if(reverse)index.push(a,a+1,c,c,a+1,c+1)
    else index.push(a,c,a+1,c,c+1,a+1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index);geo.computeVertexNormals();geo.userData.fixed=true
  b.add(new T.Mesh(geo,mat))
 }
 // The carved side pieces, pendant and frame keep their relief in profile.
 const w=upper?1.86:inner?2.54:3.08,h=upper?2.49:inner?.785:1.48
 const d=inner?.084:.127
 box(b,inner?'ink':'dark',0,0,-d/2-.003,w,h,d)
 if(upper){
  surface(4,6,(s,t)=>{
   const u=138+3*t+s*(481-3*t),v=155+t*(566-4*s)
   return [(s-.5)*w,(.5-t)*h,.007,u,v]
  })
  // Projecting side pieces with the original uneven carved outline.
  const outer=[[0,64],[.05,71],[.1,80],[.15,83],[.18,77],[.21,84],[.24,72],[.275,70],[.29,74],[.31,66],[.34,63],[.365,67],[.39,61],[.412,59],[.435,61],[.455,55],[.51,55],[.525,62],[.54,54],[.564,55],[.58,67],[.61,66],[.63,70],[.65,68],[.69,71],[.70,77],[.76,74],[.79,79],[.84,78],[.87,85],[.9,83],[.95,99],[.98,91],[1,99]]
  for(const sign of [-1,1]){
   const side=(s,t)=>{
    const arc=Math.sin(Math.PI*t),edge=interp(outer,t),wide=133-edge
    const u=sign<0?136:623
    return [sign*(w/2+s*(.094+wide*.00057)),h*(.5-t),.001+s*(.12+.146*arc+(83-edge)*.003),u+sign*s*wide,155+561*t]
   }
   surface(3,80,side,sign<0)
   surface(1,80,(s,t)=>{
    let [x,y,z,u,v]=side(1,t)
    return [x+sign*.036*s,y,z-.018*s,u+sign*3*s,v]
   },sign<0)
   surface(2,80,(s,t)=>{
    const [x,y,z,u,v]=side(1,t)
    return [x+sign*.036,y,(z-.018)*(1-s)-s*.125,u+sign*3-s*sign*18,v]
   },sign<0)
   box(b,'deep',sign*(w/2+.066),0,-.069,.144,h,.12)
  }
  // Edges traced in the local 760 x 882 view. The central pendant hangs
  // visibly lower than the paired returning scrolls.
  const hem=[[0,791],[.045,790],[.083,772],[.101,773],[.126,782],[.146,784],[.165,780],[.177,767],[.20,763],[.215,775],[.24,778],[.263,775],[.27,786],[.29,790],[.33,790],[.345,799],[.38,801],[.404,799],[.416,811],[.437,815],[.48,815],[.5,825]]
  const apron=(s,t)=>{
   let y=interp(hem,Math.min(s,1-s)),v=721+(y-721)*t
   return [(s-.5)*(w+.297*t),-h/2-(v-721)*.00395,.007+.105*t+.014*Math.sin(t*Math.PI),142+s*475+(2*s-1)*40*t,v]
  }
  surface(106,5,apron)
  surface(106,1,(s,t)=>{
   let [x,y,z,u,v]=apron(s,1)
   return [x,y-.027*t,z-.121*t,u,v+5*t]
  })
  box(b,'red',0,h/2+.052,.016,w+.49,.109,.365)
  surface(12,1,(s,t)=>[(s-.5)*(w+.49),h/2+.108*(1-t),.201,52+652*s,131+16*t])
 }else if(!inner){
  // Recessed blue ground and raised, carved, mitred wood border.
  const section=[[0,.018],[.05,.047],[.14,.057],[.24,.05],[.74,.054],[.86,.061],[.94,.051],[1,.007]]
  function border(x,y,t){
   const [f,z]=section[t],u=x*(493-62*f)+31*f,v=y*(221-63*f)+31*f
   return [(u/493-.5)*w,(.5-v/221)*h,z,1+u,1+v]
  }
  for(let side=0;side<4;side++)surface(12,section.length-1,(s,t)=>{
   const x=[s,1,1-s,0][side],y=[0,s,1,1-s][side]
   return border(x,y,Math.round(t*(section.length-1)))
  })
  surface(6,2,(s,t)=>border(s,t,section.length-1))
  for(let sign of [-1,1]){
   box(b,'wood',sign*(w/2-.02),0,.006,.038,h,.032)
   box(b,'wood',0,sign*(h/2-.016),.006,w-.08,.032,.031)
  }
 }else{
  surface(5,2,(s,t)=>{
   let u=3+s*1542,v=2+t*456
   return [(s-.5)*w,(.5-t)*h,.006,u,v]
  })
  for(let sign of [-1,1]){
   let x=sign*.858
   cyl(b,'bronze',x,-h/2+.029,.011,.028,.105)
   orb(b,'bronze',x,-h/2+.068,.019,.038,.039,.016)
  }
 }
 for(let sign of [-1,1]){
  const x=sign*(w*.41)
  beam(b,'iron',[x,h*.41,-.055],[x,h*.56,upper?-.38:-.28],.049)
  beam(b,'dark',[x,-.37*h,-.06],[x,-.37*h,upper?-.47:inner?-.255:-.41],.085)
 }
}
