import * as T from 'three'

// Raised beast mask fitted over the tip of the corner beam. Sections and the
// principal curls follow the side views. The unseen half and underside are
// inferred. Construction coordinates below are in millimetres, nose to +Z.
export function mask(){
  const vertices=[],indices=[],colors=[], pi=Math.PI
  const {sin,cos,max,min,abs}=Math, mix=(a,b,t)=>a+(b-a)*t
  const signedPow=(n,k)=>Math.sign(n)*Math.pow(Math.abs(n),k)
  function add(x,y,z,tone){
    const f=.977+.023*sin(.16*z+.09*x)*cos(.081*y)
    vertices.push(x*.001,y*.001,z*.001)
    colors.push(tone*f,tone*f,tone*f)
    return vertices.length/3-1
  }
  function connect(a,b,reverse=false){
    const n=Math.max(a.length,b.length)
    if(reverse)[a,b]=[b,a]
    for(let i=0;i<n;i++){
      const x=a[i%a.length],y=a[(i+1)%a.length],p=b[i%b.length],q=b[(i+1)%b.length]
      if(x!==y) indices.push(x,y,p)
      if(p!==q) indices.push(y,q,p)
    }
  }
  // Rounded rectangular cuff, swelling over the zygoma, then pinching into
  // the upturned bridge. The profile explicitly controls the curved soffit.
  // z / bottom / top / half-width / section exponent / pigment factor
  const shell=[
    [0,0,215,139,5,.76],[7,0,219,144,5,.9],[19,3,220,143,4.9,.91],
    [24,5,217,138,4.85,.7],[42,8,222,139,4.7,.84],[68,12,223,140,4.4,.85],
    [97,18,228,142,4.1,.85],[124,26,231,141,3.9,.86],[153,35,240,142,3.9,.87],
    [183,44,243,144,3.7,.87],[209,53,253,145,3.4,.88],[239,64,272,144,3.35,.89],
    [267,76,282,145,3.25,.89],[298,90,292,144,3.15,.89],[329,107,303,142,3,.9],
    [355,125,314,139,2.83,.88],[379,142,318,137,2.63,.88],[401,158,321,134,2.59,.87],
    [421,174,325,128,2.44,.87],[446,194,327,121,2.33,.87],[469,215,331,112,2.2,.85],
    [492,235,338,106,2.18,.85],[511,254,343,100,2.1,.85],[531,272,350,93,2,.86],
    [548,285,363,87,2,.88],[561,303,376,81,2,.89],[573,320,389,73,2,.89],
    [585,343,397,60,2,.90],[591,355,400,48,2,.91],[596,373,399,27,2,.93],
    [598,381,393,15,2,.93],[599,388,388,0,2,.94]
  ]
  function section(z){
    const i=Math.max(1,shell.findIndex(row=>row[0]>=min(599,max(0,z))))
    const l=shell[i-1],r=shell[i],t=min(1,max(0,(z-l[0])/(r[0]-l[0])))
    return [1,2,3,4].map(j=>mix(l[j],r[j],t))
  }
  function side(y,z){
    const [lo,hi,w,p]=section(z)
    return w*Math.pow(max(.06,1-Math.pow(abs((2*y-hi-lo)/(hi-lo||1)),p)),1/p)
  }
  let previous
  function loop(z,lo,hi,w,p,tone){
    const row=[]
    for(let i=0;i<(w?28:1);i++){
      const u=i*2*pi/28
      row.push(add(w*signedPow(sin(u),2/p),mix(lo,hi,(1-signedPow(cos(u),2/p))/2),z,
        tone*(.96-.04*cos(u))))
    }
    if(previous)connect(previous,row)
    previous=row
  }
  // Reverse the loft into a shallow rebated opening for the timber.
  loop(116,105,105,0,2,.54)
  loop(116,51,196,102,5,.55)
  loop(11,26,191,115,5,.64)
  loop(0,19,191,119,5,.68)
  for(let row of shell)loop(...row)
  function egg(x,y,z,w,h,d,tone,tilt=0,n=12,m=7){
    let before
    for(let j=0;j<=m;j++){
      const r=j===0||j===m?0:sin(pi*j/m),row=[]
      for(let i=0;i<(r?n:1);i++){
        const u=2*pi*i/n
        const a=-h*cos(pi*j/m),b=d*r*cos(u)
        row.push(add(x+w*r*sin(u),y+a*cos(tilt)+b*sin(tilt),z+b*cos(tilt)-a*sin(tilt),tone))
      }
      if(before)connect(before,row)
      before=row
    }
  }
  // A relief strip is fitted to the shell's own section, so the incised
  // returns go into the cheek, and the brow projects above the thinner lip.
  function relief(s,rows,tone=.9,steps=18,bulge=.76){
    const path=new T.CatmullRomCurve3(rows.map(([z,y])=>new T.Vector3(z,y,0)))
    let before
    for(let j=0;j<=steps;j++){
      const t=j/steps,i=min(rows.length-2,Math.floor(t*(rows.length-1))),f=t*(rows.length-1)-i
      const w=mix(rows[i][2],rows[i+1][2],f),p=path.getPoint(t),a=path.getTangent(t)
      const ring=[]
      for(let k=0;k<(w?8:1);k++){
        const u=k*2*pi/8,b=w*sin(u)
        const z=p.x-b*a.y,y=p.y+b*a.x,d=w*cos(u)*bulge
        ring.push(add(s*(side(y,z)+d-1),y,z,tone*(.85+.15*cos(u))))
      }
      if(before)connect(before,ring,s<0)
      before=ring
    }
  }
  // A few return mouldings cross from a side face onto a crest, so they
  // use a transported section rather than a fixed side projection.
  function bead(keys,tone,m=14,n=7){
    const path=new T.CatmullRomCurve3(keys.map(([x,y,z])=>new T.Vector3(x,y,z)))
    let axis=new T.Vector3(1,0,0), before
    for(let j=0;j<=m;j++){
      const t=j/m, q=t*(keys.length-1), k=min(keys.length-2,Math.floor(q))
      const w=mix(keys[k][3],keys[k+1][3],q-k),p=path.getPoint(t),d=path.getTangent(t)
      if(abs(axis.dot(d))>.995) axis=new T.Vector3(0,0,1)
      const out=axis.clone().cross(d).normalize()
      axis=d.clone().cross(out).normalize()
      const ring=[]
      for(let i=0;i<(w?n:1);i++){
        const a=i*2*pi/n
        const point=p.clone().addScaledVector(axis,w*sin(a)).addScaledVector(out,w*cos(a))
        ring.push(add(point.x,point.y,point.z,tone))
      }
      if(before)connect(before,ring)
      before=ring
    }
  }
  // A free ridge passes over the central forehead, both nostrils and the
  // bottom of the jaw. Width and depth can vary independently.
  function crest(points,tone,n=10){
    let before
    for(const [z,y,w,h] of points){
      const row=[]
      for(let k=0;k<(w?n:1);k++){
        const a=2*pi*k/n
        row.push(add(w*sin(a),y-h*cos(a),z,tone*(.93-.07*cos(a))))
      }
      if(before)connect(before,row)
      before=row
    }
  }
  crest([[128,234,0,0],[163,240,24,11],[206,250,31,14],[241,271,36,17],
    [267,284,39,19],[315,300,31,15],[358,315,27,12],[412,322,21,11],
    [471,332,28,13],[516,344,39,18],[561,372,38,21],[587,392,24,21],[596,397,0,0]],.90)
  crest([[28,8,0,0],[66,14,31,8],[129,30,55,10],[181,47,62,10],[252,72,60,11],
    [328,110,57,10],[391,158,51,11],[454,211,42,12],[499,255,30,11],[540,291,0,0]],.77)
  // The two forward lip rolls meet across the snout. The dark return
  // remains visible looking up at the mask from under the eaves.
  crest([[407,246,0,0],[452,265,87,29],[492,276,93,27],[535,293,93,23],
    [567,310,80,22],[588,317,66,16],[595,321,36,9],[596,320,0,0]],.82,14)
  crest([[458,283,0,0],[506,294,95,18],[557,322,86,17],[582,334,75,13],
    [590,337,63,11],[592,338,26,7],[592.5,338,0,0]],.42,12)
  crest([[412,284,0,0],[454,296,80,21],[490,309,96,21],[522,321,98,22],
    [548,337,95,23],[568,348,86,22],[583,356,73,17],[594,362,54,14],[599,361,0,0]],.94,14)
  for(let s of [-1,1]){
    // Triangular border and double turn under the temple.
    relief(s,[[20,190,0],[21,149,10],[23,90,10],[26,44,11],[36,32,8],[69,38,7],[119,52,5],[151,66,0]],.9,18)
    relief(s,[[19,151,0],[50,126,9],[81,106,9],[121,82,8],[163,67,0]],.95)
    relief(s,[[53,105,0],[69,87,10],[79,67,8],[67,59,6],[53,64,5],[51,83,0]],.88,12)
    relief(s,[[15,196,0],[54,179,15],[96,180,15],[153,211,18],[192,221,17],[222,247,0]],.83)
    relief(s,[[30,215,0],[55,207,10],[88,210,8],[114,222,0]],.93,9)
    // The side scroll turns more than a full revolution, tapering into
    // the shallow curl which continues toward the bottom of the snout.
    relief(s,[[42,164,0],[105,152,15],[147,168,14],[190,197,11],[227,206,12],
      [263,196,12],[285,171,12],[270,147,11],[243,138,10],[223,152,9],[232,170,8],[250,171,0]],.92,31)
    relief(s,[[108,124,0],[139,110,16],[174,94,16],[209,92,14],
      [260,106,15],[314,136,13],[369,176,12],[428,205,11],[488,264,0]],.9,23)
    relief(s,[[143,125,0],[162,150,10],[190,165,8],[200,157,9],[186,144,6],[172,139,0]],.86,12)
    relief(s,[[257,121,0],[332,170,16],[382,193,20],[437,226,16],
      [456,243,13],[487,255,15],[521,282,10],[566,312,0]],.83,18)
    // Eye, recessed canthus and double eyebrow. Small divergent folds at
    // the corner catch the light when seen beneath the cornice.
    egg(s*84,301,366,46,41,59,.57,.23,14,9)
    egg(s*99,307,369,36,31,45,.96,.23,14,8)
    egg(s*130,307,379,10,15,19,.51,.24,10,6)
    egg(s*138,310,380,5,9,11,.77,.2,8,5)
    bead([[115*s,212,175,0],[107*s,254,222,13],[95*s,285,263,18],
      [104*s,287,295,18],[116*s,315,325,16],[106*s,337,363,17],
      [97*s,345,391,15],[85*s,333,414,11],[90*s,315,422,8],[118*s,295,402,0]],.96,26)
    bead([[106*s,282,318,0],[124*s,274,348,8],[121*s,273,375,10],
      [114*s,286,398,9],[109*s,301,408,0]],.91,13)
    relief(s,[[225,241,0],[251,250,13],[287,246,16],[320,260,18],[344,267,17],
      [380,257,20],[409,276,18],[446,293,17],[488,311,11],[534,332,0]],.93,25,.95)
    relief(s,[[211,219,0],[256,217,12],[294,223,15],[321,213,18],[349,203,19],
      [384,221,19],[410,237,18],[452,252,18],[491,284,18],[551,313,0]],.98,26,1)
    // Flared nose and rostral scroll.
    egg(s*39,375,555,47,35,49,.89,.72)
    egg(s*45,402,575,27,29,25,.85,.75)
    egg(s*68,398,577,11,14,19,.45,.47,10,6)
    bead([[77*s,385,546,0],[76*s,400,557,6],[67*s,417,575,9],
      [57*s,419,589,9],[54*s,406,596,7],[67*s,391,589,0]],.93,14)
    relief(s,[[399,320,0],[429,322,14],[476,324,14],[511,340,15],[532,359,14],[562,371,0]],.96,15)
    bead([[114*s,232,434,0],[101*s,262,469,7],[97*s,288,494,10],
      [89*s,307,526,10],[83*s,322,553,8],[76*s,335,580,6],[63*s,338,590,0]],.47,17)
    bead([[122*s,228,429,0],[108*s,235,455,10],[94*s,258,486,14],
      [91*s,279,518,11],[84*s,302,555,9],[63*s,310,582,0]],.88,15)
    bead([[26*s,11,45,0],[66*s,12,80,6],[89*s,27,124,7],[98*s,45,177,8],
      [90*s,64,221,8],[75*s,85,275,8],[49*s,106,323,7],[26*s,134,363,0]],.82,18)
    // Fine undercut parallel to the bottom edge.
    relief(s,[[12,16,0],[96,34,7],[156,54,7],[249,87,7],[302,111,7],
      [367,147,7],[444,211,6],[498,266,0]],.77,19)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.scale(1.05,1,1)
  geo.computeVertexNormals()
  geo.center()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.9}))
  mesh.name='角梁套兽'
  return mesh
}
