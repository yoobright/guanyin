// The interior balustrades reuse the painted timber and profiles sampled on
// the outer gallery. Their panel heights and intervals follow the section.
export function railJoinery({mesh,T},inside=false){
 const material=new T.MeshStandardMaterial()
 material.userData.tex='gallery'
 // Pixel rectangles excluding the image gutters. v grows downwards.
 const top=[388,68,632,40],trim=[388,116,632,40],fascia=[388,164,632,40]
 const stile=[260,148,120,40],upright=[4,196,376,56],returnBeam=[388,212,632,40]
 function uv([x,y,w,h],u,v){return [(x+w*u)/1024,(y+h*v)/256]}
 function timber(g,x,y,z,w,h,d,field){
  const geo=new T.BoxGeometry(w,h,d),t=geo.attributes.uv
  for(let i=0;i<t.count;i++){
   let u=t.getX(i),v=1-t.getY(i)
   if(i<8)u=.42+.16*u
   if(i>=8&&i<16)v=.21+.5*v
   t.setXY(i,...uv(field,u,v))
  }
  geo.userData.fixed=true
  return mesh(g,material,geo,x,y,z)
 }
 function surface(g,p,t,ids){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(t,2))
  geo.setIndex(ids);geo.computeVertexNormals();geo.userData.fixed=true
  return mesh(g,material,geo)
 }
 // The two rails are rounded over at the upper edges. Preserve the thin
 // shadow line under each rail and stop both ends within the newels.
 function rail(g,a,b,y,d,h){
  const p=[],t=[],ids=[]
  const section=[[-1,0],[1,0],[1,.74],[.76,1],[-.76,1],[-1,.74],[-1,0]]
  for(const [j,[z,v]] of section.entries()){
   for(const x of [a,b]){
    p.push(x,y+h*v,z*d/2)
    t.push(...uv(top,x===a?0:1,.09+.82*(1-v)-.055*z))
   }
   const i=j*2
   if(j)ids.push(i-2,i-1,i,i,i-1,i+1)
  }
  surface(g,p,t,ids)
 }
 // The carved supports flare at the shoulder and contract at the waist.
 // A faceted front and back follow the photographed profiles around the sides.
 function support(g,x,j){
  const p=[],t=[],ids=[],field=[4+64*(j%4),68,56,120]
  const rings=[[0,.035],[.07,.035],[.29,.061],[.41,.034],[.48,.071],[.73,.089],[.9,.105],[1,.095]]
  for(const [k,[v,r]] of rings.entries()){
   for(const [a,b] of [[-1,.51],[0,1],[1,.51],[1,-.51],[0,-1],[-1,-.51]]){
    p.push(x+a*r,.325+.423*v,b*(.032+.33*r))
    t.push(...uv(field,.5+.45*a+.05*a*b,1-v))
   }
   if(k)for(let n=0;n<6;n++){
    const a=6*(k-1)+n,b=6*(k-1)+(n+1)%6
    ids.push(a,b,a+6,a+6,b,b+6)
   }
  }
  surface(g,p,t,ids).name=inside?'井栏束腰栏柱':'平座束腰栏柱'
 }
 function post(g,x,z,i){
  timber(g,x,.492,z,.155,.984,.155,upright).name=inside?'井栏望柱':'平座望柱'
  // Flat-topped, waisted square cap. The lower lip sits on the post head.
  const field=[260+64*(i%2),68,56,72],p=[],t=[],ids=[]
  for(const [k,[v,r]] of [[0,.086],[.16,.086],[.27,.067],[.52,.081],[.81,.063],[.9,.079],[1,.079]].entries()){
   for(const [u,w] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
    p.push(x+u*r,.984+.192*v,z+w*r)
    t.push(...uv(field,u*w<0?0:1,1-v))
   }
   if(k)for(let n=0;n<4;n++){
    const a=4*(k-1)+n,b=4*(k-1)+(n+1)%4
    ids.push(a,b,a+4,a+4,b,b+4)
   }
  }
  // A flat cap closes the square mouth above the last moulding.
  for(let j=0;j<4;j++){
   p.push(...p.slice(72+3*j,75+3*j))
   t.push(...uv(field,j===1||j===2?1:0,j>1?.12:0))
  }
  ids.push(28,29,30,28,30,31)
  surface(g,p,t,ids).name='望柱顶帽'
 }
 function run(g,a,b,stations,close=false,missing=-1){
  rail(g,a,b,.741,.118,.098)
  rail(g,a,b,.223,.152,.108)
  const xs=stations.map(t=>a+(b-a)*t)
  for(let j=0;j<xs.length;j++){
   const x=xs[j],end=j===0||j===xs.length-1
   if(!end){
    if(j!==missing)support(g,x,j)
    timber(g,x,.112,0,.223,.224,.13,stile)
   }else if(close)support(g,x+(j?-.16:.16),j)
   if(j){
    const l=xs[j-1]+(j===1?.07:.107),r=x-(end?.07:.107)
    timber(g,(l+r)/2,.112,0,r-l,.224,.087,[4+256*((j-1)%4),4,248,56]).name=inside?'井栏下板':'回纹栏板'
   }
  }
 }
 return {post,run,rail,support,timber,stile,trim,fascia,returnBeam}
}
// Outer balustrade. The southern elevation gives the intervals and the
// oblique view resolves both returns of the short projecting platform.
export function galleryRail({gallery,deck,faceSides,box,beam,group,mesh,T}){
 const {post,run,timber,trim,fascia,returnBeam}=railJoinery({mesh,T})
 const equal=n=>Array.from({length:n+1},(_,j)=>j/n)
 // Normalised positions between the newels in the axial photographs.
 // The north run retains a continuous lower board below the vacant socket.
 const sideBays=[70,127,164,205,245,285,332,384,432,481,531,583,631,680,720,756,797,833,890].map(x=>(x-70)/820)
 const rearBays=[6,60,94,126,159,196,240,288,338,388,439,491,543,594,643,693,743,791,824,856,889,920,971].map(x=>(x-6)/965)
 const wing=[0,.139,.228,.317,.402,.49,.617,.747,.87,1]
 const advance=.65,half=2.4
 faceSides(gallery,11.32,8.45,(side,w,d,i)=>{
  // Preserve the measured rail height under the exporter's course alignment.
  const g=group(side,0,deck,0)
  g.scale.y=(14.52-deck)/(13.81-11.24)
  const x=w-.082
  const line=group(g,0,0,-.082)
  post(line,-x,0,i)
  const base=group(side,0,deck,0)
  base.scale.y=(deck-9.21)/(11.24-9.385)
  // Mitre the edge mouldings in plan. A return has one inside corner
  // and one outside corner. Neighbouring ends meet on the same mitre.
  function cornice(parent,a,b,z,left=-1,right=1,outer=false){
   const m=(a+b)/2,L=b-a
   for(const [y,h,d,offset,map] of [[-.318,.242,.22,0,outer?returnBeam:fascia],[-.113,.168,.285,.024,trim],[-.018,.053,.338,.044,trim]]){
    const o=timber(parent,m,y,z+offset,L,h,d,map)
    const a=o.geometry.attributes.position
    for(let j=0;j<a.count;j++){
     const x=a.getX(j)
     a.setX(j,x+(x<0?left:right)*(a.getZ(j)+offset))
    }
    o.geometry.setIndex(Array.from(o.geometry.index.array.slice(12)))
   }
  }
  if(i===0){
   const left=group(line),right=group(line)
   run(left,-x,-half,wing)
   run(right,half,x,wing.map(v=>1-v).reverse())
   cornice(base,-w,-half-.27,0,-1,-1);cornice(base,half+.27,w,0,1,1)
   const ledge=group(line,0,0,advance)
   box(base,'wood',0,-.162,.295,5.24,.324,.68)
   cornice(base,-half-.27,half+.27,advance,-1,1,true)
   // Three timber ends below the projecting beam align with the two
   // flanking columns and the intermediate bracket.
   for(const x of [-2.375*.985,0,2.375*.985])
    timber(base,x,-.474,.214,.173,.103,1.05,fascia).name='挑台承木'
   run(ledge,-half,half,equal(4),true)
   for(const sign of [-1,1]){
    post(line,sign*half,0,0)
    post(ledge,sign*half,0,1)
    const sideRail=group(line,half*sign,0,0,sign*Math.PI/2)
    run(sideRail,sign>0?-advance:0,sign>0?0:advance,[0,1],true)
    const edge=group(base,sign*(half+.27),0,advance/2,sign*Math.PI/2)
    cornice(edge,-advance/2,advance/2,0,-sign,-sign)
   }
  }else{
   cornice(base,-w,w,0)
   if(i===2)run(line,-x,x,rearBays,false,8)
   else run(line,-x,x,sideBays)
  }
  if(i%2===0)for(const s of [-1,1])
   beam(line,'red',[s*(x-.075),.69,0],[s*(x-.456),.32,0],.057,.073)
 })
}
