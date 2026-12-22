// The four sloping aprons meet along straight plan diagonals. At the upper
// break, the front and rear fields continue to the ridge and enclose two gables.
export function roofs({T,group,box,cyl,mesh,orb,beam,lathe,faceSides,rand,roof,skirt,upper,palette}){
 const pi=Math.PI, sin=Math.sin,cos=Math.cos,signs=[-1,1],V=T.Vector3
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
  let geo=new T.BufferGeometry()
  for(let [key,array,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(array,size))
  geo.setIndex(idx);geo.computeVertexNormals();geo.userData.fixed=true
  return mesh(g,m,geo)
 }
 function bell(g,x,y,z){
  let b=group(g,x,y,z,pi/4)
  cyl(b,'iron',0,-.138,0,.014,.323,.014,6)
  orb(b,'bronze',0,-.215,0,.068,.065,.066)
  lathe(b,'bronze',0,-.5,0,[[.106,0],[.128,.015],[.105,.049],[.077,.238],[.055,.261],[0,.262]],8)
  cyl(b,'iron',0,-.586,0,.012,.233,.012,6)
  let blade=new T.Shape()
  blade.moveTo(0,0);blade.quadraticCurveTo(.055,-.06,.119,-.06);blade.lineTo(.098,-.159);blade.lineTo(0,-.249)
  blade.lineTo(-.098,-.159);blade.lineTo(-.119,-.06);blade.quadraticCurveTo(-.055,-.06,0,0)
  mesh(b,'bronze',new T.ExtrudeGeometry(blade,{depth:.016,bevelEnabled:false,curveSegments:3}),0,-.676,0)
 }
 function beast(g,p,a,n){
  let b=group(g,...p,a)
  if(n===0){
   box(b,'ridge',0,.036,0,.293,.084,.257)
   lathe(b,'slate',0,0,0,[[.145,.071],[.113,.176],[.072,.246],[.12,.299],[.082,.417],[.051,.436],[.033,.489],[0,.51]],8)
  }else{
   orb(b,'slate',0,.128,0,.107,.112,.172)
   beam(b,'slate',[0,.152,.064],[0,.324,.119],.101,.083,true)
   orb(b,'slate',0,.328,.154,.08,.066,.12)
   for(let s of signs)beam(b,'ridge',[s*.042,.34,.112],[s*.064,.424,.094],.048,.009,true)
   beam(b,'slate',[0,.148,-.1],[0,.295,-.251],.074,.015,true)
  }
 }
 function chi(g,x,y,z,a,s=1){
  let b=group(g,x,y,z,a);b.scale.setScalar(s)
  let sh=new T.Shape()
  sh.moveTo(-.56,0);sh.lineTo(.46,0);sh.quadraticCurveTo(.57,.33,.21,.73)
  sh.bezierCurveTo(-.17,1.16,-.45,1.32,-.644,1.132)
  sh.bezierCurveTo(-.818,.949,-.687,.78,-.566,.957)
  sh.bezierCurveTo(-.408,1.02,-.21,.7,-.543,.432);sh.lineTo(-.56,0)
  mesh(b,'ridge',new T.ExtrudeGeometry(sh,{depth:.27,bevelSize:.046,bevelThickness:.065,bevelSegments:2,curveSegments:7}),0,0,-.135)
  orb(b,'slate',.279,.295,0,.361,.221,.259)
  orb(b,'ridge',.554,.208,0,.241,.102,.222)
  for(let t of signs){
   orb(b,'edge',.367,.367,t*.211,.117,.11,.053)
   orb(b,'slate',.396,.37,t*.253,.046,.055,.019)
   for(let i=0;i<6;i++)beam(b,'edge',[.134-i*.074,.377+i*.097,t*.193],[.389-i*.1,.456+i*.102,t*.195],.028,.041)
   beam(b,'ridge',[.33,.435,t*.14],[-.027,.765,t*.344],.099,.012,true)
  }
 }
 for(let high of [false,true]){
  let g=high?roof:skirt, X=high?13.562:13.495,Z=high?10.577:10.51,L=high?5.98:3.48,Y=high?16.99:7.37
  const rise=t=>high?t*.166+.0266*t*t:t*.275+.038*t*t
  const tip=(a,t)=> (high?1.24:.525)*Math.pow(Math.max(0,1-a/(high?5.34:4.66)),2.55)*Math.max(0,1-t/L)
  faceSides(g,X,Z,(side,w,d,i)=>{
   let end=high&&!(i%2)?Z:L, width=t=>w-Math.min(t,L)
   const point=(x,t,dy=0)=>[x,Y+rise(t)+tip(w-Math.abs(x),t)+dy,-t]
   // Shadow boards and the continuous curved surface under the round tiles.
   for(let [m,dy,back] of [['pantile',0,false],['wood',-.206,true]]){
    grid(side,m,64,high?20:10,(u,v)=>{
     let t=v*end,x=(2*u-1)*width(t)
     return [...point(x,t,dy),x/1.94,(t*1.12)/2.28]
    },back)
   }
   for(let [m,dz,y,h,b] of [['red',.02,-.135,.202,.11],['dark',.39,-.296,.145,.12],['red',.935,-.364,.137,.14]]){
    let len=w-dz
    for(let k=0;k<42;k++){
     let a=len*(k/21-1),b1=a+len/21
     beam(side,m,point(a,dz,y),point(b1,dz,y),h,b)
    }
   }
   let nt=Math.round(w*2/.32),step=w*2/nt
   for(let j=0;j<nt;j++){
    let x=(j+.5)*step-w,last=w-Math.abs(x),length=last>=L?end:last
    let n=Math.max(1,Math.ceil(length/.50)),tone=.88+.26*rand()
    grid(side,'tile',6,n,(u,v)=>{
     let t=(length+.079)*v-.073
     const a=pi*u,xx=x-.103*cos(a)
     return [...point(xx,t,.019+.11*sin(a)),u*.24+(j%8)*.21,t*1.092/2.28,tone]
    })
    let y=point(x,-.07)[1]
    cyl(side,'ridge',x,y+.018,.079,.109,.059,.109,12).rotation.x=pi/2
    cyl(side,'slate',x,y+.018,.114,.079,.016,.079,10).rotation.x=pi/2
    cyl(side,'edge',x,y+.018,.126,.034,.015,.034,8).rotation.x=pi/2
    let b=x+step*.5
    if(j<nt-1)grid(side,'ridge',6,1,(u,v)=>[b+(u-.5)*step,point(b,0)[1]-.067*sin(pi*u)-.026-v*.028,.086-.14*v,u*.2,v*.12])
    let start=Math.min(length,high?3.65:3.73)
    if(start>.47){
     let f=point(x,.48,-.39),a=point(x,start,-.40)
     beam(side,'wood',f,a,.151,.171,true)
     beam(side,'faded',point(x,.412,-.395),f,.152,.156,true)
    }
    if(start>.13){
     let f=point(x,.032,-.261)
     beam(side,'wood',f,point(x,Math.min(1.95,start),-.29),.113,.111)
     beam(side,'end',point(x,-.013,-.262),f,.105,.104)
    }
   }
   // A corner belongs to the right-hand end of one face only.
   let hp=(t,y)=>point(w-t,t,y)
   for(let [offset,h,b,m] of [[-.38,.324,.335,'dark'],[-.186,.23,.378,'wood'],[.133,.26,.357,'ridge'],[.293,.096,.393,'edge'],[.366,.091,.224,'slate']]){
    for(let k=0;k<16;k++){
     let l=L/16
     beam(side,m,hp(k*l-.014,offset),hp((k+1)*l,offset),h,b)
    }
   }
   for(let j=0;j<4;j++)beast(side,hp(.175+.414*j,.417),pi/4,j)
   chi(side,...hp(1.988,.332),-pi/4,.535)
   for(let t of [.305,1.056])bell(side,...hp(t,-.493))
   if(!high){
    for(let [m,dy,h,dep] of [['ridge',.117,.285,.329],['edge',.255,.071,.374],['ridge',.397,.265,.29],['edge',.563,.081,.312]])box(side,m,0,Y+rise(L)+dy,-L,2*width(L)+.295,h,dep,.93)
   }
  })
  if(high){
   let top=Y+rise(Z),A=X-L,B=Z-L,base=Y+rise(L)
   function crest(z,y,width,h,depth,mat){box(g,mat,0,y,z,width,h,depth,.64)}
   for(const [m,y,h,d] of [['ridge',.083,.322,.66],['edge',.251,.095,.609],['slate',.449,.315,.418],['edge',.638,.102,.562],['ridge',.736,.104,.347]]){
    crest(0,top+y,A*2+.069,h,d,m)
   }
   for(let s of signs){
    for(let j=-12;j<=12;j++){
     let x=j*.54
     box(g,'ridge',x,top+.452,.221*s,.505,.265,.032)
     orb(g,'edge',x,top+.446,s*.246,.121,.105,.039)
     for(let t of signs)orb(g,'slate',x+t*.12,top+.462,s*.245,.05,.037,.026)
    }
    chi(g,A*s,top+.304,0,s===1?0:pi,1.14)
    const q=group(g,A*s,0,0,s*pi/2)
    for(let t of signs){
     for(let [m,dy,h,d] of [['ridge',.134,.318,.372],['edge',.298,.081,.413],['slate',.431,.218,.259],['ridge',.536,.071,.337],['red',-.321,.378,.219],['faded',-.522,.086,.237]]){
      for(let k=0;k<14;k++){
       let path=u=>[t*u*B,Y+rise(Z-u*B)+dy,-.032]
       beam(q,m,path(k/14),path((k+1)/14),h,d)
      }
     }
     chi(q,t*B,base+.321,0,t===1?0:pi,.69)
     beam(q,'wood',[0,top-.445,-.113],[t*B,base-.148,-.113],.21,.134)
    }
    for(let j=-23;j<=23;j++){
     let x=j*B/24,h=Y+rise(Z-Math.abs(x))-base-.16
     if(h>0)box(q,'paint',x,base+h/2,-.45,B/24-.009,h,.12,.48)
    }
    box(q,'dark',0,base+.149,-.177,2*B+.21,.262,.39)
    box(q,'red',0,base+1.175,-.177,.278,2.42,.278)
    for(let t of signs)beam(q,'wood',[0,base+1.775,-.179],[t*1.568,base+.178,-.179],.193,.242)
    for(let j=0;j<4;j++)box(q,j%2?'gold':'teal',0,base+2.38-.22*j,.004,.55+j*.23,.093,.151)
   }
   for(let [m,y,w,h] of [['ridge',.839,.42,.48],['edge',1.054,.624,.115],['slate',1.176,.354,.182],['edge',1.313,.471,.089]])box(g,m,0,top+y,0,w,h,w)
   orb(g,'bronze',0,top+1.425,0,.103,.14,.103)
   // Purlins, ties and short roof posts under the two curved fields.
   for(let j=-3;j<=3;j++){
    let z=j*1.96,h=Y+rise(Z-Math.abs(z))-.484
    cyl(g,'wood',0,h,z,.206,14.56,.206,14).rotation.z=pi/2
   }
   for(let x of [-6.725,-2.375,2.375,6.725]){
    box(g,'wood',x,16.81,0,.44,.638,14.12)
    for(let k=1;k<4;k++){
     let b=(4-k)*1.96,h=Y+rise(Z-b)-.914,lo=k===1?17.07:Y+rise(Z-b-1.96)-.638
     box(g,'wood',x,h,0,.359,.504,b*2+.376)
     for(let t of signs)box(g,'paint',x,(lo+h)/2,b*t,.361,h-lo,.362)
    }
    box(g,'wood',x,top-1.421,0,.307,1.568,.383)
   }
   for(let s of signs)for(let j=0;j<38;j++){
    let x=(j-18.5)*.368
    for(let k=0;k<4;k++){
     let z=k*1.68,a=Y+rise(Z-z)-.286,b=Y+rise(Z-z-1.68)-.286
     beam(g,'faded',[x,a,z*s],[x,b,(z+1.68)*s],.124,.124,true)
    }
   }
   // Octagonal coffer above the figure, viewed from the well.
   const coffer=group(g,0,.96,0)
   for(let s of signs){
    box(g,'wood',0,17.212,2.668*s,6.02,.25,.36)
    box(g,'red',0,17.962,2.668*s,6.02,.525,.294)
    box(g,'wood',s*2.668,17.962,0,.294,.525,5.31)
    for(let t of signs)box(g,'paint',2.375*s,17.508,2.668*t,.278,.489,.313)
   }
   for(let k=0;k<7;k++){
    let r=2.82-k*.324,y=17.354+k*.158
    for(let j=0;j<8;j++){
     let a=j*pi/4,b=group(coffer,0,y,0,a);b.translateZ(r)
     box(b,k%2?'paint':'teal',0,0,0,r*.836,.185,.351)
     box(b,'bronze',0,-.106,0,r*.836,.049,.098)
     box(b,'red',0,.054,-.179,r*.81,.117,.203)
    }
   }
   cyl(coffer,'teal',0,18.299,0,1.06,.123,1.06,32)
   for(let i=0;i<16;i++){
    let p=group(coffer,0,18.22,0,pi*i/8);orb(p,'gold',0,0,.542,.097,.066,.38)
   }
   orb(coffer,'red',0,18.174,0,.306,.134,.306,16)
  }
 }
}
