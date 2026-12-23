// 梁思成《蓟县独乐寺观音阁山门考》卷首平面、纵断面，图25、61。
// 水平尺度按内槽柱距估读。须弥坛栏顶 1.02 m，前供桌另立于地坪上。
// 莲瓣叠法、褪色及灰砖面参照实拍，未将照片贴到模型上。
// https://www.163.com/dy/article/JS4QN2RQ05563VHH.html
// https://www.sohu.com/a/208238991_340293
export function altar({T,g,group,box,mesh,palette}){
 const {PI:pi,sin,cos,abs}=Math
 const floor=group(g,0,.90,0),base=group(floor,0,0,-1),table=group(floor,0,0,2.05)
 floor.name='须弥坛与莲座'
 const stone=(hex)=>{const m=palette.stone.clone();m.color.setHex(hex);return m}
 const ash=stone(0x898580),edge=stone(0xb6a894),shade=stone(0x605950)
 const clay=stone(0xffffff)
 clay.vertexColors=true
 function surface(o,material,xyz,indices,colors,uv){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uv){
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.userData.fixed=true
  }
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(o,material,geo)
 }

 // Continuous mitres around the four faces. Each section lists the height,
 // setback and finish of the course ending there, including the undercuts.
 function moulding(parent,w,d,rows){
  for(let j=1;j<rows.length;j++){
   const [y0,a]=rows[j-1],[y1,b,mat]=rows[j],v=[],idx=[]
   for(let k=0;k<4;k++){
    for(const [y,s] of [[y0,a],[y1,b]]){
     for(const i of [k,(k+1)%4]){
      v.push((i===0||i===3?-1:1)*(w/2-s),y,(i<2?1:-1)*(d/2-s))
     }
    }
    const i=k*4
    idx.push(i,i+1,i+2,i+2,i+1,i+3)
   }
   surface(parent,mat,v,idx)
  }
 }
 moulding(base,9.60,5.00,[
  [0,0],[.11,0,ash],[.125,.015,edge],[.168,.015,ash],
  [.185,.052,edge],[.215,.084,ash],[.245,.128,edge],[.31,.209,ash],
  [.327,.209,edge],[.337,.23,shade],[.566,.23,ash],[.578,.211,shade],
  [.605,.197,ash],[.628,.167,edge],[.648,.121,ash],[.667,.121,edge],
  [.68,.067,shade],[.715,.038,ash],[.743,.047,edge]
 ])
 // Narrow joints in the real grey paving remain visible around the lotus.
 box(base,ash,0,.009,0,9.599,.018,4.999)
 box(base,shade,0,.704,0,9.507,.078,4.907)
 const pavers=[],paving=[],paverColors=[]
 for(let j=0;j<8;j++)for(let i=0;i<12;i++){
  const x=(i-5.5)*.79,z=(j-3.5)*.61,k=pavers.length/3
  const c=ash.color.clone().multiplyScalar(.94+.095*sin(i*5+j*4.32))
  for(const [s,t] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
   pavers.push(x+s*.3925,.745,z+t*.3025)
   paverColors.push(c.r,c.g,c.b)
  }
  paving.push(k,k+1,k+2,k,k+2,k+3)
 }
 surface(base,clay,pavers,paving,paverColors)

 // The bracket-shaped cut of a kunmen is quite shallow. Inset its dark
 // field behind the lighter arris instead of drawing a line on a flat wall.
 const half=[[0,.75],[.27,.75],[.315,.99],[.36,.99],[.366,.76],[.408,.67],
  [.433,.83],[.46,.86],[.492,.7],[.5,.5]]
 const end=half.concat(half.slice(0,-1).reverse().map(([x,y])=>[x,1-y]))
 const outline=end.concat(end.slice(1,-1).map(([x,y])=>[-x,1-y]))
 function kunmen(parent,w,n){
  const pos=[],idx=[],col=[],count=outline.length
  const pitch=w/n
  const outer=outline.map(([x,y])=>new T.Vector2(x*(pitch-.035),.351+y*.202))
  // Inset by the actual edge normal. Scaling this concave outline about
  // the centre folds over the small lobes either side of the throat.
  const inward=outer.map((p,i)=>{
   const q=outer[(i+1)%count]
   return new T.Vector2(q.y-p.y,p.x-q.x).normalize()
  })
  const offset=inward.map((a,i)=>{
   const b=inward[(i+count-1)%count]
   return a.clone().add(b).multiplyScalar(1/(1+a.dot(b)))
  })
  const faces=T.ShapeUtils.triangulateShape(outer.map((p,i)=>p.clone().addScaledVector(offset[i],.013)),[]).flat()
  for(let j=0;j<n;j++){
   const at=pos.length/3
   for(const [d,z,tone] of [[0,.003,0x71695c],[.006,.013,0xb6ac99],[.013,.004,0x5d564e]]){
    const color=new T.Color(tone)
    for(let i=0;i<count;i++){
     const p=outer[i].clone().addScaledVector(offset[i],d)
     pos.push((j+.5-n/2)*pitch+p.x,p.y,z)
     col.push(color.r,color.g,color.b)
    }
   }
   for(let i=0;i<2*count;i++){
    const a=at+i,b=i%count===count-1?a-count+1:a+1
    idx.push(a,a+count,b,b,a+count,b+count)
   }
   for(const i of faces)idx.push(at+2*count+i)
  }
  surface(parent,clay,pos,idx,col)
 }
 for(let s of [-1,1]){
  kunmen(group(base,s*4.57,0,0,s*pi/2),4.48,3)
  kunmen(group(base,0,0,s*2.27,s>0?0:pi),9.08,6)
 }
 // Low lattice rail above the waist, behind the separate offering table.
 function rail(parent,w,n){
  box(parent,'deep',0,.791,0,w,.079,.079)
  box(parent,'red',0,1,0,w,.04,.068)
  for(let i=0;i<=n;i++){
   const x=(i/n-.5)*w
   box(parent,'dark',x,.91,0,.064,.32,.067)
   box(parent,'wood',x,1.073,0,.078,.037,.081)
  }
  // Recessed fretwork lies in one plane inside the open frame.
  const v=[],idx=[]
  for(let i=0;i<n;i++){
   const step=(w/n-.06)/4
   for(let j=0;j<4;j++){
    const x=-w/2+w/n*i+.03+j*step
    for(const [u,t,l,h] of [[0,0,1,.16],[.15,.16,.1,.84],[.25,.84,.58,.16],
      [.73,.32,.1,.52],[.43,.32,.30,.16],[.43,.48,.1,.20]]){
     const k=v.length/3,a=x+u*step,b=.829+t*.153,c=a+l*step,d=b+h*.153
     v.push(a,b,0,c,b,0,c,d,0,a,d,0);idx.push(k,k+1,k+2,k,k+2,k+3)
    }
   }
  }
  surface(parent,'wood',v,idx)
 }
 for(let s of [-1,1]){
  rail(group(base,s*4.67,0,0,s*pi/2),4.76,5)
  rail(group(base,0,0,s*2.38),9.34,10)
 }

 // The table has separate ogees, a deeper lower shoe and plain framed
 // waist panels. The survey calls the previous decoration lost.
 moulding(table,7.89,.964,[
  [0,0],[.155,0,'dark'],[.18,.017,'wood'],[.224,.017,'deep'],
  [.25,.058,'red'],[.301,.058,'dark'],[.345,.019,'wood'],
  [.364,.019,'deep'],[.404,.085,'dark'],[.439,.123,'wood'],
  [.493,.147,'red'],[.527,.174,'dark'],[.548,.147,'wood'],
  [.804,.147,'red'],[.824,.109,'dark'],[.845,.07,'wood'],
  [.878,.07,'deep'],[.924,.09,'red'],[.957,.062,'dark'],
  [.99,.035,'wood'],[1.022,.035,'deep'],[1.05,.008,'red']
 ])
 box(table,'dark',0,.009,0,7.889,.018,.963)
 box(table,'wood',0,1.058,0,7.89,.044,.964)
 for(const s of [-1,1]){
  for(let i=-4;i<=4;i++)box(table,'dark',i*.943,.678,s*.345,.043,.273,.038)
  for(let y of [.558,.797])box(table,'wood',0,y,s*.343,7.57,.027,.043)
 }

 // In the uploaded mesh the feet and the hanging ribbons have different
 // centres. This ellipse encloses both without distorting the figure.
 const lotus=group(floor,0,0,-1.155),N=60,tau=pi*2
 const rings=[
  [.74,2.46,1.82,0x7c7870],[.787,2.52,1.88,0xa29a90],
  [.856,2.52,1.88,0x827e78],[.89,2.39,1.75,0xb7b0a1],
  [.912,2.31,1.61,0x5e4a41],[1.275,2.46,1.76,0x664c42],
  [1.73,2.596,1.896,0x78594c],[2.065,2.64,1.94,0x8a6957],
  [2.11,2.64,1.94,0xada08b]
 ]
 const body=[],tris=[],rgb=[]
 for(const [y,a,b,hex] of rings){
  const c=new T.Color(hex)
  for(let i=0;i<N;i++){
   const t=tau*i/N,k=body.length/3,l=i===N-1?k-N+1:k+1
   body.push(a*sin(t),y,b*cos(t));rgb.push(c.r,c.g,c.b)
   if(k>=N)tris.push(k-N,l-N,k,k,l-N,l)
  }
 }
 const cap=body.length/3
 body.push(0,2.11,0);rgb.push(.31,.27,.215)
 for(let j=0;j<N;j++)tris.push(cap,cap-N+j,cap-N+(j+1)%N)
 surface(lotus,clay,body,tris,rgb)

 // Two staggered rows of broad, upright petals with a short tier at the
 // foot. The vertical crease divides the worn white tip and red underpaint.
 // A return at the top and sides sinks into the drum, closing the silhouette.
 const rows=[
  [.887,.398,2.27,2.49,.20,.5],
  [.897,.738,2.255,2.54,.19,0],
  [1.39,.80,2.42,2.66,.12,.5]
 ]
 for(const [j,[baseY,h,start,finish,bulge,offset]] of rows.entries()){
  const pos=[],idx=[],colors=[],uv=[]
  const columns=j?[ -1,-.935,-.805,-.33,0,.34,.81,.932,1 ]:[-1,-.86,-.42,0,.45,.88,1]
  const levels=j?[0,.17,.4,.585,.66,.84,.965,1,1,1.02]:[0,.41,.77,.96,1,1,1.04]
  for(let i=0;i<20;i++){
   const phase=i*2.61+j*1.728,scale=1+.026*sin(phase)
   const root=pos.length/3
   for(const [k,v] of levels.entries())for(const [n,u] of columns.entries()){
    const t=Math.min(v,1),side=abs(u)
    const tip=v>1,lip=t>.93||side>.9
    const shoulder=1-.08*(1-t)**2-.055*t**7
    const theta=tau*(i+offset+.546*u*shoulder+.012*t*sin(phase))/20
    const centre=1-side,roll=1-side**5
    const radius=start+(finish-start)*(1-(1-t)**1.58)+bulge*roll*(.45+.55*sin(2.28*t))
      +.03*centre**4-.093*side**9-(tip?.19:0)+.009*sin(phase+4*u)*t
    const y=baseY+h*scale*(t-(.116*side+.045*side**5)*t**3-(tip?.142:0))
    pos.push(radius*sin(theta),y,(radius-.7)*cos(theta))
    const flake=.5+.3*sin(phase+6*u+9*v)+.17*sin(phase*2-11*u+6*v)
    const paint=new T.Color(j===2?0xb25e48:0x9b5a49)
    const c=paint.lerp(new T.Color(0xd4c7b0),lip?.79:Math.min(1,(t>.61?.44:.02)+.56*flake))
    const tone=(.6+.4*roll)*(tip?.52:.71+.29*flake+.13*centre)
    colors.push(c.r*tone,c.g*tone,c.b*tone)
    uv.push(.29*u+i*.188,.52*v+phase*.14)
    // Duplicate the lip for the inward return, without joining the two
    // coincident rows. Otherwise the underside would pull its normal in.
    if(n&&k&&levels[k]!==levels[k-1]){
     const a=root+k*columns.length+n,b=a-columns.length
     idx.push(b-1,b,a-1,a-1,b,a)
    }
   }
  }
  surface(lotus,clay,pos,idx,colors,uv)
 }
}
