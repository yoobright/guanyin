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
  const corner = position === 'corner', flank = position === 'gableMiddle';
  const cloud = position === 'cloudMiddle', projecting = position === 'projectingMiddle';
  const middle = flank || cloud || projecting || position === 'middle';
  const upper = kind === 'upper', lower = kind === 'lower', deck = kind === 'deck';
  group.name = kind + '_' + position;
  const {rise, reach, start, jumps} = levels[kind];
  const {wood, dark, faded, end, teal, bluegrey=teal} = palette;
  const h = rise * .692, b = deck ? .156 : .18, wind = h * .59;
  const count = deck ? (flank || cloud ? 2 : jumps) : middle ? 2 : jumps;
  const skip = (middle && upper) || (deck && (flank || cloud)) ? 1 : 0;
  const course = i => start + rise * (i + skip);
  const small = deck ? .27 : .32;
  const crossTone = upper || deck ? faded : wood;
  const mainTone = upper || deck ? wood : faded;

  // 近看匾额两侧，斗上残蓝，栱面带绿灰，卷头下沿多露木。
  // 颜色按构件剖面的内外缘过渡，同一块木料保持连续。
  const colours = new Map();
  function tint(source, target, weight) {
    const m=source.clone();
    m.color.lerp(target.color,weight);
    m.userData.tex='timber';
    return m;
  }
  const ash=tint(faded,teal,.46), blue=tint(bluegrey,teal,.35);
  const pale=tint(faded,end,.5);
  // The individual solids below have their local grain along X; dou use Y for the cut stack.
  function add(frame, name, geom, material, x, y, z, angle=0) {
    if (geom.attributes.color) {
      if (!colours.has(material)) {
        const m=material.clone();
        m.vertexColors=true;
        m.userData.tex='timber';
        colours.set(material,m);
      }
      material=colours.get(material);
    }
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
  function buffer(p, uv, indices, colors) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(colors) g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  // Draw an XY profile with crisp end grain, then close each side along Z.
  function shape(points, depth, bevel=0) {
    const pts=points.map(a=>new T.Vector2(...a));
    if (T.ShapeUtils.isClockWise(pts)) pts.reverse();
    const tri=T.ShapeUtils.triangulateShape(pts,[]), n=pts.length;
    const p=[],uv=[],idx=[],colors=[],d=depth/2;
    const low=Math.min(...pts.map(a=>a.y)), high=Math.max(...pts.map(a=>a.y));
    // 沿两侧外棱刨去几毫米。斜切交点限制在短边内，保留卷杀的折面。
    const inner=pts.map((v,i)=>{
      if (!bevel) return v;
      const a=v.clone().sub(pts[(i+n-1)%n]).normalize();
      const b=pts[(i+1)%n].clone().sub(v).normalize();
      const scale=bevel/Math.max(.59,1+a.dot(b));
      return new T.Vector2(v.x-(a.y+b.y)*scale,v.y+(a.x+b.x)*scale);
    });
    function vertex(a,z,k) {
      p.push(a.x,a.y,z); uv.push(a.y+z*.69,a.x);
      const f=(a.y-low)/(high-low);
      const patina=.78+f*.25+.035*Math.cos(13*a.x+7*z);
      colors.push(k*patina*(1.075-.09*f),k*patina,k*patina*(.84+.16*f));
    }
    for (const z of [d,-d]) for (const v of inner) vertex(v,z,1);
    for (const [a,b,c] of tri) idx.push(a,b,c,n+a,n+c,n+b);
    function strip(A,z1,B,z2,i,j,tone) {
      const o=p.length/3;
      vertex(A[i],z1,tone);vertex(B[i],z2,tone);
      vertex(B[j],z2,tone);vertex(A[j],z1,tone);
      idx.push(o,o+1,o+2,o,o+2,o+3);
    }
    for (let i=0;i<n;i++) {
      const j=(i+1)%n, a=pts[i], b=pts[j];
      const cut=Math.abs(b.y-a.y)>.74*a.distanceTo(b);
      const e=d-bevel;
      strip(pts,e,pts,-e,i,j,cut?1.21:.91);
      if (bevel) {
        strip(inner,d,pts,e,i,j,1.13);
        strip(pts,-e,inner,-d,i,j,1.13);
      }
    }
    return buffer(p,uv,idx,colors);
  }

  // 斗欹收分后转入竖直斗平，耳下留一道窄腰。单向斗只开顺承木的槽。
  // 交叉处用四耳，散斗两耳夹住横栱，外挑华栱下的斗沿另一方向开口。
  function bowl(frame,x,y,z,w,t,d=w,style='edge',slot='x',angle=0) {
    const big=style==='root', central=style==='core';
    const mat=big ? (middle?wood:bluegrey) : central ? blue : teal;
    const rows=big ? [[.61,0,.72],[.91,.54,.97],[.91,.63,.64],[1,.67,1.06],[1,1,.92]] :
      [[.68,0,.74],[.94,.60,1.08],[.94,.71,.69],[1,.75,1.08],[1,1,.95]];
    const p=[],uv=[],idx=[],colors=[];
    function face(a,b,c,d,tone=1) {
      const i=p.length/3;
      for(const q of [a,b,c,d]) {
        p.push(q[0],q[1],q[2]);uv.push(q[0]+q[2]*.69,q[1]);
        const k=tone*(q[3]??1);
        colors.push(k*1.04,k*.99,k*1.07);
      }
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    const rect=(u,v,X,Z,height,k=1)=>[[u,height,v,k],[u,height,Z,k],[X,height,Z,k],[X,height,v,k]];
    let last;
    for(const [scale,f,k] of rows) {
      const X=w*scale*.5, Z=d*scale*.5;
      const next=rect(-X,-Z,X,Z,f*t,k);
      if(last) for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        face(last[i],last[j],next[j],next[i],f===.71||f===.63?.74:1);
      }
      else face(...next.slice().reverse());
      last=next;
    }
    face(...last,.74);
    // 耳底与斗口共面，省掉隐蔽底面。槽宽留装配余量。
    const gap=(b+.008)*.5, X=w*.5, Z=d*.5;
    const earH=big?.062:central?.036:.027;
    const across=(s,lim)=>s<0?[-lim,-gap]:s>0?[gap,lim]:[-lim,lim];
    // 撩檐枋比栱宽，最上层直接平承，保持和枋底同一标高。
    const capped=y+t>=course(count+1)-.0001;
    for (const i of capped?[]:slot==='x'?[0]:[-1,1]) for(const j of slot==='z'?[0]:[-1,1]) {
      const [x1,x2]=across(i,X), [z1,z2]=across(j,Z);
      const bottom=rect(x1,z1,x2,z2,t,.89);
      const top=rect(x1+.002,z1+.002,x2-.002,z2-.002,t+earH,1.08);
      for(let a=0;a<4;a++) {
        const b=(a+1)%4;
        face(bottom[a],bottom[b],top[b],top[a]);
      }
      face(...top,1.02);
    }
    const geom=buffer(p,uv,idx,colors);
    add(frame, big?'栌斗':central?'交互斗':'散斗',geom,mat,x,y,z,angle);
  }
  function roll(l,r,y,v=.68) {
    // Four cuts in the roll converge to the flat soffit, as on the exposed ends.
    const run=Math.min(1.13*y,(r-l)*.325), a=y*v;
    const right=[
      [r, y], [r, a*.69], [r-.074*run, a*.39],
      [r-.271*run, a*.16], [r-.582*run, a*.035], [r-run,0]
    ];
    return [...right,...right.slice().reverse().map(([x,y])=>[l+r-x,y])];
  }
  function arm(frame,name,z,y,length,depth,material,{x=0,t=h,tilt=0,endBlocks=true,top=y+rise}={}) {
    const half = length/2;
    const visible=z>0 && kind!=='inner';
    const tone=visible && name!=='慢栱' ? (name==='令栱'?faded:ash) : material;
    // 正交两面各用一根栱接至斜出角华栱，去掉两段重合的卷头。
    const extend=corner && z>.71 && name!=='抹角栱';
    const side=frame===group?1:-1, cap=z+.137;
    const left=extend && side<0 ? -cap : -half;
    const right=extend && side>0 ? cap : half;
    add(frame,extend?'角'+name:name,shape(roll(left,right,t),depth,visible?.006:0),tone,x,y,z,tilt);
    if (endBlocks) {
      if (extend && z>1.14) {
        bowl(frame,side*(half+cap)*.5,y+t,z,small,top-y-t,small*.93);
      }
      const offset=(length-small)*.50;
      for (const side of [-1,1]) {
        const u=side*offset;
        bowl(frame,x+u*Math.cos(tilt),y+t,z-u*Math.sin(tilt),small,top-y-t,small*.93,'edge','x',tilt);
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

  // 梁思成《蓟县独乐寺观音阁山门考》原刊第 58、59 页。
  // 下檐补间在柱头枋上雕成栱形，不出跳。正面直料已佚，
  // 原刊记山面有短直料，今山面照片所见斗下已空（汇图网 092000803070）。
  if (lower && middle) {
    const first=course(1);
    bowl(group,0,first-.198,.03,.36,.198,.265,'core','x');
    const names=['泥道栱','慢栱','令栱'];
    for (let j=0;j<3;j++) {
      const span=[1.16,flank?1.97:1.91,1.19][j], y=first+j*rise;
      const t=rise*.62, depth=.137;
      arm(group,names[j],.057,y,span,depth,wood,{t,endBlocks:false});
      for (const sign of [-1,0,1])
        bowl(group,sign*(span-.298)*.5,y+t,.043,.298,rise-t,.242,'edge','x');
    }
    return group;
  }

  // 平座按原刊第 61–63 页及图 35、36 分开处理。山面中两间
  // 下有直料，梢间仅在枋上作云形栱，二者均比柱头少出一跳。
  if (deck && cloud) {
    // The shallow cloud ornament is carved into the upper board, with
    // an uninterrupted bottom edge to the painted panel below.
    const wing=[[.95,.17],[.95,.115],[.85,.072],[.61,.072],[.54,.106],
      [.40,.055],[.29,.055],[.155,0]];
    const profile=[...wing,...wing.slice().reverse().map(([x,y])=>[-x,y])];
    add(group,'云形栱',shape(profile,.112),crossTone,0,course(0),.026);
  } else if (deck && flank) {
    box(group,'补间直料',0,.166,0,.174,.332,.17,wood);
    bowl(group,0,.332,0,.323,course(0)-.332,.306,'core','cross');
  } else if (middle && upper) {
    bowl(group,0,skip*rise,0,.354,start,.344,'core','cross');
  } else {
    const rootW=(corner?.542:.494)*(deck?.94:1);
    bowl(group,0,skip*rise,0,rootW,start,rootW,'root','cross');
  }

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
      } else if (deck && cloud) {
        // Over the cloud one narrow block receives the short outer arm.
        bowl(frame,0,course(0)-.129,.083,.254,.129,.259,'core','z');
      } else {
        crossSet(frame,0,course(0),'泥道栱',!deck,middle?.904:1);
        if (deck && !flank)
          arm(frame,'慢栱',.026,course(1),1.404,.122,mainTone,{endBlocks:false});
      }
    }
    const go = (name,profile,material,width=thickness) =>
      add(frame,name,shape(profile,width,name==='昂嘴'||name==='耍头'?.005:0),material,0,0,0,axial);
    // 华栱上第一、三跳偷心，上檐后二跳改用下昂。
    for(let i=1;i<=count;i++) {
      const y=course(i-1), z=i*stride, isAng=angled && i>2;
      const t=isAng?h*.95:h;
      const tip=z+(isAng?(diagonal?.316:.254):wind);
      let lowerFace=y;
      if (isAng) {
        const back=1.18;
        const tilt=.216*(diagonal?Math.SQRT1_2:1);
        lowerFace=y-stride*tilt;
        const line=x=>lowerFace+(z-x)*tilt;
        const tailY=line(-back);
        const crown=Math.min(2.10,tailY+t);
        // 梁思成《蓟县独乐寺观音阁山门考》图 43 及正文。
        // 正身昂嘴的直斜面与昂底成 35 度，转角沿用局部推拟。
        const toe=tip-.011;
        // The elevation calibration in export.mjs compresses this storey.
        const scaleY=(15.795-13.81)/(16.99-14.52);
        const slope=Math.tan(Math.atan(tilt*scaleY)+35*Math.PI/180)/scaleY;
        const heel=diagonal?z+.139:toe-(t-.037-.042)/(slope-tilt);
        const edge=heel-.053;
        const p=[
          [-back,tailY+.018],[-back+.14,line(-back+.14)], [edge,line(edge)],
          [edge,line(edge)+t],[-back+.20,crown],[-back,crown-.022]
        ];
        go(i===3?'第一下昂':'第二下昂',p,mainTone);
        const piece=[
          [edge,line(edge)],[tip-.056,line(tip-.056)-.013],
          [tip-.009,line(tip)-.010],[tip,line(tip)+.006],
          [toe,line(toe)+.042],[heel,line(heel)+t-.037],
          [heel-.020,line(heel-.020)+t],[edge,line(edge)+t]
        ];
        go('昂嘴',piece,pale);
      } else {
        const tail=diagonal?-.25:middle?-.40:-(i===1?.58:i===2?.98:1.05);
        go(diagonal?'角华栱':'华栱',roll(tail,tip,t).map(([u,v])=>[u,y+v]),i%2?mainTone:wood);
      }
      const seat=lowerFace+t-(isAng?.02:0);
      // 平座第三跳只置斗承素枋和耍头。第一跳施重栱，第二跳令栱。
      const transverse=!diagonal && (deck ? i<count : i===count || i===2&&count===4);
      bowl(frame,0,seat,z,small,course(i)-seat,small,'core',transverse?'cross':'z');
      if (transverse) {
        if (deck ? i===2 || cloud || flank : i===count) {
          arm(frame,'令栱',z,course(i),deck?1.012:1.23,b,crossTone);
        } else {
          crossSet(frame,z,course(i),'瓜子栱',true,corner?.963:1);
        }
      }
    }
    const y=course(count)+(diagonal||deck?0:.015), tail=diagonal?0:-.32;
    const tip=depth+(deck?.169:.26)+(projecting?.50:0);
    // The deck's timber tips are square cut. In the centre bay the long
    // tail carries the projecting platform, between its two side supports.
    if (deck) {
      go('耍头',[[tail,y],[tip-.012,y],[tip,y+.014],[tip,y+h*.923],[tail,y+h*.923]],
        mainTone,thickness*.975);
    } else if (lower || angled) {
      go('耍头',[
        [tail,y],[tip-.147,y],[tip-.043,y-.052],
        [tip,y-.041],[tip-.017,y+h*.594],[tip-.104,y+h*.91],[tail,y+h*.91]
      ],faded,thickness*.965);
    } else {
      go('耍头',roll(tail,tip,h*.923).map(([u,v])=>[u,v+y]),mainTone,thickness*.975);
    }
    // The top of the last dou lies flush against the continuous purlin.
    const top=course(count+1);
    const seat=y+h*(lower || angled ? .91 : .923);
    bowl(frame,0,seat,depth,small,top-seat,small,'edge','x',diagonal?Math.PI/4:0);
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
  }
  return group;
}
