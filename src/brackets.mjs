// 平立关系参考《中国古代建筑史》第三卷第六章图6-36至6-50及斗拱一览表。
// 各跳实际出跳量、昂尾坡角、暗处承托与残彩均作展示性推拟，单位为米。
// 斗底落在柱头。局部 +Z 向檐外，转角另向 +X。通长枋与檩由阁身布置。
const levels = {
  upper: {rise:.360, reach:1.87 / 4, start:.30, jumps:4},
  lower: {rise:.330, reach:1.72 / 4, start:.30, jumps:4},
  deck:  {rise:.265, reach:1.22 / 3, start:.28, jumps:3},
  inner: {rise:.350, reach:.96 / 2, start:.29, jumps:2}
};

export function bracket(T, kind, position, palette) {
  const group = new T.Group();
  const corner = position === 'corner', middle = position === 'middle';
  const upper = kind === 'upper', lower = kind === 'lower', deck = kind === 'deck';
  group.name = kind + '_' + position;
  if (lower && middle) return group;
  const {rise, reach, start, jumps} = levels[kind];
  const {wood, dark, faded, end, teal, bluegrey=teal} = palette;
  const h = rise * .692, b = deck ? .156 : .18, wind = h * .59;
  const count = middle ? 2 : jumps;
  const skip = middle && upper ? 1 : 0;
  const course = i => start + rise * (i + skip);
  const small = deck ? .27 : .32;
  const crossTone = upper || deck ? faded : wood;
  const mainTone = upper || deck ? wood : faded;

  // The individual solids below have their local grain along X; dou use Y for the cut stack.
  function add(frame, name, geom, material, x, y, z, angle=0) {
    const part = new T.Mesh(geom, material);
    part.name = name;
    part.position.set(x, y, z);
    part.rotation.y = angle;
    frame.add(part);
    return part;
  }
  function box(frame, name, x,y,z, w,t,d, material, angle=0) {
    return add(frame, name, new T.BoxGeometry(w,t,d),material,x,y,z,angle);
  }
  function buffer(p, uv, indices) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  // Draw an XY profile with crisp end grain, then close each side along Z.
  function shape(points, depth) {
    const pts=points.map(a=>new T.Vector2(...a));
    if (T.ShapeUtils.isClockWise(pts)) pts.reverse();
    const tri=T.ShapeUtils.triangulateShape(pts,[]), n=pts.length;
    const p=[],uv=[],idx=[],d=depth/2;
    for (const z of [d,-d]) for (const a of pts) {
      p.push(a.x,a.y,z); uv.push(a.x,a.y);
    }
    for (const [a,b,c] of tri) idx.push(a,b,c,n+a,n+c,n+b);
    for (let i=0;i<n;i++) {
      const a=pts[i], c=pts[(i+1)%n], j=p.length/3;
      p.push(a.x,a.y,d, a.x,a.y,-d, c.x,c.y,-d, c.x,c.y,d);
      const dist=a.distanceTo(c);
      uv.push(0,0,0,depth,dist,depth,dist,0);
      idx.push(j,j+1,j+2,j,j+2,j+3);
    }
    return buffer(p,uv,idx);
  }
  // 栌斗、散斗、交互斗，斗底收涩，斗腰有一道耳下槽。
  function bowl(frame,x,y,z,w,t,d=w,style='edge') {
    const big=style==='root', central=style==='core';
    const rows=big ? [[.64,0],[.94,.53],[.94,.61],[1,.62],[1,1]] :
      [[.66,0],[.98,.61],[1,1]];
    const p=[],uv=[],idx=[];
    const pt=(i,s)=>[[-1,-1],[-1,1],[1,1],[1,-1]][i].map(q=>q*s*.5);
    function ring(i,j) {
      const [s,f]=rows[j], [a,c]=pt(i,s);
      return [a*w,t*f,c*d];
    }
    function face(a,b,c,d) {
      const i=p.length/3;
      p.push(...a,...b,...c,...d);
      uv.push(0,0,w,0,w,t,0,t);
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    for (let i=0;i<4;i++) for(let j=1;j<rows.length;j++) {
      const k=(i+1)%4;
      face(ring(i,j-1),ring(k,j-1),ring(k,j),ring(i,j));
    }
    face(...[3,2,1,0].map(i=>ring(i,0)));
    face(...[0,1,2,3].map(i=>ring(i,rows.length-1)));
    const mat = big ? (middle?wood:bluegrey) : central ? bluegrey : teal;
    add(frame, big?'栌斗':central?'交互斗':'散斗',buffer(p,uv,idx),mat,x,y,z);
    if (big) {
      const a=(w-b)*.25, c=(d-b)*.25;
      for (const sx of [-1,1]) for (const sz of [-1,1])
        box(frame,'斗耳',x+sx*(w*.5-a),y+t+.030,z+sz*(d*.5-c),2*a,.063,2*c,mat);
    } else if (central) {
      const a=(w-b)*.25;
      for (const s of [-1,1])
        box(frame,'斗耳',x+s*(w*.5-a),y+t+.018,z,a*2,.040,d,mat);
    }
  }
  function roll(l,r,y,v=.68) {
    // Four cuts in the roll converge to the flat soffit, as on the exposed ends.
    const run=Math.min(.94*y,(r-l)*.31), a=y*v;
    const right=[
      [r, y], [r, a*.69], [r-.074*run, a*.39],
      [r-.271*run, a*.16], [r-.582*run, a*.035], [r-run,0]
    ];
    return [...right,...right.slice().reverse().map(([x,y])=>[l+r-x,y])];
  }
  function arm(frame,name,z,y,length,depth,material,{x=0,t=h,tilt=0,endBlocks=true,top=y+rise}={}) {
    const half = length/2;
    add(frame,name,shape(roll(-half,half,t),depth),material,x,y,z,tilt);
    // 淡色的随栱线与卷头遗彩，借用上层明间照片可见的轮廓。
    if (!corner && !tilt && z>0 && !middle) {
      const border=[[-half+.021,t*.81],[-half+.039,t*.49],[-half+.078,t*.32],
                    [-half+.140,t*.242],[-half+.225,t*.2],[-half+.25,t*.15],
                    [-half+.128,t*.174],[-half+.051,t*.277],[-half+.017,t*.471]];
      const stroke=[[-half+.073,t*.70],[-half+.103,t*.656],[-.164,t*.621],
                    [-.184,t*.565],[-half+.106,t*.573],[-half+.082,t*.606]];
      for (const side of [-1,1]) {
        const paint=(vertices,col)=>
          add(frame,'彩线',shape(vertices.map(([a,b])=>[a*side,b]),.005),col,x,y,z+depth/2+.001);
        paint(border,wood);
        if (name!=='慢栱') paint(stroke,teal);
      }
    }
    if (endBlocks) {
      const offset=(length-small)*.50;
      for (const side of [-1,1]) {
        const u=side*offset;
        bowl(frame,x+u*Math.cos(tilt),y+t,z-u*Math.sin(tilt),small,top-y-t,small*.93);
      }
    }
  }
  function crossSet(frame,z,y,first,second=false,span=1) {
    const w=(deck?1.015:1.175)*span;
    arm(frame,first,z,y,w,b,crossTone);
    if(second) {
      arm(frame,'慢栱',z,y+rise,(deck?1.40:1.66)*span,b*.968,mainTone);
      bowl(frame,0,y+h,z,small,rise-h,small,'core');
    }
  }

  if(skip) {
    box(group,'蜀柱',0,skip*rise/2,0,.28,skip*rise,.25,wood);
    box(group,'蜀柱脚',0,.038,0,.45,.076,.31,dark);
    box(group,'柱首',0,skip*rise-.057,0,.37,.115,.31,faded);
  }
  const rootW = (middle ? .418 : corner ? .542 : .494) * (deck?.94:1);
  bowl(group,0,skip*rise,0,rootW,start,rootW,'root');

  // Normal to the wall, or the corresponding 45-degree route to the hip purlin.
  function cantilever(frame, diagonal=false) {
    const stride=reach*(diagonal ? Math.SQRT2 : 1);
    const thickness=b*(diagonal?1.12:1);
    const angled=upper && !middle;
    const axial=-Math.PI/2;
    const depth = count*stride;
    if (!diagonal) {
      if (corner) {
        // Each orthogonal arm crosses the foot of the diagonal at the central dou.
        arm(frame,'泥道栱',0,course(0),1.31,b*.95,wood,{x:frame===group?-.255:.255});
      } else {
        crossSet(frame,0,course(0),'泥道栱',!deck,middle?.904:1);
      }
    }
    const go = (name,profile,material,width=thickness) =>
      add(frame,name,shape(profile,width),material,0,0,0,axial);
    // 华栱上第一、三跳偷心，上檐后二跳改用下昂。
    for(let i=1;i<=count;i++) {
      const y=course(i-1), z=i*stride, isAng=angled && i>2;
      const t=isAng?h*.95:h;
      const tip=z+(isAng?.229:wind);
      let lowerFace=y;
      if (isAng) {
        const back=1.18;
        const tilt=.216*(diagonal?Math.SQRT1_2:1);
        lowerFace=y-stride*tilt;
        const line=x=>lowerFace+(z-x)*tilt;
        const tailY=line(-back);
        const crown=Math.min(2.10,tailY+t);
        const edge=z+.086;
        const p=[
          [-back,tailY+.018],[-back+.14,line(-back+.14)], [edge,line(edge)],
          [edge,line(edge)+t],[-back+.20,crown],[-back,crown-.022]
        ];
        go(i===3?'第一下昂':'第二下昂',p,mainTone);
        const piece=[
          [edge,line(edge)],[tip-.062,line(tip-.062)-.014],[tip,line(tip)-.008],
          [tip-.003,line(tip)+.064],[z+.118,line(z+.118)+t],
          [edge,line(edge)+t]
        ];
        go('昂嘴',piece,end);
      } else {
        const tail=diagonal?-.25:middle?-.40:-(i===1?.58:i===2?.98:1.05);
        go(diagonal?'角华栱':'华栱',roll(tail,tip,t).map(([u,v])=>[u,y+v]),i%2?mainTone:wood);
      }
      const seat=lowerFace+t-(isAng?.02:0);
      bowl(frame,0,seat,z,small,course(i)-seat,small,'core');
      if (!diagonal) {
        if (i===count) {
          const last=middle&&upper ? '瓜子栱':'令栱';
          arm(frame,last,z,course(i),deck?1.012:1.23,b,crossTone);
        } else if (deck || (i===2 && count===4)) {
          crossSet(frame,z,course(i),deck&&i===2?'令栱':'瓜子栱',i===1||!deck,corner?.963:1);
        }
      }
    }
    const y=course(count)+.015, tip=depth+(deck?.185:.26), tail=diagonal?0:-.32;
    if (lower || angled) {
      go('耍头',[
        [tail,y+.012],[tip-.147,y+.012],[tip-.043,y-.052],
        [tip,y-.041],[tip-.017,y+h*.594],[tip-.104,y+h*.91],[tail,y+h*.91]
      ],faded,thickness*.965);
    } else {
      go('耍头',roll(tail,tip,h*.923).map(([u,v])=>[u,v+y]),mainTone,thickness*.975);
    }
    // The top of the last dou lies flush against the continuous purlin.
    const top=course(count+1);
    bowl(frame,0,y+h*.89,depth,small,top-y-h*.89,small,'edge');
  }
  if (!corner) {
    cantilever(group);
  } else {
    const east=new T.Group(), hip=new T.Group();
    east.rotation.y=Math.PI/2; hip.rotation.y=Math.PI/4;
    group.add(east,hip);
    cantilever(group);
    cantilever(east);
    cantilever(hip,true);
    // 抹角栱以斜向出头，和两面正身共用柱上栌斗。
    if (upper) for (let i=0;i<2;i++) {
      const z=.055+.246*i;
      arm(hip,'抹角栱',z,course(i)+.014,1.59+.37*i,b*.91,wood,
          {t:h-.022,top:course(i+1)});
    }
    for (const i of (count===4?[2,count]:[count-1,count])) {
      const z=i*reach, y=course(i);
      for (const frame of [group,east]) {
        const l=(i===count?.54:.48),r=z+.165,t=h*.956;
        const s=frame===group?1:-1;
        const corners=roll(l,r,t).map(([x,y])=>[s*x,y]);
        add(frame,'角令栱',shape(corners,b*.965),crossTone,0,y+.006,z);
        if (r-l>.86)
          bowl(frame,s*(l+r)*.5,y+t+.006,z,small,course(i+1)-y-t-.006,small*.92);
      }
    }
  }
  return group;
}
