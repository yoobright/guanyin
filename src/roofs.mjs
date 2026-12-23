import {curb} from './facade.mjs'
import {dragonEnd,panels,pavilion} from './ridge.mjs'
import {ornaments,rakeRider} from './ornaments.mjs'
// The four sloping aprons meet along straight plan diagonals. At the upper
// break, the front and rear fields continue to the ridge and enclose two gables.
export function roofs({T,group,box,cyl,mesh,orb,beam,lathe,faceSides,rand,roof,skirt,upper,palette}){
 const pi=Math.PI, sin=Math.sin,cos=Math.cos,signs=[-1,1],V=T.Vector3
 function surface(g,m,p,uv,colors,idx,normals){
  let geo=new T.BufferGeometry()
  for(let [key,array,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(array,size))
  geo.setIndex(idx)
  if(normals)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  else geo.computeVertexNormals()
  geo.userData.fixed=true
  return mesh(g,m,geo)
 }
 function grid(g,m,n,k,point,back=false){
  let p=[],idx=[],uv=[],colors=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   let [x,y,z,s,t,tone=1]=point(i/n,j/k,i,j)
   p.push(x,y,z);uv.push(s,t);colors.push(tone,tone,tone)
   if(i<n&&j<k){
    let a=i+j*(n+1),b=a+1,c=b+n,d=c+1
    if(back)idx.push(a,c,b,c,d,b);else idx.push(a,b,c,c,b,d)
   }
  }
  return surface(g,m,p,uv,colors,idx)
 }
 // Keep the disc circular across the changes of vertical scale applied in
 // export.mjs. Both the rear rim and the first barrel course use this curve.
 const levels=[[5.1,5.1],[7.56,7.445],[9.21,9.385],[14.52,13.81],[16.99,15.795],[21.72,21.37]]
 function height(y,i=0){
  const j=1-i
  for(let k=1;k<levels.length;k++){
   const a=levels[k-1],b=levels[k]
   if(y<=b[i])return a[j]+(y-a[i])*(b[j]-a[j])/(b[i]-a[i])
  }
  return y
 }
 const upperRow=[0,1,2,0,1,0,0],lowerRow=[2,2,2,1,1,2,0]
 // 20 sides at the eave only. The annular wall meets the front disk and
 // the tile, leaving just the lower half of the rear surface exposed.
 function endTile(g,x,y,shift,r,slot,tone){
  const p=[],uv=[],colors=[],norm=[],idx=[],h=height(y)
  const worn=slot>=3,col=slot%3+.5,row=Math.floor(slot/3)
  // The mortar patches stop behind the lip of the surviving barrels.
  const faceZ=worn?.014:.041
  function ring(j,z,rho,light,front){
   const a=pi*j/10,c=cos(a),s=sin(a),dy=height(h+s*r*rho,1)-y
   p.push(r*c*rho,dy,z)
   norm.push(...(front?[0,0,front]:[c,s,0]))
   const t=44/96*(z===0?.80:rho)
   if(front<0)uv.push((col+c*.21)/3,(row+.84-s*.047)/4)
   else uv.push((col+c*t)/3,(row+.5-s*t)/4)
   const v=tone*light
   colors.push(v,v,v)
  }
  ring(0,worn?.010:.046,0,1,1)
  for(let j=0;j<20;j++){
   ring(j,faceZ,1,.95,1)
   idx.push(0,1+j,1+(j+1)%20)
  }
  for(let j=0;j<20;j++){
   ring(j,faceZ,1,.9,0);ring(j,0,1,.67,0)
   const a=21+2*j,b=21+2*((j+1)%20)
   idx.push(a,a+1,b,b,a+1,b+1)
  }
  for(let j=10;j<=20;j++){
   ring(j,0,1,.54,-1)
   if(j>=12)idx.push(61,61+j-10,60+j-10)
  }
  const tile=surface(g,'wadang',p,uv,colors,idx,norm)
  tile.position.set(x,y,.073+shift)
  tile.name=worn?'补灰瓦头':'檐口瓦当'
 }
 // Rectangular boards have continuous mitres. Round rafters share a section
 // at each bend and have only two exposed ends, including the paler end grain.
 const hip=new T.MeshStandardMaterial({vertexColors:true})
 hip.userData.tex='hip'
 function run(g,m,path,h,d,round=false,end=m,course=null,plumb=false){
  const pts=path.map(a=>new V(...a)),last=pts.length-1
  const p=[],uv=[],colors=[],norm=[],idx=[],N=round?8:4,wood=palette[m].userData.tex==='timber'
  let along=0,prev=[]
  for(let k=0;k<=last;k++){
   if(k)along+=pts[k].distanceTo(pts[k-1])
   const dir=pts[Math.min(last,k+1)].clone().sub(pts[Math.max(0,k-1)]).normalize()
   const side=dir.clone().cross(new V(0,1,0)).normalize(),up=side.clone().cross(dir)
   // Vertical mitre through the centreline, including the top bevel.
   if(plumb)up.set(0,1.21,0)
   const ring=[],radial=[],row=[]
   for(let j=0;j<N;j++){
    const a=2*pi*j/N
    const v=up.clone().multiplyScalar(round?cos(a):j===0||j===3?1:-1)
    const w=side.clone().multiplyScalar(round?sin(a):j<2?1:-1)
    radial.push(v.clone().add(w))
    ring.push(pts[k].clone().addScaledVector(v,h/2).addScaledVector(w,d/2))
   }
   function add(j,n,s,t,color=m){
    p.push(...ring[j].toArray());norm.push(...n.toArray())
    uv.push(s,t)
    if(course){colors.push(1,1,1);return p.length/3-1}
    const tint=palette[color].color,base=palette[m].color
    colors.push(tint.r/base.r,tint.g/base.g,tint.b/base.b)
    return p.length/3-1
   }
   for(let j=0;j<N;j++){
    const l=(j+1)%N,t=along/(wood?3.36:2.75)
    const normal=radial[j].clone().add(radial[l]).normalize()
    let start,stop
    if(course){
     const onSide=j===0||j===2
     const x=along/2.42
     const strip=course.panel&&onSide&&k>course.panel?3:course.id
     const top=[8,200,264,328][strip]/512,span=(strip===0||strip===3?175:47)/512
     const reverse=j===2||j===3
     start=add(j,normal,x,reverse?top+span:top)
     stop=add(l,normal,x,reverse?top:top+span)
     if(strip===3&&k===course.panel+1){
      // Share the edge positions and normals but start a fresh panel UV.
      prev[j]=prev[j].map((old,q)=>{
       const id=p.length/3
       p.push(...p.slice(3*old,3*old+3));norm.push(...norm.slice(3*old,3*old+3))
       colors.push(1,1,1);uv.push(uv[old*2],top+(reverse?1-q:q)*span)
       return id
      })
     }
    }else{
     start=round&&j?row[j-1][1]:add(j,round?radial[j]:normal,j*(h+d)/N,t)
     stop=add(l,round?radial[l]:normal,(j+1)*(h+d)/N,t)
    }
    row.push([start,stop])
    if(k){
     const [a,b]=prev[j]
     idx.push(a,b,start,start,b,stop)
    }
   }
   if(!k&&typeof end==='number'){
    const face=[],coords=[],ids=[],tones=[]
    for(const [j,pt] of ring.entries()){
     face.push(...pt.toArray())
     const s=radial[j].dot(side),t=radial[j].dot(up)
     coords.push((end+.5+s*20/48)/6,(6+Number(round)+.5-t*20/48)/8)
     tones.push(1,1,1)
     if(j>1)ids.push(0,j,j-1)
    }
    surface(g,'wadang',face,coords,tones,ids).name=round?'圆椽头':'方椽头'
   }else if(!k||k===last){
    const n=dir.clone().multiplyScalar(k?1:-1),a=p.length/3
    for(let j=0;j<N;j++){
     if(course)add(j,n,.16+.072*radial[j].dot(side),.18-.156*radial[j].dot(up))
     else add(j,n,radial[j].dot(side)*d*.5,radial[j].dot(up)*h*.5,k?m:end)
     if(j>1)k?idx.push(a,a+j-1,a+j):idx.push(a,a+j,a+j-1)
    }
   }
   prev=row
  }
  return surface(g,course?hip:m,p,uv,colors,idx,norm)
 }
 // Both sides of the metal sheet are visible in the exported model. Fold
 // its faces around an open mouth instead of adding a solid circular skirt.
 // See the SE pair on the lower eaves in full8 and the oblique view full4.
 function bell(g,x,y,z,inner,face){
  const b=group(g,x,y,z,pi/4)
  b.name='风铎'
  // Compensate for the different vertical scales at the two eave levels.
  const down=d=>height(height(y)-d,1)-y
  const shoulder=inner?.128:.161,top=down(shoulder)
  const link=down(shoulder-.041)
  cyl(b,'iron',0,link/2,0,.006,-link,.006,4)
  const loop=mesh(b,'iron',new T.RingGeometry(.014,.024,10),0,down(shoulder-.021),0)
  loop.scale.y=(top-link)/-.041
  loop.name='铎纽'
  const p=[],idx=[],colors=[],uv=[]
  const add=(x,y,z,tone)=>{
   uv.push(x+z*.83,y)
   p.push(x,y,z);colors.push(tone*.94,tone*.94,tone*1.12)
   return p.length/3-1
  }
  // The small openings and notched lower edges are part of the outline.
  // Each pair of neighbouring faces shares a low, pointed corner.
  const vec=points=>points.map(([x,y])=>new T.Vector2(x,y))
  const panel=vec([[-1,0],[-1,.268],[-.37,.238],[-.13,.22],[0,.201],
   [.13,.22],[.37,.238],[1,.268],[1,0]])
  const vent=vec([[0,.139],[.113,.15],[0,.161],[-.113,.15]])
  const tris=T.ShapeUtils.triangulateShape(panel,[vent])
  const crown=add(0,top,0,.8)
  for(let j=0;j<6;j++){
   const a=j*pi/3,l=p.length/3
   for(const {x:u,y:d} of [...panel,...vent]){
    const r=.046+.082*d/.268,h=r*u*.5,w=r*cos(pi/6)
    add(h*cos(a)+w*sin(a),down(shoulder+d),w*cos(a)-h*sin(a),d>.23?.63:d===0?.84:1)
   }
   for(const [a,b,c] of tris)idx.push(l+a,l+c,l+b)
   idx.push(crown,l,l+8)
  }
  surface(b,'bronze',p,uv,colors,idx).name='铎身'
  const stem=down(shoulder+.332)
  cyl(b,'iron',0,(top+stem)/2,0,.006,top-stem,.006,4)
  const tongue=mesh(b,'iron',new T.OctahedronGeometry(.045),0,down(shoulder+.254),0)
  tongue.name='铎舌'
  tongue.scale.y=1.45
  // A shallow fold stiffens the broad wind plate. Its two cut edges are
  // stepped and the bottom is nearly flat. The plates swing independently.
  const vane=group(b,0,0,0,(face%2?pi/2:0)-pi/4+(inner?.24:-.19))
  const edge=[[0,.015],[.104,0],[.085,.045],[.098,.073],[.071,.106],[.069,.134],[0,.147]]
  for(const s of signs){
   const p=[],idx=[],uv=[]
   for(const [i,[x,d]] of edge.entries()){
    p.push(x*s,down(shoulder+.312+d),-x*.33)
    uv.push(.5+x*s,.5+d)
    if(i>1)s>0?idx.push(0,i,i-1):idx.push(0,i-1,i)
   }
   surface(vane,'bronze',p,uv,edge.flatMap(()=>[.46,.42,.62]),idx).name='风招'
  }
 }
 for(let high of [false,true]){
  let g=high?roof:skirt, X=high?13.562:13.495,Z=high?10.577:10.51,L=high?5.98:3.48,Y=high?16.99:7.37
  const rise=t=>high?t*.160+.02465*t*t:t*.275+.038*t*t
  const tip=(a,t)=> (high?.742:.525)*Math.pow(Math.max(0,1-a/(high?5.34:4.66)),high?2.06:2.55)*Math.max(0,1-t/L)
  faceSides(g,X,Z,(side,w,d,i)=>{
   let end=high&&!(i%2)?Z:L, width=t=>w-Math.min(t,L)
   const point=(x,t,dy=0)=>[x,Y+rise(t)+tip(w-Math.abs(x),t)+dy,-t]
   // A single span covers the straight middle of each course. Keep the
   // sampling dense only in the rising corners. Match rows at the hip.
   // Counted independently on the southern photograph (full8) and the
   // eastern elevation. The lower returns use the measured front pitch.
   const span=high?5.34:4.66,steps=high?9:7
   const nt=high?(i%2?58:74):Math.round(w*2/.315),step=w*2/nt
   side.name=(high?'上檐':'下檐')+'南东北西'[i]+'面'
   function cross(k,half){
    return k<=steps?-half+span*half/w*k/steps:half-span*half/w*(2*steps+1-k)/steps
   }
   const rows=high?8:5,extra=end>L?6:0
   for(const [m,dy,back] of [['pantile',0,false],['wood',-.206,true]]){
    grid(side,m,steps*2+1,rows+extra,(u,v,k,l)=>{
     const t=l<=rows?L*l/rows:L+(end-L)*(l-rows)/extra,x=cross(k,width(t))
     if(m==='pantile')return [...point(x,t,dy),(x/step+(nt-1)*.5)/8,t/1.52]
     return [...point(x,t,dy),x/1.94,(t*1.12)/2.28]
    },back)
   }
   // Close the edge from the pan tiles down to the red fascia. This
   // backing is visible between the curved lips from below the eaves.
   grid(side,'pantile',steps*2+1,1,(u,v,k)=>{
    const x=cross(k,w)
    return [...point(x,0,-.134*v),x/1.94,.074*v,v?.65:.9]
   },true)
   for(const [m,dz,y,h,b] of [['red',.059,-.192,.175,.107],['dark',.39,-.296,.145,.12],['red',.935,-.364,.137,.14]]){
    const path=Array.from({length:2*steps+2},(_,k)=>point(cross(k,w-dz),dz,y))
    run(side,m,path,h,b)
   }
   // 0.175 m across the face in Liang, fig. 53.
   const radius=.0875,sequence=high?upperRow:lowerRow
   for(let j=0;j<nt;j++){
    const tipTile=j===0||j===nt-1
    const x=(j+.5)*step-w+(j===0?.041:j===nt-1?-.041:0),last=w-Math.abs(x),length=last>=L?end:last
    const shift=tipTile?.084:0,startZ=.073+shift,y=point(x,-.07-shift)[1]+.018
    const n=Math.ceil((length+startZ)/1.21),tone=.90+.18*rand()
    // Six adjacent recessed ends to the west of the axis in the 2020
    // photograph (x=2510…2832 px). Do not repeat these on the back.
    const offset=j-Math.floor(nt/2)
    const slot=high&&i===0&&offset>=-7&&offset<=-2?offset+10:sequence[(offset+70)%7]
    endTile(side,x,y,shift,radius,slot,.55+.45*tone)
    // Ten edges precisely match the exposed half of the circular rim.
    // The next row transitions to the five edges needed farther upslope.
    const p=[],uv=[],colors=[],idx=[],norm=[]
    for(let k=0;k<=n;k++){
     const t=(length+startZ+.006)*k/n-startZ,count=k?5:10
     const base=p.length/3
     for(let l=0;l<=count;l++){
      const u=l/count,a=pi*u,c=cos(a),s=sin(a),xx=x-radius*c
      const dy=height(height(y)+s*radius,1)-y
      const yy=k?point(xx,t,.018+dy)[1]:y+dy
      p.push(xx,yy,-t);uv.push((u*.96+.02+j%8)/8,t*1.093/3.53);colors.push(tone,tone,tone)
      const dx=(point(xx+.01,t)[1]-point(xx-.01,t)[1])*50
      const dt=(point(xx,t+.01)[1]-point(xx,t-.01)[1])*50
      norm.push(...new V(-c-s*dx,s,s*dt).normalize().toArray())
      if(!k||!l)continue
      const b=base+l-1
      if(k===1){
       const a=2*(l-1)
       idx.push(a,a+1,b,b,a+1,b+1,a+1,a+2,b+1)
      }else idx.push(b-6,b-5,b,b,b-5,b+1)
     }
    }
    surface(side,'tile',p,uv,colors,idx,norm)
    if(j<nt-1){
     // The pan returns under both circular rims. Its front edge is an
     // open, curved lip with a distinct underside, not a pointed drip.
     const next=(j+1.5)*step-w-(j===nt-2?.041:0)
     grid(side,'mortar',6,2,(u,v,k,l)=>{
      const xx=x+.045+u*(next-x-.09),sag=.061*(1-(2*u-1)**2)
      const dy=l===2?.002:-.011-sag-(l===0?.025:0)
      return [xx,point(xx,0)[1]+dy,[.081,.085,-.026][l],u*.2,v*.085,[.69,.99,.82][l]]
     }).name='勾头间板瓦'
    }
   }
   // In full8 and full9 the square fly rafters are directly above the
   // round rafters, but their pitch is independent of the tiles.
   const rafters=Math.round(w*2/.25)
   for(let j=0;j<rafters;j++){
    const x=w*((j+.5)*2/rafters-1),start=Math.min(w-Math.abs(x),high?3.65:3.73)
    if(start>.47)run(side,'wood',[point(x,.412,-.395),point(x,start,-.40)],.143,.13,true,j%6).name='圆檐椽'
    if(start>.13)run(side,'wood',[point(x,-.013,-.262),point(x,Math.min(1.95,start),-.29)],.103,.084,false,j%6).name='方飞椽'
   }
   // A corner belongs to the right-hand end of one face only.
   let hp=(t,y)=>point(w-t,t,y)
   for(let [offset,h,b,m] of [[-.38,.324,.335,'dark'],[-.186,.23,.378,'wood'],[.133,.26,.357,'mortar'],[.248,.051,.379,'mortar'],[.272,.032,.398,'lip'],[.313,.062,.323,'ring'],[.36,.041,.342,'mortar'],[.39,.042,.36,'lip']]){
    const path=Array.from({length:11},(_,k)=>hp(k*L/10+(k===0?-.014:k===10?.014:0),offset))
    const course=offset<0?null:offset===.133?{id:0,panel:high?5:6}:{id:offset===.313?1:2}
    run(side,m,path,h,b,false,m,course)
   }
   ornaments(side,hp,high,i)
   for(const t of [.305,1.056])bell(side,...hp(t,-.493),t>1,i)
   if(!high)curb(side,width(L),L,Y+rise(L)-.166)
  })
  if(high){
   let top=Y+rise(Z),A=X-L,B=Z-L,base=Y+rise(L)
   // The main roll is gripped by two opposed mouths. At the sides of the
   // building the diagonal hips terminate at the foot of the bargeboards.
   function crest(z,y,width,h,depth,mat){box(g,mat,0,y,z,width,h,depth)}
   for(const [m,y,h,d] of [['mortar',.077,.255,.586],['lime',.205,.064,.63],['mortar',.262,.058,.601],
     ['lip',.314,.05,.544],['slate',.495,.347,.413],['lime',.681,.046,.49]]){
    if(y<.33)crest(0,top+y,A*2-.08,h,d,m)
    else for(const s of signs)box(g,m,s*(A+.5)/2,top+y,0,A-.58,h,d)
   }
   for(let s of signs){
    run(g,'lime',[[s*.562,top+.713,0],[s*A,top+.713,0]],.191,.413,true)
    panels(g,[[s*.574,top+.495,0],[s*(A-.50),top+.495,0]],.423,.318)
    for(let j=0;j<=10;j++){
     const x=s*(.574+j*(A-1.074)/10)
     box(g,'lime',x,top+.492,0,.037,.357,.462)
    }
    dragonEnd(g,s,A,top)
    const q=group(g,A*s,0,0,s*pi/2)
    for(let t of signs){
     // The rake continues below the break in pitch, ending in a rider.
     // Flare the free end a little, as seen from the southeast.
     const length=Z-2.474
     const line=Array.from({length:16},(_,k)=>{
      const d=length*k/15
      return [t*d,Y+rise(Z-d),.44*Math.max(0,(d-B)/(length-B))-.03]
     })
     for(const [m,dy,h,d] of [['ridge',.092,.245,.427],['mortar',.215,.066,.453],['slate',.363,.275,.276],['edge',.503,.047,.351],['mortar',.532,.137,.324]]){
      run(q,m,line.map(([x,y,z])=>[x,y+dy,z]),h,d,dy===.532)
     }
     panels(q,line.map(([x,y,z])=>[x,y+.362,z]),.281,.231)
     const [x,y,z]=line.at(-1)
     box(q,'slate',x,y+.364,z,.189,.473,.364)
     box(q,'mortar',x,y+.583,z,.504,.088,.366)
     rakeRider(q,x,y+.622,z,t*pi/2)
     // Two broad planks form the bargeboard. The short covers on its
     // outer edge sit over a continuous scalloped return, with the
     // exposed portion ending where the gable meets the horizontal roll.
     const rake=d=>Y+rise(Z-d)
     for(const [m,dy,h,d,z] of [['mortar',-.123,.251,.301,-.014],
       ['wood',-.429,.285,.272,-.011],['dark',-.583,.046,.278,-.017],
       ['wood',-.755,.292,.273,-.032]]){
      const path=Array.from({length:10},(_,k)=>[t*k*B/9,rake(k*B/9)+dy,z])
      run(q,m,path,h,d,false,m,null,true).name=dy<-.25?'博风板':'山花瓦底'
     }
     const pitch=.245
     for(let j=0;j<14;j++){
      const u=pitch*(j+1)
      const cap=cyl(q,'slate',t*u,rake(u)-.205,.148,.075,.089,.075,12)
      cap.rotation.x=pi/2
      cap.scale.z/=1.178
      cap.name='山花瓦头'
      grid(q,'lip',5,2,(f,v,k,l)=>{
       const a=pitch*(j+f),h=rake(a)-.223-.083*sin(pi*f)
       return [t*a,l===0?rake(a)-.048:h-(l===2?.037:0),[.129,.17,.141][l],a*.32,v*.095,[.81,1,.51][l]]
      },t>0).name='山花瓦口'
     }
    }
    const centre=cyl(q,'slate',0,top-.205,.148,.075,.089,.075,12)
    centre.rotation.x=pi/2
    centre.scale.z/=1.178
    centre.name='山花顶瓦'
    for(let j=-23;j<=23;j++){
     const x=j*B/24,lo=base+.145,hi=Y+rise(Z-Math.abs(x))-.213
     if(hi<=lo)continue
     // Staggered voids in the east gable. The tall central vent sits
     // above a lower opening offset towards the south, clear of the coping.
     const vent=s>0?j===-1:j===0,lower=s>0&&(j===-4||j===-3)
     const half=B/48-.002,extra=.028
     const left=x-half+(s>0&&j===0?extra:0)-(vent&&s>0?extra:0)
     const right=x+half-(s>0&&j===-2?extra:0)+(vent&&s>0?extra:0)
     const plank=(a,b)=>box(q,'wood',(left+right)/2,(a+b)/2,-.215,right-left,b-a,.102)
     if(!vent&&!lower){plank(lo,hi);continue}
     const sill=base+(vent?.812:.462),head=sill+(vent?.473:.235)
     plank(lo,sill);plank(head,hi)
     if(vent||j===-3){
      const width=vent?B/24+(s>0?.056:0):2*B/24,mid=vent?x:x-B/48
      const shade=box(q,'deep',mid,(sill+head)/2,-.438,width+.023,head-sill,.023)
      shade.name=vent?'山花上孔':'山花下孔'
      for(const d of [-1,1])box(q,'dark',mid+d*(width+.013)/2,(sill+head)/2,-.338,.016,head-sill,.184)
      for(const y of [sill,head])box(q,'dark',mid,y,-.331,width,.021,.198)
     }
    }
    box(q,'dark',0,base+.15,-.155,2*B+.22,.264,.31)
    for(const [m,off,h,d] of [['mortar',.17,.319,.424],['edge',.32,.046,.44],['lip',.395,.092,.394],['lime',.133,.035,.466],['lime',.374,.036,.452]]){
     box(q,m,0,base+off,.021,2*B+.24,h,d)
    }
   }
   pavilion(g,top,{group,box,cyl,orb,lathe,beam})
   // Purlins, ties and short roof posts under the two curved fields.
   for(let j=-3;j<=3;j++){
    let z=j*1.96,h=Y+rise(Z-Math.abs(z))-.484
    cyl(g,'wood',0,h,z,.206,14.56,.206,14).rotation.z=pi/2
   }
   for(let x of [-6.725,-2.375,2.375,6.725]){
    // Seat short posts between the actual faces of consecutive ties.
    let seat=16.81+.319
    box(g,'wood',x,16.81,0,.44,.638,14.12)
    for(let k=1;k<4;k++){
     let b=(4-k)*1.96,h=Y+rise(Z-b)-.914
     box(g,'wood',x,h,0,.359,.504,b*2+.376)
     if(h-.252>seat)for(let t of signs)box(g,'paint',x,(seat+h-.252)/2,b*t,.35,h-.252-seat,.362)
     seat=h+.252
    }
    const ridgeSeat=top-.484-.206
    box(g,'wood',x,(seat+ridgeSeat)/2,0,.307,ridgeSeat-seat,.383)
   }
   for(let s of signs)for(let j=0;j<38;j++){
    let x=(j-18.5)*.368
    const path=Array.from({length:5},(_,k)=>[x,Y+rise(Z-k*1.68)-.286,k*1.68*s])
    run(g,'faded',path,.124,.124,true)
   }
   // Liang, 薊縣獨樂寺觀音閣山門考, 卷首圖五 and p.72: 斗八藻井,
   // fine triangular lattice, surrounded by 平闇 with ~28 cm clear squares.
   // Section heights are read against the 4.75 m bay. Centre and cap are
   // fitted to the offset lotus seat and the two rows of crown ornaments.
   const zc=-1.25, rim=2.10, cap=.44, spring=height(16.05,1), apex=height(17.875,1)
   const well=group(g,0,spring,zc), riseH=apex-spring, tan=Math.tan(pi/8)
   well.name='斗八藻井'
   // Red backing and square lattice on the perimeter, carried by the ties.
   function panel(x,z,w,d){
    const nx=Math.round(w/.332),nz=Math.round(d/.332)
    box(g,'red',x,spring+.013,z,w,.045,d)
    for(let j=1;j<nx;j++)box(g,'teal',x+w*(j/nx-.5),spring-.041,z,.052,.068,d)
    for(let j=1;j<nz;j++)box(g,'teal',x,spring-.046,z+d*(j/nz-.5),w,.072,.052)
   }
   for(let s of signs){
    panel(4.55*s,0,3.992,7.48)
    box(g,'teal',2.147*s,spring-.06,0,.098,.134,7.48)
    const endZ=zc+s*rim
    box(g,'wood',0,spring-.108,endZ,4.75,.187,.167)
    box(g,'wood',0,spring-.108,s*3.74,13.45,.187,.19)
    panel(0,(endZ+s*3.74)/2,4.26,3.74-s*endZ)
   }
   for(let j=0;j<8;j++){
    const facet=group(well,0,0,0,j*pi/4)
    const y=r=>riseH*(rim-r)/(rim-cap)
    const panelPoint=(u,v)=>{
     const r=cap+v*(rim-cap), x=(u*2-1)*tan*r
     return [x,y(r),r,x,r]
    }
    grid(facet,'red',1,1,panelPoint)
    // Intersect the three families of parallel battens with the sloped
    // trapezoid. The varying depth keeps their broad faces from coinciding.
    const width=2*rim*tan/10, pitch=(rim-cap)/14
    for(let i=1;i<14;i++){
     const r=cap+i*pitch
     box(facet,'teal',0,y(r)-.024,r,2*r*tan,.059,.029)
    }
    const slope=width/(2*pitch)
    for(let s of signs)for(let i=-4;i<=8;i++){
     const b=rim*slope-i*width
     const lo=Math.max(cap,b/(slope+tan)),hi=Math.min(rim,b/(slope-tan))
     if(hi-lo<.03)continue
     const point=r=>[s*(r*slope-b),y(r)-.023+s*.004,r]
     beam(facet,'teal',point(lo),point(hi),.041,.029)
    }
    beam(facet,'teal',[cap*tan,riseH,cap],[rim*tan,0,rim],.147,.119)
    box(facet,'teal',0,-.068,rim,rim*tan*2+.047,.151,.123)
    box(facet,'teal',0,riseH-.037,cap,2*cap*tan+.048,.105,.092)
    if(j%2===0)continue
    // Clip the four corner pieces of the square ceiling to the octagon.
    const corner=group(facet,0,0,0,-pi/4), a=rim*tan
    const triangle=[a,0,rim,rim,0,rim,rim,0,a]
    surface(corner,'red',triangle,[0,1,1,1,1,0],Array(9).fill(1),[0,2,1])
    for(let i=1;i<4;i++){
     const r=rim-(rim-a)*i/4,d=r-a
     box(corner,'teal',r,-.036,rim-d/2,.049,.074,d)
     box(corner,'teal',rim-d/2,-.04,r,d,.079,.049)
    }
   }
   const lid=cap/Math.cos(pi/8)
   cyl(well,'red',0,riseH,0,lid,.075,lid,8).rotation.y=pi/8
  }
 }
}
