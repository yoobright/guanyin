// 十一面观音 · 泥塑与衣饰。尺寸以莲座底面为零，单位米。
// 参照 Wikimedia Commons「辽代十一面观音.jpg」「Guanyin - panoramio.jpg」
// 的仰视图拟作。背面、宝冠分层、局部纹样及姿态为展示性推演。
export function statue(T) {
  const g = new T.Group();
  g.name = '十一面观音';
  const {PI: pi, sin, cos, abs, exp, sqrt} = Math, tau = 2*pi;
  const V=(x,y,z)=>new T.Vector3(x,y,z), P=a=>Array.isArray(a)?V(...a):a.clone();
  const lerp=(a,b,t)=>a+(b-a)*t;
  const e=t=>exp(-t*t);
  const palette=new Map();
  function painted(k){
    if(!palette.has(k)) palette.set(k,new T.Color(k));
    return palette.get(k).clone();
  }
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
  paint.name='旧彩塑';
  const skin=0x574338, warm=0x66504a, dark=0x291e1d, ink=0x191921, blue=0x385277, silk=0x596d88,
    jade=0x55867e, green=0x315250, gold=0xc19b58, light=0xddbf80, pale=0xe1c994,
    rouge=0xaa4c38, red=0x9e493b, lacquer=0x692e28, violet=0x534750;
  // Closed contour around the Y axis, or open patch. Make colour attributes
  // explicit, so they survive the same merge and lighting bake as the timber.
  function grid(n,m,fn,col,closed=true,reverse=false) {
    const geo=new T.BufferGeometry(),w=n+(closed?0:1),pos=[],colors=[],idx=[];
    const keys=new Map(),indices=[];
    function tri(a,b,c) {
      if(a!==b && a!==c && b!==c)idx.push(a,b,c);
    }
    for(let j=0;j<=m;j++) for(let i=0;i<w;i++) {
      const p=P(fn(i/n,j/m,j)), c=typeof col==='function'?col(i/n,j/m,p):col;
      // Welding the poles leaves no zero-area triangles in a flower or sphere.
      const key=[p.x,p.y,p.z].map(v=>Math.round(v*1e7)).join('/');
      if(keys.has(key)){indices.push(keys.get(key));continue}
      keys.set(key,pos.length/3);
      indices.push(pos.length/3);
      pos.push(p.x,p.y,p.z);
      let k=1+.025*sin(39*p.x+8*p.y)*sin(37*p.z-p.y)+.035*sin(p.z*7+p.y*5)*sin(p.x*14);
      const C=typeof c==='number'?painted(c):c;
      colors.push(C.r*k,C.g*k,C.b*k);
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=j*w+i,b=j*w+((i+1)%w);
      tri(indices[a],indices[b],indices[a+w]);
      tri(indices[b],indices[b+w],indices[a+w]);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(reverse)idx.reverse();geo.setIndex(idx); geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,paint);
    g.add(mesh);return mesh;
  }
  function ball(x,y,z,rx,ry,rz,c,n=12,m=8,rot=0) {
    return grid(n,m,(u,v)=>{
      const a=sin(u*tau)*rx*sin(v*pi),b=-cos(v*pi)*ry;
      return [x+a*cos(rot)-b*sin(rot),y+a*sin(rot)+b*cos(rot),z+cos(u*tau)*rz*sin(v*pi)];
    },c);
  }
  function interpolate(arr,t) {
    const i=Math.min(Math.floor(t*(arr.length-1)),arr.length-2),v=t*(arr.length-1)-i;
    return lerp(arr[i],arr[i+1],v);
  }
  function sweep(path,width,color,n=8,m=18,depth=width,up=[0,0,1]) {
    const curve=typeof path==='function'?null:new T.CatmullRomCurve3(path.map(P));
    const pts=Array.from({length:m+1},(_,i)=>curve?curve.getPoint(i/m):P(path(i/m)));
    const radius=(r,t)=>typeof r==='number'?r:typeof r==='function'?r(t):interpolate(r,t);
    const frames=[];
    let prev=P(up).normalize();
    for(let i=0;i<=m;i++){
      const tangent=pts[Math.min(m,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
      if(abs(prev.dot(tangent))>.999) prev=abs(tangent.x)>.9?V(0,1,0):V(1,0,0);
      const across=tangent.clone().cross(prev).normalize();
      prev=across.clone().cross(tangent).normalize();
      frames.push([across,prev]);
    }
    return grid(n,m,(u,t,i)=>pts[i].clone().addScaledVector(frames[i][0],radius(width,t)*sin(tau*u))
      .addScaledVector(frames[i][1],radius(depth,t)*cos(tau*u)),color);
  }
  function ring(x,y,z,r,d,h,c,n=36,s=6) {
    return grid(n,s,(u,t)=>[x+(r+h*sin(tau*t))*sin(tau*u),y-h*cos(tau*t),z+(d+h*sin(tau*t))*cos(tau*u)],c);
  }
  function profile(rows,n,c){
    return grid(n,rows.length-1,(u,t,i)=>{
      const [y,r,d=r,z=0,x=0]=rows[i];return [x+sin(tau*u)*r,y,z+cos(tau*u)*d];
    },c);
  }
  function sample(rows,y) {
    let i=1;
    while(i<rows.length-1 && rows[i][0]<y)i++;
    const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0]);
    return a.slice(1).map((v,j)=>lerp(v,b[j+1],t));
  }
  // Face with a continuous nose bridge, full cheeks, half-closed eyelids.
  const H=12.30;
  const head=[
    [0,.001,.001,.55],[.035,.29,.3,.46],[.10,.45,.52,.31],[.18,.59,.665,.19],
    [.34,.72,.795,.075],[.55,.83,.875,.01],[.82,.91,.91,-.01],[1.04,.918,.925,-.012],
    [1.32,.91,.96,-.01],[1.56,.865,.916,-.025],[1.85,.756,.8,-.06],[2.12,.36,.48,-.09],[2.20,.03,.035,-.12]
  ];
  function relief(x,y) {
    const X=abs(x);
    return .09*e((X-.19)/.31)*e((y-.395)/.20) + .09*e((X-.48)/.33)*e((y-.76)/.24)
      -.039*e((X-.382)/.21)*e((y-1.055)/.15)
      +.105*e((X-.32)/.36)*e((y-1.215+.08*X)/.135)
      +.206*e(x/.137)*e((y-.88)/.364) + .194*e(x/.157)*e((y-.67)/.117)
      +.143*e((X-.15)/.087)*e((y-.636)/.069) -.037*e(x/.045)*e((y-.54)/.06);
  }
  function fz(x,y){
    const [w,d,z]=sample(head,y);
    return z+d*sqrt(Math.max(0,1-(x/w)**2))+relief(x,y);
  }
  function face(u,v) {
    const a=(2*u-1)*pi, phi=.42*a+.58*a**3/pi**2, y=v*2.20,[w,d,z]=sample(head,y), x=w*sin(phi);
    return [x,H+y,z+d*cos(phi)+(cos(phi)>0?relief(x,y):0)];
  }
  grid(84,64,face,(u,v,p)=>{
    const x=abs(p.x),y=p.y-H;
    return painted(warm).lerp(painted(dark),.25+.30*e((x-.42)/.32)*e((y-1.08)/.11)
      +.38*e((y-.597)/.042)*e(x/.235)).lerp(painted(0x935749),.19*e((x-.51)/.27)*e((y-.73)/.18));
  });
  const fp=(x,y,d=.005)=>[x,H+y,fz(x,y)+d];
  for(const s of [-1,1]) {
    const eye=t=>1.025-.04*sin(t*pi)+.055*t;
    const x=t=>.144+.55*t;
    grid(22,5,(t,v)=>fp(s*x(t),eye(t)+sin(t*pi)*lerp(-.036,.126,v),.005+.06*sin(t*pi)*sin(.34+v*2.76)),skin,false,s<0);
    grid(22,3,(t,v)=>fp(s*x(t),eye(t)+sin(t*pi)*lerp(-.038,.007,v),.028+.02*sin(t*pi)),(t,v)=>t>.32&&t<.54?ink:0xb69972,false,s<0);
    sweep(t=>fp(s*x(t),eye(t)+.005,.028+.021*sin(t*pi)),[.002,.022,.023,.021,.017,.001],ink,6,20);
    sweep(t=>fp(s*x(t),eye(t)+.102*sin(t*pi),.044*sin(t*pi)),[.001,.015,.018,.009,.001],0x402b27,5,18);
    sweep(t=>fp(s*x(t),eye(t)-.055*sin(t*pi),.011),[.001,.013,.018,.014,.001],0x8c6c56,5,16);
    grid(26,3,(t,v)=>{
      const a=.109+.709*t,b=1.191+.142*sin((t-.03)*pi)+.013*t;
      return fp(s*a,b+(v-.5)*(.006+.065*(1-t)**.52+.04*sin(tau*t)*sin(pi*t)),.009+.015*sin(v*pi));
    },ink,false,s<0);
    sweep(t=>fp(s*(.078+.109*t),.609+.015*sin(pi*t),.003),[.002,.016,.021,.01,.002],dark,5,10);
    // Elongated ears with a folded helix
    ball(.88*s,H+.8,.01,.156,.454,.19,skin,16,11,-.13*s);
    ball(.956*s,H+.935,.149,.098,.23,.056,0x382626,12,9,-.15*s);
    sweep([[.847*s,H+1.06,.22],[.925*s,H+1.205,.195],[1.036*s,H+1.17,.131],[1.06*s,H+.977,.127],[.965*s,H+.71,.15],[.904*s,H+.468,.155],[.838*s,H+.477,.144]], [.024,.052,.064,.04,.028],warm,7,21);
    ring(s*.905,H+.54,.031,.075,.082,.019,gold,12,4);
  }
  for (const s of [-1,1]) grid(34,7,(t,v)=>{
    const x=(t-.5)*.60, a=abs(2*t-1);
    const ridge=.373+.033*a**2+.014*e(a/.14)-.012*e((a-.4)/.21);
    const h=s>0?.055+.042*e((a-.29)/.19):.092;
    return fp(x,ridge+s*v*(1-a*a)*h,(.065+.039*sin(v*pi)-.065*v*v)*(1-a**3)+.006);
  },(t,v)=>v<.115?0x542525:s>0?0xa34435:0xbf5948,false,s<0);
  sweep(t=>fp((t-.5)*.43,.234-.005*sin(t*pi),.009),[.001,.009,.014,.009,.001],0x493029,5,14);
  ball(0,H+1.253,fz(0,1.253),.036,.048,.022,gold,10,6);
  // Hairline, lateral locks, and the diadem
  grid(66,11,(u,v)=>{
    const a=tau*u,b=1.543+.116*sin(a*2)**2-.305*abs(sin(a))**4-.33*(1-cos(a)),
      y=lerp(b,2.27,v),w=1.013*sqrt(Math.max(.01,1-((y-1.31)/.97)**2));
    return [w*sin(a),H+y,w*1.089*cos(a)-.04];
  },(u,v)=>painted(ink).lerp(painted(blue),.12+.08*sin(tau*16*u)));
  for(const s of [-1,1]) {
    for(let k=0;k<3;k++) sweep([[.012*s,H+1.51+.056*k,.959-.018*k],[.33*s,H+1.6+.05*k,.91-.02*k],[.66*s,H+1.56+.044*k,.68],[.89*s,H+1.39+.056*k,.44],[.909*s,H+1.164,.345],[.786*s,H+1.086,.486]], [.017,.059,.071,.046,.002], k===1?0x2c3042:ink,7,18);
    sweep([[.845*s,13.99,-.12],[.924*s,13.28,-.32],[.732*s,12.768,-.575],[.934*s,12.04,-.554],[1.25*s,11.796,-.413],[1.356*s,10.55,-.72],[1.13*s,10.05,-.764]], [.11,.18,.151,.097,.004],ink,8,22);
  }
  profile([[13.954,.94,1,-.044],[14.076,.982,1.04,-.044],[14.371,.94,1,-.076],[14.545,.768,.839,-.094],[14.78,.68,.734,-.102],[15.376,.44,.5,-.116],[15.709,.267,.26,-.124],[15.898,.075,.082,-.115],[15.916,.001,.001,-.115]],46,0x262332);
  ring(0,14.054,-.036,.976,1.032,.061,blue,44);
  ring(0,14.114,-.036,.988,1.039,.018,light,48,5);
  ring(0,14.236,-.064,.971,1.03,.036,gold,48,5);
  for(let i=0;i<25;i++){
    const a=i*tau/25;
    ball(.997*sin(a),14.174,-.052+1.05*cos(a),.043,.043,.043,i%3===0?jade:gold,7,4);
  }
  // Ten small heads in diminishing tiers, with raised brows and topknots.
  function coronet(a,y,r,k,top) {
    const x=sin(a)*r,z=cos(a)*r-.062,ca=cos(a),sa=sin(a);
    function mold(pt){const [b,c,d]=pt;return [x+k*(b*ca+d*sa),y+c*k,z+k*(-b*sa+d*ca)]}
    function orb(b,c,d,w,h,l,color,n=8,m=5){
      grid(n,m,(u,v)=>mold([b+w*sin(u*tau)*sin(pi*v),c-h*cos(pi*v),d+l*cos(u*tau)*sin(pi*v)]),color);
    }
    orb(0,.06,0,.217,.276,.189,0x8b704a,10,7);
    orb(0,.26,-.025,.109,.128,.115,0x594439,8,6);
    orb(0,.379,-.014,.046,.046,.045,gold);
    orb(0,-.015,.056,.174,.197,.169,pale,12,8);
    orb(0,-.029,.211,.03,.054,.037,gold);
    orb(0,-.107,.211,.046,.015,.009,lacquer);
    for(let s of [-1,1]){
      orb(s*.169,-.012,.087,.035,.077,.042,gold,6,4);
      sweep(t=>mold([s*(.028+.103*t),.006+.017*t-.011*sin(pi*t),.224-.046*t**1.5]),[.001,.012*k,.003],ink,4,6);
      sweep(t=>mold([s*(.02+.12*t),.047+.026*sin(pi*t),.215-.057*t**1.28]),[.004,.009*k,.001],dark,4,6);
    }
    if(top)orb(0,.381,-.014,.059,.06,.05,red);
  }
  for(let i=0;i<6;i++)coronet((i-2.5)*.562,14.55,.899,1.05,false);
  for(let i=-1;i<=1;i++)coronet(i*.822,15.06,.616,.933,false);
  coronet(0,15.559,.273,1,true);
  for(let i=-3;i<=3;i++) {
    const a=i*.445+pi;
    sweep(t=>{
      const r=.938-.754*t+.064*sin(tau*t);
      return [sin(a+.144*sin(t*pi))*r,14.265+1.379*t,cos(a+.144*sin(t*pi))*(r+.07)-.113];
    },[.051,.091,.091,.032,.006],i%2===0?blue:ink,6,13);
  }
  // Neck and the layered blue shawl across the upper body.
  profile([[11.2,.84,.79],[11.90,.655,.636],[12.26,.566,.575],[12.72,.592,.607],[13.20,.75,.69]],32,skin);
  for(let j=0;j<3;j++) ring(0,12.025+j*.105,0,.622-.022*j,.611-.015*j,.012,warm,28,4);
  const torso=[[8.27,1.345,.912],[8.9,1.265,.921],[9.40,1.178,.915],[9.98,1.266,1.015],
    [10.65,1.49,1.135],[11.02,1.63,1.085],[11.355,1.72,.932],[11.56,1.595,.828],
    [11.755,1.203,.72],[11.99,.675,.638]];
  function cloth(a,y,offset=0){
    const [w,d]=sample(torso,y), r=.016*cos(8*a-.4*y)+.019*sin(13*a+.9*y);
    return [(w+r+offset)*sin(a),y,(d+r+offset)*cos(a)];
  }
  grid(46,28,(u,v)=>cloth(tau*u,8.27+3.72*v),(u,v,p)=>{
    const h=p.y+.08*sin(tau*u);
    return h<9.175?red:h<9.518?green:h<11.117?blue:silk;
  });
  function shawl(start,end,offset,width,c) {
    const point=(u,v)=>cloth((u-.5)*tau,lerp(start,end,.5+.199*sin(tau*(u-.5)))+width*(v-.5)+.316*(1-cos(tau*(u-.5))),offset+.034*sin(v*pi)+.021*sin(5*pi*v));
    grid(62,12,point,(u,v)=>v<.088||v>.914?gold:v<.18||v>.83?green:c,false);
    for(let v of [.085,.923])sweep(t=>point(t,v),.023,gold,5,46);
  }
  shawl(10.75,9.41,.055,1.035,blue);
  shawl(9.55,11.47,.144,1.154,silk);
  for(let k=-6;k<=6;k++){
    const center=k*.148;
    grid(18,2,(u,v)=>{
      const t=tau*u,r=(.082-.017*cos(6*t))*(1-v);
      const a=center+r*sin(t), y=10.51+.38208*sin(a)+.316*(1-cos(a))-.085-r*1.21*cos(t);
      return cloth(a,y,.210+.01*v);
    },(u,v)=>v===0?0xa2a48d:v===1?light:blue);
  }
  // Collar, pendant and two pearl strings lying on the robe.
  for(let j=0;j<3;j++){
    const pend=t=>{
      const a=(t-.5)*pi*1.124;
      return cloth(a,11.765-(.175+.16*j)*cos(a)+.026*j,.071+.018*j);
    };
    sweep(pend,j===1?.051:.026,j===1?green:gold,6,26);
    if(j===2)for(let i=0;i<23;i++)ball(...pend(i/22),.058,.058,.058,i%4?light:jade,7,4);
  }
  const pendant=(x,y,z,r,c)=>{
    ball(x,y,z,r,1.19*r,.50*r,gold,11,6);
    ball(x,y,z+.34*r,r*.68,.84*r,r*.28,c,11,6);
    ball(x,y-1.44*r,z,.22*r,.38*r,.26*r,light,7,4);
  };
  pendant(0,11.172,1.246,.153,jade);
  for(const dy of [9.145,9.318,9.537]){
    sweep(t=>cloth(t*tau,dy-.056*cos(t*tau),.022),dy<9.26?.034:.021,dy<9.26?gold:0x69816f,4,42);
  }
  pendant(0,9.237,.977,.184,rouge);
  const skirt=[[1.49,1.933,1.32],[1.77,1.861,1.263],[2.590,1.695,1.15],
    [3.74,1.648,1.083],[4.582,1.573,1.088],[5.944,1.599,1.137],[6.982,1.60,1.148],[7.926,1.492,1.02],
    [8.78,1.324,.97],[8.988,1.318,.965]];
  function drape(a,h,d=0) {
    const y=h+.076*cos(2*a-.4)*e((h-1.57)/.55);
    const [w,p]=sample(skirt,y);
    const fold=(.087*sin(14*a-.33*y)+.053*sin(22*a+.204*y)+.036*cos(9*a+.574*y))*(.49+.71*e((y-1.4)/2.15));
    return [(w+fold+d)*sin(a)+.081*sin(.792*y),(y),(p+.79*fold+d)*cos(a)];
  }
  grid(88,31,(u,v)=>drape(u*tau,1.49+7.50*v),(u,v,p)=>{
    const f=1.49+7.5*v;
    const pat=abs(sin(.5*tau*u));
    return painted(f>7.02?0xb09169:pat<.105?blue:pat>.854?0x84463a:red).multiplyScalar(.886+.104*sin(3.5*p.y+44*u));
  });
  for(const [h,w,c] of [[1.873,.394,green],[2.936,.239,silk],[5.54,.284,green],[7.021,.205,lacquer],[8.747,.26,rouge],[8.971,.123,green]]) {
    const band=(t,v)=>drape(t*tau,h+w*(v-.5)+.058*cos(t*tau*2),.028);
    grid(88,4,band,(u,v)=>v===0||v===1?gold:c);
    for(let v of [.018,.982])sweep(t=>band(t,v),h>8?.024:.015,light,4,88);
  }
  // Conforming lobed flowers on the embroidered skirt.
  for(let i=0;i<9;i++){
    const h=[2.354,3.40,3.982,4.538,5.066,5.978,6.539,7.547,8.166][i];
    for(let j=-7;j<=7;j++){
      const a=(j+.46*(i%2))*tau/15;
      if(abs(a)<.218) continue;
      const R=(.144+.016*sin(i*4.7+j*3.64));
      const at=(x,y,d)=>drape(a+x/1.48,h+y,d);
      grid(24,2,(u,v)=>{
        const t=u*tau, r=R*(1-.187*cos(6*t+i))*(1-v);
        return at(r*sin(t),-r*cos(t),.029+.028*v);
      },(u,v)=>v===0?light:v===1?gold:[jade,violet,green,blue][(i+15+j)%4]);
      for(const d of [-1,1]){
        grid(5,1,(u,v)=>at((u-.5)*.237+d*.139,d*(.168+.032*sin(u*tau)+.029*v*sin(u*pi)),.049),
          u=>u>.28?gold:jade,false,d<0);
      }
    }
  }
  // Front stole with hanging gold tassel.
  const panel=(u,v)=>{
    const h=2.039+v*6.984+.084*(2*u-1)**2, a=(u-.5)*(.291+.159*e((h-8.52)/1.3))+.034*sin(h*1.25);
    const p=drape(a,h,.151+.027*cos(5*pi*u));return p;
  };
  grid(14,46,panel,(u,v)=>u<.083||u>.92?gold:u<.18||u>.82?silk:v<.09?red:0x334267,false);
  for(let i=0;i<6;i++) {
    const [x,y,z]=panel(.5,[.327,.413,.51,.697,.782,.88][i]);
    pendant(x,y,z+.024,i===0?.214:.133,i%2?rouge:jade);
  }
  for(const side of [-1,1]) {
    const cord=t=>{
      const a=side*(1.26*t+.047),h=6.641+2.26*t*t;
      return drape(a,h,.135);
    };
    sweep(cord,.036,gold,5,26);
    for(let i=0;i<=16;i++)ball(...cord(i/16),.067,.067,.067,i%4===0?green:light,6,4);
  }
  // Upper arms and forearms. The right palm faces out, the other opens down.
  for(let s of [-1,1]) {
    const lift=s<0;
    const arms=lift?
      [[-1.364,11.36,-.05],[-1.694,11.055,-.033],[-1.894,10.355,.091],[-2.027,9.47,.261],[-2.074,9.028,.478],
       [-1.953,9.163,.979],[-1.767,9.503,1.462],[-1.542,9.822,1.752],[-1.33,10.20,1.963]]:
      [[1.364,11.36,-.05],[1.694,11.055,-.033],[1.894,10.355,.091],[2.023,9.435,.281],[2.016,9.046,.45],
       [2.039,8.737,.765],[2.075,8.278,1.127],[2.12,7.786,1.373],[2.11,7.403,1.526]];
    sweep(arms,[.424,.399,.392,.361,.347,.361,.322,.261,.221],skin,17,26);
    // Pleated sleeves with a flared rim.
    const sleeve=(u,v,l=0)=>{
      const a=u*tau,r=.564+.089*(1-v)**3+.062*cos(3*a+v*2)+.024*cos(8*a+v*6);
      return [s*(1.969-.394*v)+(r+l)*sin(a),10.176+1.256*v+.101*sin(a*s-.38)+.065*cos(3*a+v),.094+.674*(1-.17*v)*cos(a)+l*cos(a)];
    };
    grid(31,12,(u,v)=>sleeve(u,v),(u,v)=>v<.08?gold:v<.16?green:v<.26?blue:silk);
    for(let i=0;i<3;i++)sweep(t=>sleeve(t,.042+i*.276,.013),.033,i?blue:light,5,31);
    grid(31,4,(u,v)=>{
      const [x,y,z]=sleeve(u,1);
      return [1.56*s+(x-1.56*s)*cos(v*pi/2),11.74+(y-11.74)*(1-sin(v*pi/2)),z*cos(v*pi/2)];
    },silk);
    grid(31,2,(u,v)=>{
      const [x,y,z]=sleeve(u,0);
      return [1.971*s+(x-1.971*s)*v,10.24+(y-10.24)*v,z*v];
    },blue);
    ball(s*1.493,11.287,-.036,.593,.458,.599,silk,16,9);
    let x=lift?-1.33:2.11,y=lift?10.157:7.403,z=lift?1.962:1.526;
    const hand=([a,b,c])=>lift?[x+a-.064*b,y+b+.011*a,z+c+.204*b-.077*a]:[x-a*.955-.22*b+c*.291,y-b-.198*a,z+c*.95+.162*b+.298*a];
    const finger=(p,w,c=warm,m=12,n=8,d=w)=>sweep(p.map(hand),w,c,n,m,d);
    finger([[0,-.148,-.026],[0,0,0],[.004,.274,0],[.03,.529,.019],[.025,.706,.031],[.02,.805,.047]],
      [.18,.206,.322,.375,.349,.14],warm,12,16,[.203,.175,.183,.176,.137,.062]);
    for(let j=0;j<3;j++) {
      const h=-.055+j*.075;
      sweep(t=>hand([.227*sin(tau*t),h,.217*cos(tau*t)]),j===1?.043:.022,j===1?green:gold,5,20);
    }
    // Thumb and the soft pad at its base.
    finger([[.09,.133,.019],[.214,.339,.081],[.293,.456,.119],[.383,.569,.151],[.385,.793,.202],[.315,.911,.249],[.287,.939,.266]],
      [.095,.151,.128,.101,.093,.078,.009],warm,16,9);
    for(let j=0;j<4;j++){
      const a=(j-1.5)*.18,w=[.076,.083,.089,.087][j],l=[.583,.708,.816,.733][j],b=j===0?.583:.669,
        z1=[.103,.294,.061,.096][j],offset=(j-1.5)*.068;
      finger([[a*.91,b-.106,.022],[a,b+.056,.041],[a+offset*.45,b+l*.36,.056],[a+offset*.756,b+l*.695,.01+z1*.57],
        [a+offset,b+l*.883,z1],[a+offset*.85,b+l,z1+.064],[a+offset*.837,b+l+.039,z1+.071]],
        [w*.91,w*1.126,w,w*.966,w*.84,w*.70,w*.09],warm,14,8);
    }
    finger([[-.222,.479,.131],[-.105,.446,.19],[.094,.473,.19],[.287,.572,.136]], [.003,.012,.01,.002],skin,9,5);
    finger([[-.23,.62,.129],[-.02,.609,.18],[.108,.63,.169]], [.002,.01,.003],skin,8,5);
  }
  // Silk bands loop around the elbows. Each ribbon has a rolled edge.
  for(const s of [-1,1]) {
    const path=new T.CatmullRomCurve3([
      [s*1.006,11.677,-.16],[s*1.562,11.285,.442],[s*1.659,10.19,.597],[s*1.63,9.404,.702],
      [s*1.969,9.370,.88],[s*2.364,9.177,.664],[s*2.475,8.167,.467],[s*2.406,6.838,.446],[s*2.25,5.300,.282],[s*2.50,3.595,.245],
      [s*2.645,2.506,.436],[s*2.471,1.891,.539],[s*2.151,1.425,.402]
    ].map(P));
    const drapery=(t,v)=>{
      const p=path.getPoint(t),a=2.018+.94*sin(11*t+.961)+.335*sin(19*t),b=(v-.5)*(.419+.089*sin(16*t));
      p.x+=cos(a)*b*s; p.z+=sin(a)*b+.029*cos(7.2*v);p.y+=.052*sin(v*pi)+.112*v*e((t-1)/.12);
      return p;
    };
    grid(8,42,(u,v)=>drapery(v,u),(u,v)=>u<.1||u>.9?gold:u<.22||u>.78?green:violet,false,s<0);
    sweep(t=>drapery(t,.095),.021,blue,5,36);
    sweep(t=>drapery(t,.949),.029,blue,5,36);
    pendant(s*1.656,9.37,.849,.153,jade);
    for(let j=0;j<2;j++){
      const a=j*.016;
      sweep(t=>[s*(1.943+a)+(.376-.008*j)*sin(tau*t),9.921-.09*j+.081*s*sin(tau*t),.176+(.366-.006*j)*cos(tau*t)],.042,j===0?gold:green,5,23);
    }
  }
  // Broad U-shaped loops, one high at the hips and one below the knees.
  for(let i=0;i<2;i++){
    const scarf=(u,v)=>{
      const a=(u-.5)*pi*.846,t=abs(2*u-1);
      const h=(i?3.532:6.375)+(i?5.810:2.956)*t**(i?2.649:2.368);
      const yy=h+(.735-.312*t)*(v-.5);
      let [x,y,z]=drape(a,yy,.323+.035*cos(4*pi*v)+.247*e((t-.782)/.378)+.13*i*e((t-.7)/.3));
      const tuck=e((t-1)/.157), anchor=e((t-1)/.047);
      return [lerp(x*(1-.17*tuck),Math.sign(x)*1.656,anchor),lerp(y,9.376,anchor*.96),lerp(z+.046*cos(2*pi*v)+.267*tuck,.826,anchor)];
    };
    grid(51,11,scarf,(u,v)=>v<.064||v>.936?light:v<.155||v>.842?blue:v>.327&&v<.418?silk:violet,false);
    for(let v of [.01,.30,.692,.99])sweep(t=>scarf(t,v),v>.19&&v<.85?.011:.024,v>.19&&v<.85?gold:0x827259,4,51);
    for(let k=-6;k<=6;k++){
      const c=.5+k*.054;
      grid(14,2,(u,v)=>{
        const t=tau*u,r=(.020-.004*cos(7*t))*(1-v);
        const a=c+r*sin(t), b=.528-r*5.7*cos(t);
        const [x,y,z]=scarf(a,b);
        return [x,y,z+.022+.007*v];
      },(u,v)=>v===0?gold:v===1?light:blue);
    }
  }
  // Lower hem, sandals and toes.
  grid(88,2,(u,v)=>{
    const p=drape(u*tau,1.49);return [p[0]*v,p[1]-.14*(1-v),p[2]*v];
  },lacquer);
  for(let s of [-1,1]){
    const x=.77*s;
    ball(x,1.494,.158,.586,.613,.709,skin,14,8);
    ball(x,1.399,.792,.59,.205,.918,skin,15,9);
    ball(x,1.221,.681,.663,.092,1.114,green,15,6);
    ring(x,1.217,.682,.657,1.111,.036,gold,20,5);
    for(let i=0;i<5;i++) {
      const w=.147-.011*i,xx=x+.232*s*(i-2),z=1.566-.023*i**1.65;
      ball(xx,1.372,z,w,.136-.013*i,.217,warm,9,6);
      ball(xx,1.439-.013*i,z+.127,w*.547,w*.229,.073,0x937065,7,4);
    }
  }
  // Two rings of lotus leaves and a stepped lacquered drum.
  profile([[0,.001,.001],[0,2.927,2.244],[.076,3.014,2.321],[.151,3.014,2.321],[.198,2.926,2.234],
    [.283,2.794,2.149],[.512,2.744,2.097],[.847,2.714,2.05],[1.097,2.816,2.151],
    [1.16,2.796,2.137],[1.2,.001,.001]],48,(u,v)=>v<.25?lacquer:v<.45?red:v<.9?green:0x83604a);
  ring(0,.148,0,2.994,2.308,.036,gold,48,5);
  ring(0,.252,0,2.848,2.2,.043,light,48,5);
  ring(0,1.10,0,2.815,2.14,.056,gold,48,5);
  for(let i=0;i<2;i++)for(let j=0;j<24;j++) {
    const a=tau*(j+i*.5)/24;
    grid(10,6,(u,v)=>{
      const t=(i===0?v:1-v),p=sin(t*pi)**.69;
      const ang=a+sin(u*tau)*(.044+.108*p);
      const d=.015+.245*p+(.078+.064*p)*cos(u*tau)-.116*t;
      return [(2.866+d)*sin(ang),.563+(i===0?1:-1)*(.527*t-.113*p), (2.18+d)*cos(ang)];
    },(u,v)=>painted(i===0?(j%2===0?0x995048:0xac634f):(j%2===0?green:0x53695d)).lerp(painted(gold),u===0||v===1?.72:.08));
  }
  return g;
}
