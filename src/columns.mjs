// Graded circular posts, flush column bases, and the chamfered outer struts.
// Dimensions between the documented levels are inferred from full8, full14
// and full4. Wrapping and variations of old paint are illustrative.
export function columns({T,mesh,palette,bottom}){
  const paint=palette.red.clone()
  paint.color.set(0xffffff)
  paint.name='旧朱漆柱'
  paint.userData.tex='column'
  paint.vertexColors=true
  const stone=palette.rock.clone()
  stone.vertexColors=true
  const tau=Math.PI*2,{sin,cos}=Math
  let number=0
  // Cross sections share a vertical texture coordinate. The scarf at the
  // shoulder is formed by the profile itself, without an applied metal band.
  function turn(g,x,y,z,r,rows,n,kind){
    const foot=kind==='stone',square=kind==='strut',inside=kind==='inner'
    const p=[],uv=[],colors=[],indices=[]
    const h=rows.at(-1)[0],id=++number
    const hash=i=>{const a=sin(id*724+i*3.791)*31341;return a-Math.floor(a)}
    const off=hash(95),flip=id%2?1:-1
    const fade=.87+.13*hash(31)
    const tint=inside?[.69,.88,1.10]:square?[.98,.98,.97]:[1,1,1]
    const outline=[[0,1],[.73,1],[.916,.916],[1,.73]]
    for(let j=0;j<rows.length;j++){
      const [dy,width,level=1]=rows[j],t=dy/h
      for(let i=0;i<=n;i++){
        const u=i/n,a=tau*u,b=i%n
        let S=sin(a),C=cos(a)
        if(square){
          const [ax,az]=outline[b%4],angle=Math.floor(b/4)*Math.PI/2
          S=ax*cos(angle)+az*sin(angle);C=az*cos(angle)-ax*sin(angle)
        }
        const worn=.5+.5*sin(3*a+id+t*8)*cos(7*a-id+t*17)
        const irregular=foot?.009*sin(a*3+id)+.009*(hash(b*3+j)-.5):
          .004*sin(a*4+id+t*.6)+.002*sin(a*7+t*3+id)
        const R=r*width*(1+irregular)
        p.push(S*R,dy,C*R)
        const head=kind==='outer'?(y<10?.061:.018)+.012*hash(72):.104+.06*hash(72)
        uv.push(off+u*flip,head+(.991-head)*(1-t)+.004*sin(a*2+id)+.001*sin(a*5+t))
        const patina=foot?(.85+.15*worn):(.94+.085*worn)
        const shade=fade*level*patina
        const rub=!foot&&t<.28?Math.pow(worn,3)*(.28-t)*1.39:0
        colors.push(shade*tint[0],shade*(tint[1]+rub),shade*(tint[2]+rub*.64))
        if(j>0&&i<n){
          const l=(j-1)*(n+1)+i,k=l+n+1
          indices.push(l,l+1,k,l+1,k+1,k)
        }
      }
    }
    // Independent cap rings preserve the edge at both bearing surfaces.
    for(let j of [0,rows.length-1]){
      let k=p.length/3
      for(let i=0;i<n;i++){
        const l=(j*(n+1)+i)*3
        p.push(p[l],p[l+1],p[l+2])
        colors.push(.58,.55,.53)
        uv.push(.5+p[l]*.4,.5+p[l+2]*.4)
      }
      for(let i=1;i<n-1;i++)j?indices.push(k,k+i,k+i+1):indices.push(k,k+i+1,k+i)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(!foot){
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.userData.fixed=true
    }
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const normal=geo.attributes.normal
    for(let j=0;j<rows.length;j++){
      const left=j*(n+1),right=left+n
      const a=new T.Vector3().fromBufferAttribute(normal,left).add(new T.Vector3().fromBufferAttribute(normal,right)).normalize()
      for(const i of [left,right])normal.setXYZ(i,a.x,a.y,a.z)
    }
    const o=mesh(g,foot?stone:paint,geo,x,y,z)
    o.name=foot?'柱础':square?'檐角撑柱':inside?'内槽柱':'外檐柱'
    return o
  }
  function foot(g,x,z,r){
    const outer=r<=.19
    const rows=outer?
      [[0,1.04,.56],[.018,1.17,.76],[.043,1.245,.84],[.08,1.266,.91],
       [.111,1.23,.97],[.132,1.142,1],[.141,1.01,.96],[.143,.88,.78]]:
      [[0,1.27,.62],[.016,1.32,.76],[.032,1.297,.88],[.045,1.219,.97],[.05,1.08,.87],[.052,.986,.71]]
    return turn(g,x,bottom-.017,z,r,rows,20,'stone')
  }
  function pillar(g,x,z,low,high,r,inner=false,buried=false){
    const strut=r<.18
    if(low===bottom){foot(g,x,z,r);low+=.033}
    if(strut&&low<2)low=bottom+.124
    const h=high-low
    if(strut){
      const rows=[[0,.963,.64],[.018,1.01,.72],[.056,1,.84],[.202,1,.94],[.39,1],
        [.28*h,.998],[.52*h,.988],[.77*h,.98],[h-.77,.964],[h-.61,.957],
        [h-.58,.945,.98],[h-.543,.77,.89],[h-.518,.76,.77],[h-.503,.854,.93],
        [h-.464,.854,.97],[h-.45,.746,.8],[h-.423,.734,.71],[h-.401,.876,.91],
        [h-.374,.889,.94],[h-.348,.804,.77],[h-.298,.796,.91],[h-.273,.984,.96],
        [h-.233,.986,.94],[h-.212,.733,.72],[h-.175,.73,.8],[h-.11,.737,.77],
        [h-.096,.90,.76],[h-.071,1.03,.87],[h,1.03,.74]]
      return turn(g,x,low,z,r,rows,16,'strut')
    }
    const squat=!inner&&low<2,roll=Math.min(r*(squat?.72:1.12),h*.145)
    const rows=[[0,.96,.65],[.012,1,.74],[.042,1.008,.85],[.112,1.011,.94],
      [.19*h,1.009],[.44*h,1],[.69*h,.984],[h-roll*1.12,.967],
      [h-roll,.965,.88],[h-roll+.007,.956,.74],[h-roll+.015,.959,.94],
      [h-roll*.65,.943],[h-roll*.376,squat?.924:.886],[h-roll*.18,squat?.898:.808,.91],
      [h-.012,squat?.852:.745,.83],[h+.008,squat?.837:.735,.72]]
    if(buried){
      // Only the weathered head projects from the masonry. Retain the
      // shaft behind it for sections, without tessellating its hidden roll.
      const post=turn(g,x,low,z,r,[rows[0],[h-.425,.97],[h-.165,.96],
        [h-.06,.924],[h-.017,.863],[h+.008,.836,.8]],16,'outer')
      const {position,uv,color}=post.geometry.attributes
      for(let j=0;j<position.count;j++)if(position.getY(j)>h-.44){
        uv.setY(j,.009+(h-position.getY(j))*.038)
        color.setXYZ(j,.73,.76,.87)
      }
      post.userData.buried=true
      return post
    }
    return turn(g,x,low,z,r,rows,inner?16:24,inner?'inner':'outer')
  }
  return {foot,pillar}
}
