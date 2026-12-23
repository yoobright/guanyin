import {railJoinery} from './gallery.mjs'

// Liang Sicheng, 1932, fig. 25 and introductory plate 5. The openings
// are scaled from the plans against the inner column grid. Trim, ceiling
// lattice and baluster profiles are inferred from the section and photos.
export function wellFloors({mezzanine,gallery,deck,box,group,mesh,T}){
 const {post,run,rail,support,timber,stile}=railJoinery({mesh,T},true)
 const halfBay=2.375
 function floor(g,y,X,Z,x,z,thick,[left,right,north,south]){
  const upper=g===gallery,c=upper?halfBay:x
  const corners=upper?[[-c,-z],[c,-z],[x,0],[c,z],[-c,z],[-x,0]]:
   [[-x,-z],[x,-z],[x,z],[-x,z]]
  const slab=(a,b,d,e)=>box(g,'wood',(a+b)/2,y-thick/2,(d+e)/2,b-a,thick,e-d,1.22)
  // Each flight has its own opening, leaving a continuous turning landing.
  slab(-X,left,-Z,Z);slab(right,-x,-Z,Z);slab(x,X,-Z,Z)
  slab(left,right,-Z,north);slab(left,right,south,Z)
  for(const a of [left-.085,right+.085])
   box(g,'dark',a,y-thick,(north+south)/2,.165,.26,south-north+.4)
  slab(-c,c,-Z,-z);slab(-c,c,z,Z)
  if(upper)for(const s of [-1,1])for(const t of [-1,1]){
   // Taper the four floor fields to the east and west vertices of the
   // hexagon. Keep the outer edge straight and subdivide for baked shadows.
   const geo=new T.BoxGeometry(x-c,thick,Z,4,1,7),p=geo.attributes.position
   for(let i=0;i<p.count;i++){
    const u=.5-s*p.getX(i)/(x-c),v=.5-t*p.getZ(i)/Z
    p.setZ(i,p.getZ(i)+t*u*v*z)
   }
   geo.computeVertexNormals()
   mesh(g,'wood',geo,s*(x+c)/2,y-thick/2,t*Z/2)
   // Red, square-panel soffits between the sloping beams and the columns.
   const frame=group(g,0,y-thick,0)
   const panel=new T.Shape()
   panel.moveTo(s*c,t*z);panel.lineTo(s*x,0);panel.lineTo(s*6.725,0)
   panel.lineTo(s*6.725,t*3.74);panel.lineTo(s*c,t*3.74);panel.closePath()
   const surface=new T.ShapeGeometry(panel).rotateX(Math.PI/2)
   mesh(frame,'red',surface,0,-.012,0).name='平棊底板'
   for(let i=1;i<18;i++){
    const a=c+(6.725-c)*i/18,b=Math.max(0,z*(x-a)/(x-c))
    box(frame,'teal',s*a,-.054,t*(3.74+b)/2,.048,.092,3.74-b)
   }
   for(let i=1;i<16;i++){
    const b=3.74*i/16,a=Math.max(c,x-(x-c)*b/z)
    box(frame,'teal',s*(6.725+a)/2,-.048,t*b,6.725-a,.088,.05)
   }
   box(frame,'red',s*c,-.14,t*(3.74+z)/2,.24,.32,3.74-z+.15)
   if(t===1)box(frame,'red',s*(x+6.725)/2,-.14,0,6.725-x+.14,.32,.21)
  }
  // Cut both ends of each exposed timber on the angle bisector so that
  // the diagonal and straight rails meet without overlapping end faces.
  const turns=corners.map(([a,b],i)=>{
   const [p,q]=corners[(i+corners.length-1)%corners.length]
   const [d,e]=corners[(i+1)%corners.length]
   return Math.tan((Math.atan2(e-b,d-a)-Math.atan2(b-q,a-p))/2)
  })
  for(const [i,[a,b]] of corners.entries()){
   const [d,e]=corners[(i+1)%corners.length]
   const angle=Math.atan2(b-e,d-a),len=Math.hypot(d-a,e-b)
   const edge=group(g,a,y,b,angle)
   function trim(mat,h,offset,height,width){
    const geo=new T.BoxGeometry(len,height,width),p=geo.attributes.position
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),slope=x<0?turns[i]:-turns[(i+1)%turns.length]
     p.setX(j,x+(p.getZ(j)+offset)*slope)
    }
    geo.setIndex(Array.from(geo.index.array.slice(12)))
    return mesh(edge,mat,geo,len/2,h,offset)
   }
   trim('red',-thick-.153,-.117,.351,.344).name=upper&&b!==e?'斜抹梁':'井口枋'
   trim('dark',-thick-.311,-.107,.063,.258)
   trim('red',-thick/2,-.028,thick-.022,.114)
   trim('teal',-.049,-.054,.08,.195)
   // Place the balustrade back from the arris. Invert the elevation
   // correction in export.mjs only on the short uprights above the floor.
   const line=group(g,a*1.04,y,b*1.04,angle),L=len*1.04
   line.scale.y=upper?(14.52-deck)/(13.81-11.24):(9.21-y)/(9.385-7.445)
   post(line,0,0,i)
   if(upper){
    // The upper opening has no solid lower panels.
    rail(line,0,L,.741,.118,.098)
    rail(line,0,L,.223,.152,.108)
    for(const u of [1/3,2/3]){
     support(line,u*L,i)
     timber(line,u*L,.112,0,.132,.224,.13,stile)
    }
   }else{
    const bays=Math.round(L/2)
    run(line,0,L,Array.from({length:bays+1},(_,j)=>j/bays))
   }
  }
 }
 floor(mezzanine,7.56,10.07,7.12,5.8,2.8,.38,[-8.23,-7.18,-4.43,-.9])
 floor(gallery,deck,11.32,8.45,5.94,3.03,.324,[-9.12,-8.07,-3.63,-.085])
}
