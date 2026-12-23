import * as T from 'three'
import {stations} from './earthen.mjs'

// Front finial and the crouching animals on the four corner ridges.  Positive
// Z points down the ridge. Silhouette and surviving areas follow the southern
// photographs. Small relief and the far side are sculptural interpretations.
export function figure(type){
  const group = new T.Group()
  group.name = type
  const pos=[], col=[], index=[]
  const {sin,cos,PI}=Math
  const axes = [new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
  const add = (p,c)=>{
    pos.push(...p.toArray())
    col.push(c,c,c)
    return pos.length/3-1
  }
  // A row gives the axis point, followed by one or two section radii and an
  // optional pigment factor. The frame follows bends in the carved contours.
  function carve(rows,n=8,tone=.86,vertical=false){
    rows=stations(rows.map(([x,y,z,r,d=r,c=1])=>[x,y,z,r,d,c]),2)
    n=Math.max(n,14)
    const path=rows.map(row=>new T.Vector3(...row.slice(0,3)))
    let across=axes[0].clone(),prev
    for(let j=0;j<rows.length;j++){
      const [,,,a,b=a,shade=1]=rows[j]
      const p=path[j]
      const tangent=vertical ? axes[1] : path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize()
      if(Math.abs(tangent.dot(across))>.995)across=(Math.abs(tangent.y)<.9?axes[1]:axes[2]).clone()
      const fore=across.clone().cross(tangent).normalize()
      across=tangent.clone().cross(fore).normalize()
      const row=[]
      for(let k=0;k<(a?n:1);k++){
        const u=2*PI*k/n
        const q=p.clone().addScaledVector(across,sin(u)*a).addScaledVector(fore,cos(u)*b)
        row.push(add(q,tone*shade))
      }
      if(prev)for(let k=0;k<n;k++){
        const l=(k+1)%n, i=prev[k%prev.length], h=prev[l%prev.length], u=row[k%row.length], v=row[l%row.length]
        if(i!==h) index.push(i,h,u)
        if(u!==v) index.push(h,v,u)
      }
      if(a&&(j===0||j===path.length-1)){
        const cap=add(p,tone*shade*.85)
        for(let k=0;k<n;k++){
          const i=row[k],l=row[(k+1)%n]
          if(j===0)index.push(cap,l,i)
          else index.push(cap,i,l)
        }
      }
      prev=row
    }
  }
  function egg(x,y,z,w,h,d,tone=.9,n=8,m=5){
    const rows=[]
    for(let j=0;j<=m;j++){
      const r=j===m?0:sin(PI*j/m)
      rows.push([x,y-h*cos(PI*j/m),z,w*r,d*r,.93-.07*cos(PI*j/m)])
    }
    carve(rows,n,tone,true)
  }
  const upright=(rows,n=10,tone=.86)=>carve(rows,n,tone,true)
  function guardian(low){
    // Chamfered foot, knees on either side of the central tabard.
    upright([[0,0,0,.162,.278],[0,.019,0,.187,.298],[0,.045,0,.19,.296],
      [0,.071,0,.172,.27],[0,.089,0,.17,.258]],12,.75)
    upright([[0,.078,-.006,.161,.251],[0,.124,-.016,.164,.223],
      [0,.185,-.014,.134,.175],[0,.258,.003,.12,.123],[0,.31,.012,.082,.104]],12,.77)
    upright([[0,.068,.209,.066,.045],[0,.09,.22,.094,.064],[0,.141,.197,.093,.068],
      [0,.218,.153,.097,.074],[0,.29,.097,.103,.056]],10,.91)
    upright([[0,.081,.262,.041,.022],[0,.122,.255,.063,.032],[0,.217,.206,.067,.032],
      [0,.259,.183,.066,.024]],8,.67)
    const lean=low?-.017:.034
    for(let s of [-1,1]){
      const k=s*(low?.158:.134),dz=low?s*.013:s*.008
      // Boot, cuisse and flared cuff.
      carve([[k,.094,-.208,.071,.077],[k,.129,-.161,.083,.101],
        [k,.164,-.062,.094,.088],[k,.177,.05,.083,.077],[k,.19,.154,.078,.068],[k,.154,.19,.055,.056]],9,.91)
      upright([[k,.048,.131+dz,.068,.099],[k,.085,.14+dz,.079,.112],[k,.121,.124+dz,.068,.082],
        [k,.161,.105+dz,.065,.066],[k,.183,.09+dz,.083,.076],[k,.214,.084+dz,.079,.085]],9,.8)
      upright([[k,.097,.128+dz,.078,.089],[k,.116,.126+dz,.081,.09],[k,.122,.124+dz,.075,.079]],8,.96)
    }
    for(let s of [-1,1]){
      // Turned edges of the skirt and the splayed knee plates.
      const x=s*(low?.165:.134)
      carve([[x,.097,-.191,.026],[x*1.38,.128,-.167,.022],[x*1.548,.171,-.093,.016],
        [x*1.508,.199,.022,.016],[x*1.402,.219,.109,.021],[x,.24,.146,.022]],7,.68)
      carve([[x*.49,.222,.204,.016],[x*.396,.142,.261,.013],[0,.097,.287,.014]],6,.94)
      upright([[x,.161,.134,.068,.072],[x,.186,.131,.078,.079],[x,.224,.14,.073,.079],
        [x,.241,.131,.061,.067],[x,.255,.122,.034,.046]],9,.81)
      egg(x,.179,.204,.038,.043,.019,.96,7,4)
    }
    // Lamellar vest, belt, collar and front boss.
    const trunk=(y,z=0)=>z+lean*(y-.29)*2.4
    const lames=[]
    for(let j=0;j<3;j++){
      const y=.373+.039*j, w=.115+.006*j, d=.111+.006*j
      lames.push([0,y-.012,trunk(y-.012),w-.008,d-.007,.78],[0,y,trunk(y),w+.005,d+.004,1.08],
        [0,y+.012,trunk(y+.012),w,d],[0,y+.023,trunk(y+.023),w-.002,d-.003])
    }
    upright([[0,.194,-.02,.113,.122],[0,.278,-.018,.124,.151],
      [0,.339,trunk(.339),.105,.096],...lames,
      [0,.535,trunk(.535),.15,.123],[0,.609,trunk(.609),.166,.11],
      [0,.668,trunk(.668),.121,.098],[0,.706,trunk(.706),.076,.068],
      [0,.777,trunk(.777),.067,.073]],14,.85)
    upright([[0,.302,.005,.125,.121],[0,.308,.005,.131,.127],
      [0,.341,.005,.126,.117],[0,.352,.005,.116,.103]],12,.69)
    egg(0,.328,.122,.041,.029,.019,.96)
    const boss=trunk(.531,.112)
    egg(0,.531,boss,.094,.093,.04,.98,10)
    egg(0,.53,boss+.033,.058,.059,.025,.66,9)
    egg(0,.53,boss+.055,.032,.032,.009,.96,8,4)
    for(let s of [-1,1]){
      carve([[s*.118,.654,trunk(.654,.038),.022],[s*.077,.605,trunk(.605,.105),.023],
        [s*.024,.58,trunk(.58,.124),.017]],6,.92)
      if(low){
        // The lower figure has a broad pauldrons-and-forearms outline, with
        // visible openings against the sky on both sides of the waist.
        carve([[s*.121,.597,-.022,.055],[s*.183,.573,-.03,.063],
          [s*.216,.511,-.024,.066],[s*.212,.45,-.008,.047],
          [s*.218,.388,.032,.042],[s*.198,.314,.102,.041],
          [s*.157,.268,.15,.043]],8,.81)
        upright([[s*.19,.46,-.023,.089,.092],[s*.182,.495,-.024,.085,.092],
          [s*.175,.566,-.018,.066,.079],[s*.131,.609,-.015,.05,.054]],9,.94)
        upright([[s*.19,.462,-.023,.092,.095],[s*.187,.483,-.021,.094,.096],[s*.183,.49,-.021,.089,.094]],9,.67)
        carve([[s*.211,.386,.034,.047],[s*.209,.367,.052,.055],[s*.188,.329,.093,.053],
          [s*.179,.315,.118,.052]],8,.95)
        egg(.161*s,.276,.154,.051,.052,.053,.92)
      } else {
        // Lifted arms and a short worn hand-held end, inferred from the
        // stub projecting behind the upper figure in the right-hand view.
        const far=s>0
        const arm=far?[[.098,.609,.026,.068],[.174,.566,.031,.067],[.241,.571,-.07,.049],
          [.272,.628,-.169,.038],[.293,.653,-.249,.045]]:
          [[-.109,.604,.032,.06],[-.169,.569,.072,.067],[-.188,.566,.127,.054],
            [-.123,.596,.177,.047],[-.047,.606,.212,.043]]
        carve(arm,9,.88)
        carve([arm[0],[s*.149,.599,far?0:.085,.08],[s*.184,.543,far?-.013:.108,.074]],9,.94)
        const [x,y,z]=arm[arm.length-1]
        egg(x,y,z,.053,.053,.044,.97)
        if(far){
          carve([[x,.587,z,.031],[x,.601,z,.038],[x,.631,z,.023],[x,.689,z,.025],[x,.716,z,.038]],7,.69)
          carve([[.247,.576,-.076,.052],[.261,.598,-.094,.056],[.272,.626,-.162,.046]],8,.94)
        }else{
          carve([[-.159,.582,.154,.061],[-.139,.594,.166,.056],[-.084,.607,.21,.054]],8,.71)
          carve([[x-.062,y-.021,z+.013,.021],[x+.012,y-.005,z+.013,.022],[x+.053,y+.018,z+.012,.019]],7,.82)
        }
      }
    }
    const h=low?.795:.809,c=trunk(h,.013)
    upright([[0,h-.115,c+.033,.049,.059],[0,h-.088,c+.029,.081,.089],
      [0,h-.036,c+.017,.108,.104],[0,h+.017,c+.013,.115,.11],
      [0,h+.067,c,.109,.105],[0,h+.11,c-.006,.084,.095],[0,h+.129,c-.014,.045,.046]],14,.92)
    for(const s of [-1,1]){
      // Pendulous lappets, raised cheek, eyelid and brow.
      carve([[.09*s,h+.065,c-.013,.042],[.103*s,h+.003,c-.036,.046],
        [.114*s,h-.076,c-.062,.04],[.105*s,h-.113,c-.086,.03]],8,.73)
      egg(.092*s,h-.023,c+.034,.028,.042,.026,.88,7,4)
      carve([[.009*s,h+.018,c+.127,.016],[.045*s,h+.034,c+.123,.022],
        [.092*s,h+.017,c+.077,.009]],6,.99)
      egg(.045*s,h+.002,c+.113,.025,.009,.01,.43,6,4)
    }
    for(let s of [-1,1]){
      carve([[0,h-.053,c+.126,.009],[.029*s,h-.05,c+.132,.012],
        [.059*s,h-.044,c+.101,.014],[.079*s,h-.083,c+.066,.004]],6,.61)
      carve([[.039*s,h-.072,c+.117,.016],[.036*s,h-.106,c+.091,.022],
        [.026*s,h-.134,c+.098,.018],[.014*s,h-.154,c+.119,.005]],6,.72)
    }
    egg(0,h-.102,c+.088,.045,.042,.029,.67,8,4)
    carve([[0,h+.032,c+.114,.011],[0,h-.011,c+.126,.018],
      [0,h-.027,c+.148,.029],[0,h-.046,c+.121,.023]],7,.96)
    egg(0,h-.064,c+.129,.039,.009,.008,.46,8,4)
    if(low){
      for(const s of [-1,1]){
        carve([[s*.033,.906,c-.019,.036],[s*.104,.916,c-.029,.04],
               [s*.118,.939,c-.026,.022],[s*.116,.957,c-.024,.006]],8,.69)
        carve([[s*.139,.862,c-.061,.035],[s*.149,.781,c-.046,.033],
               [s*.135,.724,c-.081,.017]],8,.74)
      }
      upright([[0,.835,c,.116,.119],[0,.855,c,.173,.169],[0,.882,c,.161,.155],
        [0,.90,c,.112,.114],[0,.954,c,.061,.071],[0,.968,c,.037,.043],
        [0,.995,c,.02,.025],[0,1,c,0,0]],12,.83)
    } else {
      upright([[0,.844,c-.033,.113,.123],[0,.891,c-.031,.138,.145],
        [0,.923,c-.027,.128,.134],[0,.968,c-.029,.09,.096],[0,.985,c-.03,.041,.047],
        [0,1,c-.034,0,0]],12,.81)
      for(let s of [-1,1])carve([[0,.892,c+.113,.025],[.063*s,.917,c+.099,.029],
        [.105*s,.923,c+.061,.025],[.128*s,.896,c-.008,.02]],7,.92)
    }
  }

  function crouching(k){
    const broken=k===0
    // The long negative space between the forelegs and haunches is quite
    // conspicuous even at a distance. No continuous plinth bridges this gap.
    const z=-.214
    upright([[0,0,z,.104,.156],[0,.02,z,.129,.185],[0,.061,z,.127,.161],[0,.12,z,.094,.111]],9,.74)
    carve([[0,.081,-.346,.047,.06],[0,.134,-.283,.106,.114],
      [0,.171,-.185,.12,.114],[0,.228,-.083,.09,.098],[0,.321,.017,.101,.111],
      [0,.393,.093,.098,.102],[0,.415,.122,.097,.102],[0,.448,.146,.078,.078]],11,.85)
    for(let s of [-1,1]){
      // Folded hock, toe and the lower edge of the raised haunch.
      const x=s*.081
      carve([[x,.089,-.345,.033],[x,.119,-.263,.063],[x,.156,-.195,.068],
        [x,.116,-.131,.054],[x,.06,-.15,.043],[x,.047,-.077,.04]],8,.88)
      upright([[x,0,-.109,.042,.078],[x,.022,-.101,.052,.093],[x,.055,-.105,.05,.083],
        [x,.073,-.107,.033,.051]],7,.81)
      carve([[s*.103,.089,-.276,.033],[s*.127,.121,-.263,.04],[s*.133,.164,-.216,.041],
        [s*.127,.165,-.157,.028],[s*.113,.135,-.139,.016]],7,.82)
      const d=k===1?.041:k===4?.015:.024
      const t=.236+(s===-1?d:-d)
      carve([[s*.063,.48,.147,.029],[s*.067,.44,.153,.059],[s*.079,.389,.159,.062],[s*.083,.344,.169,.05],
        [s*.079,.261,.17,.046],[s*.073,.135,t-.021,.036],
        [s*.068,.082,t-.009,.033],[s*.071,.035,t,.027]],7,.86)
      upright([[s*.068,0,t+.011,.036,.067],[s*.068,.026,t+.017,.046,.067],
        [s*.068,.055,t+.005,.036,.044],[s*.069,.063,t,.023,.023]],7,.88)
    }
    if(k===1){
      // Pierced lozenge of the curled tail on the outer animal.
      carve([[0,.177,-.19,.047],[.017,.274,-.282,.046],[.028,.26,-.405,.039],
        [.032,.18,-.48,.038],[.03,.071,-.481,.037],[.02,.035,-.406,.037],
        [.012,.047,-.309,.038],[0,.081,-.28,.023]],7,.89)
    }else{
      const high=k===3||k===4
      carve([[0,.081,-.242,.054],[.01,.061,-.354,.05],[.026,.099,-.413,.033],
        [.026,high?.224:.149,-.389,.031],[.015,high?.264:.18,-.4,.011]],7,.83)
    }
    if(broken){
      // Uneven blunt plane where the neck ends on a damaged ridge.
      carve([[0,.375,.086,.106,.094],[0,.431,.129,.101,.078],[.01,.468,.171,.064,.058],
        [.02,.477,.181,.041,.039,.72]],9,.79)
      return
    }
    const cx=[0,.21,.171,.171,.147][k], cz=k===4?.029:k===2?-.027:0
    const heavy=k===1||k===3
    carve([[0,.305,.046,.063,.068],[0,.368,.094,.102,.101],[0,.441,.143,.113,.117],
      [0,.516,.166,heavy?.108:.093,.115],[0,.572,.163,heavy?.099:.08,.101],[0,.644,cx-.008,.092,.11],
      [0,.726,cx,.093,.098],[0,.783,cx+.023,.101,.099]],10,.88)
    if(heavy){
      upright([[0,.493,.16,.106,.107],[0,.503,.163,.11,.111],[0,.523,.163,.109,.107],
        [0,.542,.163,.096,.10]],11,.73)
      egg(0,.501,.248,.035,.047,.031,.95,8,4)
    }
    if(k===2){
      carve([[0,.411,.079,.055],[0,.462,.019,.061],[0,.558,.081,.048],
        [0,.682,.118,.041]],7,.79)
    }
    // Each head is built from muzzle to occiput, with separate jaw,
    // cheek flares, brows and ears. The final animal has the shallowest nose.
    const H=k===4?.791:.778, b=cx+.041
    const L=k===4?.2:k===2?.178:.232, w=heavy?.134:.113
    carve([[0,H-.038,b-.146,.073,.081],[0,H-.003,b-.09,w*.91,.121],
      [0,H+.031,b-.017,w,.135],[0,H+.041,b+.059,w*.975,.113],
      [0,H+.033,b+L*.601,w*.717,.071],[0,H+.056+cz,b+L*.908,.084,.061],
      [0,H+.055+cz,b+L,.057,.04]],10,.89)
    carve([[0,H-.049,b+.034,w*.765,.073],[0,H-.069,b+.103,.072,.042],
      [0,H-.043+cz,b+.176,.063,.031],[0,H-.025+cz,b+L*.92,.054,.026]],8,.74)
    carve([[0,H-.012,b+.069,.083,.019],[0,H-.018+cz,b+.168,.081,.016],
      [0,H+.009+cz,b+L*.924,.05,.012]],7,.43)
    egg(0,H+.083+cz,b+L*.897,.071,.038,.04,.7,7,4)
    carve([[0,H+.024,b+.029,.054],[0,H+.086,b+.079,.051],
      [0,H+.093+cz,b+L*.83,.029]],7,.91)
    for(let s of [-1,1]){
      const x=s*w
      const earH=k===2?.229:k===3?.157:k===4?.146:.193
      carve([[x*.56,H+.041,b-.016,.063],[x*.723,H+.111,b-.032,.056],
        [x*.782,H+.7*earH,b-.057,.037],[x*.92,H+earH,b-(k===4?.094:.056),.009]],7,.88)
      carve([[x*.72,H-.007,b-.01,.056],[x*.818,H-.039,b-.035,.053],
        [x*.674,H-.091,b-.072,.039],[x*.529,H-.14,b-.106,.016]],7,.85)
      if(k!==4){
        const n=k===2?.077:.127
        carve([[x*.53,H-.09,b-.071,.046],[x*.626,H-.144,b-.096,.045],
          [x*.729,H-.173,b-.094,.029],[x*.833,H-.215,b-n,.011]],7,.72)
      }
      if(k===3)carve([[x*.92,H+.046,b-.049,.041],[x*.956,H+.031,b-.119,.035],
        [x*.802,H+.01,b-.173,.021],[x*.676,H+.021,b-.204,.007]],7,.92)
      egg(x*.801,H+.044,b+.088,.033,.032,.035,.42,7,4)
      egg(x*.902,H+.049,b+.104,.017,.018,.021,.96,6,4)
      carve([[x*.336,H+.091,b+.101,.021],[x*.755,H+.107,b+.077,.042],
        [x,H+.092,b+.018,.027],[x*1.081,H+.058,b-.061,.014]],7,.95)
      egg(s*.042,H+.094+cz,b+L*.999,.013,.013,.016,.47,5,3)
      egg(s*.052,H+.029+cz,b+L*.827,.035,.038,.049,.82,7,4)
      if(heavy){
        carve([[x*.82,H+.017,b-.054,.035],[x*.783,H-.018,b-.109,.038],
          [x*.609,H-.062,b-.172,.011]],6,.76)
      }
    }
  }
  if(type==='lead'||type==='leadLow')guardian(type==='leadLow')
  else if(type==='broken')crouching(0)
  else if(/^animal[1-4]$/.test(type))crouching(Number(type.at(-1)))
  else throw new RangeError('Unknown ridge figure '+type)
  if(type==='lead'){
    // The arm extends toward the other figures in the 2020 south view.
    // Reflect the sculpt before the photo projection, preserving winding.
    for(let j=0;j<pos.length;j+=3)pos[j]=-pos[j]
    for(let j=0;j<index.length;j+=3)[index[j],index[j+1]]=[index[j+1],index[j]]
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(index)
  geo.computeBoundingBox()
  const {min,max}=geo.boundingBox
  geo.translate(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2)
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,side:T.DoubleSide}))
  mesh.name=type
  group.add(mesh)
  return group
}
