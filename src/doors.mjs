// South entrance. Panel divisions are read from the right-hand opening
// in full14 and full8. Full1 shows the depth of the pierced transom and
// the inner leaves folded back behind the stiles of the outer pair.
export function entrance({T,palette,box,group,mesh}){
 const paint=(color)=>{
  const m=palette.red.clone()
  m.color.set(color)
  return m
 }
 const red=paint(0xb86856),edge=paint(0xd58a71)
 const field=paint(0xffffff)
 field.userData.tex='column'
 field.name='旧朱漆门板'
 function geometry(p,ids,levels){
  const rgb=[]
  if(levels)for(const s of levels)rgb.push(Math.min(1,s),s,s)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  if(levels)geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  return geo
 }
 // Recess each board within the rails. A raised central field and a
 // splayed reveal catch different light even on the narrow waist rails.
 function panel(g,y,w,h,seed){
  const p=[],ids=[],uv=[],levels=[]
  const off=.57*seed%1
  function loop(d,z,tone){
   const n=p.length/3
   for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const x=i*(w*.5-d),v=j*(h*.5-d)
    p.push(x,v,z)
    levels.push(tone)
    uv.push(off+x*.68,.55-v*.7+.039*Math.sin(seed))
   }
   if(n>4)for(let k=0;k<4;k++){
    const a=n+k,b=n+(k+1)%4
    ids.push(a-4,b-4,b,b,a,a-4)
   }
  }
  loop(0,-.033,.71)
  loop(0,.053,1.12)
  loop(.022,.024,.46)
  if(h>.39)loop(.045,.024,.91)
  loop(.063,.039,.94)
  const a=p.length/3-4
  ids.push(0,2,1,0,3,2,a,a+1,a+2,a,a+2,a+3)
  const geo=geometry(p,ids,levels)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.userData.fixed=true
  mesh(g,field,geo,0,y,0).name=h>.39?'裙板':'绦环板'
 }
 // Five full diamonds across the light. Clip continuous staves against
 // the inner edge of the rebate. Their sawn ends disappear in the frame.
 function lattice(g,y,w,h){
  const step=w/5
  const p=[],ids=[]
  for(const sign of [-1,1])for(let k=-Math.ceil(h/step);k<=Math.ceil(h/step);k++){
   const c=(k+.5)*step
   const l=Math.max(-w/2,-h/2-c)-.008,r=Math.min(w/2,h/2-c)+.008
   if(r-l<.03)continue
   const n=p.length/3
   for(const z of [-.019,.025])for(const [t,s] of [[l,-1],[r,-1],[r,1],[l,1]]){
    const d=sign*s*.0098
    p.push(t-d,sign*(t+c+d),z+sign*.0015)
   }
   for(const [a,b,c,d] of [[4,5,6,7],[3,2,1,0],[0,1,5,4],[2,3,7,6]])
    ids.push(n+a,n+b,n+c,n+a,n+c,n+d)
  }
  mesh(g,edge,geometry(p,ids),0,y,0).name='菱格'
 }
 // Staggered pairs of arched openings. Their centres on the first and
 // last courses meet the border, leaving only a half-height opening.
 function screen(g,w,h){
  const V=(x,y)=>new T.Vector2((x/7-.5)*w,(y/4-.5)*h)
  const outer=[V(0,0),V(7,0),V(7,4),V(0,4)],holes=[]
  for(let j=0;j<=4;j++)for(let k=0;k<7;k++){
   if((j+k)%2)continue
   for(const s of [-1,1]){
    const x=k+.5
    const points=j===0?[[.103,.07],[.695,.07],[.501,.379],[.112,.42]]:
      j===4?[[.134,-.417],[.49,-.34],[.68,-.07],[.09,-.07]]:
      [[.083,-.412],[.723,-.161],[.612,.193],[.353,.399],[.124,.355]]
    const scale=(k===0&&s<0||k===6&&s>0)?.55:1
    const hole=points.map(([u,v])=>V(x+s*u*scale,j+v+.024*Math.cos(k*23+j*7+s)))
    if(s===1)hole.reverse()
    holes.push(hole)
   }
  }
  const tris=T.ShapeUtils.triangulateShape(outer,holes)
  const points=outer.concat(...holes),n=points.length
  const p=[],ids=[]
  for(const z of [.121,.06])for(const {x,y} of points)p.push(x,y,z>.1?z+.002*Math.sin(83*x+29*y)*Math.cos(47*y):z)
  for(const [a,b,c] of tris)ids.push(a,b,c,a+n,c+n,b+n)
  // Separate front and edge normals at the cut rim.
  const span=n-4
  p.push(...p.slice(12,3*n),...p.slice(3*n+12,6*n))
  let i=2*n
  for(const hole of holes){
   for(let j=0;j<hole.length;j++){
    const a=i+j,b=i+(j+1)%hole.length
    ids.push(a,a+span,b+span,a,b+span,b)
   }
   i+=hole.length
  }
  const uv=[],levels=[]
  for(let j=0;j<p.length;j+=3){
   const x=p[j],y=p[j+1],z=p[j+2]
   uv.push(.37+x*.74+z,.51-y*.83+.21*z)
   const worn=.5+.5*Math.sin(91*x+33*y)
   levels.push(j<3*n?.82+.89*worn:j<6*n?.68:.32+.24*worn)
  }
  const geo=geometry(p,ids,levels)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.userData.fixed=true
  mesh(g,field,geo).name='镂空横披'
 }
 function reveal(g,y,w,h,d,z,back){
  const p=[],ids=[]
  for(const [s,t] of [[0,z],[d*.43,z-.021],[d*.67,z-.013],[d,z-.033],[d,back]]){
   for(const [x,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push(x*(w*.5-s),v*(h*.5-s),t)
  }
  for(let k=0;k<16;k++){
   const a=k,b=k%4===3?k-3:k+1
   ids.push(a,b,b+4,a,b+4,a+4)
  }
  const levels=[1.18,.41,1.31,.64,.35].flatMap(v=>[v,v,v,v])
  mesh(g,red,geometry(p,ids,levels),0,y,0)
 }
 function leaf(g,w,h,i){
  const sw=w*.128,light=w-2*sw
  for(const s of [-1,1])box(g,red,s*(w-sw)/2,h/2,0,sw,h,.108)
  const courses=[[.03,.09],[.127,.364],[.399,.452],[.488,.86],[.894,.963]]
  let prev=0
  for(const [a,b] of courses){
   const y=(a+b)*h/2,H=(b-a)*h
   box(g,red,0,(a+prev)*h/2,0,light,(a-prev)*h,.108)
   if(a===.488){
    reveal(g,y,light,H,.026,.054,-.019)
    lattice(g,y,light-.052,H-.052)
   }else panel(g,y,light,H,i+7*a)
   prev=b
  }
  box(g,red,0,(prev+1)*h/2,0,light,(1-prev)*h,.108)
 }
 return function doors(g,w,h,isHigh,open){
  const W=w-.398,inner=W-.26,leafWidth=inner/4
  const bottom=isHigh?.129:.166,head=isHigh?h-.12:h-.817
  for(const sign of [-1,1])
   box(g,red,sign*(W-.13)/2,h/2,0,.13,h,.308)
  box(g,'wood',0,bottom/2,0,inner,bottom,.368)
  if(isHigh)box(g,red,0,(head+h)/2,0,inner,h-head,.308)
  else{
   const pitch=inner/3,bar=.149,rail=.151
   const height=h-head-2*rail
   for(const y of [head+rail/2,h-rail/2])box(g,red,0,y,0,inner,rail,.308)
   for(let j=0;j<4;j++){
    const end=j===0||j===3
    const x=(j-1.5)*pitch+(j===0?bar*.25:j===3?-bar*.25:0)
    box(g,red,x,(h+head)/2,0,end?bar/2:bar,height,.308)
   }
   for(let j=-1;j<=1;j++){
    const pane=group(g,j*pitch,(h+head)/2,0)
    const d=.089
    reveal(pane,0,pitch-bar,height,d,.154,.06)
    screen(pane,pitch-bar-2*d,height-2*d)
   }
  }
  for(let i=0;i<4;i++){
   const sign=i<2?-1:1,folded=open&&(i===1||i===2)
   // Swing about the edge shared with the closed leaf, a quarter turn
   // into the room. Centre hinges leave a clear passage of two leaves.
   const x=folded?sign*(leafWidth-.059):(i-1.5)*leafWidth
   const g0=group(g,x,bottom+.005,folded?.037-leafWidth/2:.037,folded?-sign*Math.PI/2:0)
   g0.name=folded?'内开隔扇':'隔扇'
   leaf(g0,leafWidth-.009,head-bottom-.01,i)
  }
 }
}
