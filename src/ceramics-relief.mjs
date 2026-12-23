// Low-relief details reconstructed from the surviving ornaments. Coordinates
// refer to each figure, independent of corner, direction of view and lighting.
const {abs,min,max,hypot,cos,sin,PI,floor}=Math
const clamp=x=>min(1,max(0,x))
const disk=(x,y,a,b,r,s=r)=>clamp((1-hypot((x-a)/r,(y-b)/s))*6)
const band=(d,w)=>max(0,1-abs(d)/w)
const line=(d,w=.008)=>27*band(d-w,w)-39*band(d,w)
const ring=(x,y,a,b,r,w=.008)=>line(hypot(x-a,y-b)-r,w)
function curl(x,y,a,b,r,phase){
 const d=hypot(x-a,y-b)/r
 if(d>1.22)return 0
 const t=(Math.atan2(y-b,x-a)+phase+4*PI)/(2*PI)%1
 return line((d-.16-.53*t)*r,.007)+line((d-.69-.53*t)*r,.006)*clamp((1.22-d)*4)
}
// Staggered scallops following the fold of the shoulder or flank.
function scales(x,y){
 const j=floor(y)
 const p=(x+.5*(j&1)+20)%1-.5,v=y-j
 const edge=v-.31-1.39*p*p
 return 26*band(edge-.15,.15)-49*band(edge,.15)-13*band(v-.68,.37)+10*cos(p*PI*2)
}
function dragon(n,x,y,z,wear){
 const lower=n!==9
 let tone=0,white=0
 const face=z>.68&&y>.54
 const back=z<.63&&y<.51
 if(back){
  const field=clamp((y-.074+.036*cos(11*z))*17)*clamp((.48-y)*19)
  const u=z*29+2.42*y+.085*wear,v=y*26+1.62*sin(7*z)+.072*wear
  const q=(u+.5*(floor(v)&1)+20)%1-.5
  const rim=v-floor(v)-.31-1.39*q*q
  const exposed=clamp(.53+.24*wear+.23*cos(19*z+5*y))
  // The rider's boot cuts a smooth diagonal across the scaled flank.
  const boot=disk(z,y,.439+.76*(y-.39),.384,.066,.115)*clamp((abs(.5-x)-.24)*16)
  tone+=field*(scales(u,v)*(1-boot)-18*boot)
  white+=band(rim-.135,.131)*field*(1-boot)*exposed*(lower?.76:.57)
  white+=clamp((wear-1.23)*2.6)*field*.44
  if(z<.23)tone+=line(y-.18-.54*z-.022*cos(37*z),.012)
 }
 // Two worn ridges roll out of the mouth and around the cheek. Trace
 // the continuous lip before the individual bosses at the jaw hinge.
 const cheek=z-.799,chin=y-(lower?.522:.558)
 const side=clamp((abs(x-.5)-.076)*14)
 if(z>.64&&z<.968&&y>.344&&y<.779){
  const w=clamp((.968-z)*16)*side
  const lip=cheek<0?hypot(cheek,chin)-.091:chin<-.069?-.087-chin:chin-.092-.79*cheek
  tone+=w*(line(lip,.009)+line(lip-.024,.009)+line(lip-.037,.006))
  if(cheek<.065)white=max(white,w*band(lip-.012,.011)*clamp(.84+.16*wear))
 }
 if(z>.55&&z<.792&&y>.38&&y<.74){
  const w=clamp((z-.55)*18)*clamp((.792-z)*33)*clamp((y-.38)*14)*clamp((.74-y)*13)*side
  const u=z-.72,v=y-(lower?.595:.634)
  // Fine flutes are swept down the cheek beneath the brow.
  const d=hypot(u,v)
  const a=clamp((-u+.35*v)*31)*clamp((d-.043)*54)
  const ribs=d+.016*sin(v*28)+wear*.002
  for(let i=0;i<4;i++)tone+=w*a*line(ribs-.061-.02*i,.008)
  white=max(white,w*a*band(ribs-.108,.009)*.48)
 }
 if(z>.52&&z<.76&&y>.27&&y<.68){
  // Three rows of curled bosses and the swept cords at the jaw.
  for(let j=0;j<3;j++){
   const u=z-.59-.044*j,v=y-.36-.061*j
   tone+=curl(u,v,.02,.025,.048,1.8)
   if(v>0&&v<.21)tone+=line(u+.01+v*.35+.019*sin(v*24),.007)
  }
 }
 if(face){
  const u=z-.722,v=y-(lower?.59:.63)
  tone+=side*(ring(u,v,0,0,.046)+ring(u,v,0,0,.026)-disk(u,v,0,0,.022)*67+disk(u,v,-.008,.011,.007)*57)
  if(z>.84){
   const h=y-(lower?.799:.848)
   tone+=ring(z,h,.912,0,.032,.008)-disk(z,h,.919,.003,.021,.014)*59
   tone+=line(h+.044-.44*(z-.912),.008)
  }
  if(u>.03){
   const t=v-.87*u
   tone+=line(t+.095,.01)+line(t+.121,.008)+line(t-.032,.006)
  }
  tone+=curl(u,v,-.07,.046,.042,1.0)
 }
 if(z>.67&&z<.896&&y>.275&&y<.435){
  for(let j=0;j<3;j++)tone+=curl(z,y,.731+.059*j,.354-.015*sin(1.9*j),.034,1.7)
 }
 // The waist-eave rider retains a pale head and upper coat. Darker
 // fragments remain on the torso. The upper rider retains a pale cap.
 if(z>.215&&z<.63&&y>.51){
  const shoulder=.67-.1*abs(z-.39)+.027*wear
  const crown=clamp((y-.891+.015*wear)*70)
  white=lower?clamp((y-shoulder)*40):max(crown,clamp((y-.71+wear*.04)*28)*clamp((.814-y)*28))
  if(z>.515&&y>.66)white*=clamp((.627-z)*23)
  if(y>.79){
   const t=abs(x-.5)
   // Headband, the worn edge over the forehead and a recessed eye.
   tone+=line(y-.908+.12*(z-.40),.009)+line(y-.93+.12*(z-.40),.006)
   tone+=ring(z,y,.411,.866,.017,.006)*side
   const eyeY=lower?.868:.875
   tone-=disk(z,y,.484,eyeY,.015,.011)*58*clamp((t-.048)*36)
   tone+=line(y-eyeY-.018+.23*(z-.47),.005)*clamp((z-.442)*35)
   tone-=disk(z,y,.418+.27*(.856-y)+.004*wear,.852,.013,.035)*clamp((t-.127)*40)*57
   if(z>.441){
    const a=clamp((z-.441)*35)
    tone+=a*(line(y-.862-.145*t,.008)-disk(t,y,.079,.84,.049,.013)*89)
    tone+=a*line(y-.795+.15*t,.007)
   }
   tone+=curl(z,y,.35,.846,.023,.5)
  }
  if(y>.54&&y<.725)tone+=line(y-.594-.25*abs(z-.36),.012)
 }
 if(lower){
  white=max(white,clamp((.154-z)*23)*clamp((y-.36+wear*.035)*27))
  white=max(white,clamp((.167-y+.025*wear)*17)*clamp((z-.479)*24))
  white=max(white,disk(z,y,.466+.53*(y-.224)+.018*wear,.224,.041,.073)*clamp(.77+wear))
  white=max(white,disk(z,y,.548+.022*wear,.197,.029,.054)*clamp(.68+wear))
  white=max(white,disk(z,y,.559+.02*wear,.528,.044,.045)*clamp(.84+wear))
  white=max(white,disk(z,y,.514+.021*wear,.709,.086,.042)*clamp(.92+.67*wear))
 }
 if(y<.25)tone-=5
 return [tone,white]
}
function guardian(x,y,z,wear){
 let tone=0
 const u=abs(x-.5)
 if(y>.65){
  if(z>.50){
   tone+=line(y-.819-.148*u,.01)
   tone-=72*disk(u,y,.081,.799,.042,.013)
   tone+=line(y-.718+.32*u,.012)*clamp((.15-u)*48)
   tone+=line(y-.749+.29*u,.009)*clamp((.16-u)*40)
  }
  tone+=line(y-.871-.023*cos(x*10),.009)
  if(y>.87)tone+=line(y-.902+.067*u,.011)
 }else if(y>.27){
  if(u>.207)tone+=line(y-.567+.21*u,.012)+line(y-.595+.21*u,.01)
  if(y>.394&&y<.59){
   const d=hypot(((x+.02)*18)%1-.5,(y*27)%1-.5)
   tone+=20*band(d,.24)-23*band(d-.24,.105)
  }
  if(z>.55){
   tone+=ring(x,y,.5,.523,.102,.009)+ring(x,y,.5,.523,.058,.008)
   tone+=line(y-.389-.44*u,.008)*clamp((.23-u)*40)
   if(y<.38)tone+=ring(u,y,.069,.343,.036,.008)+line(y-.314,.01)
  }
 }else{
  if(u<.165&&z>.48){
   tone+=line(y-.126-2.4*u*u,.008)+line(y-.172-1.9*u*u,.008)
  }else if(y>.07&&y<.191)tone+=scales(x*23,30*y+.5*cos(x*10))
  tone+=line(y-.071,.009)
 }
 return [tone,clamp((wear-1.65)*1.4)*.54]
}
function sleeve(x,y,z){
 let tone=0
 // Relief on the side of the corner-beam cap. The bottom edge is a
 // continuous scroll band. The eyebrow and mouth have parallel lips.
 if(z<.26){
  tone+=line(z-.058,.011)+line(z-.076,.007)
  if(y>.13&&y<.398)tone+=curl(z,y,.142,.277,.078,.3)
 }
 if(z>.12&&z<.58){
  const r=hypot(z-.351,y-.49)
  if(y<.48)for(let j=0;j<4;j++)tone+=line(r-.134-j*.039,.01)
  tone+=curl(z,y,.411,.379,.069,2.2)
 }
 const eye=hypot(z-.624,(y-.714)*.71)
 if(z>.42&&z<.78){
  tone+=line(eye-.085,.01)+line(eye-.036,.007)
  if(y>.725)tone+=line(eye-.112,.01)
  tone-=disk(z,y,.63,.714,.027,.035)*30
 }
 if(z>.509){
  const lip=y-.556-.669*(z-.586)+.037*cos(20*z)
  tone+=line(lip,.014)+line(lip+.05,.009)
  for(let j=0;j<4;j++)tone+=curl(z,y,.563+.084*j,.443+.079*j,.042,.66)
 }
 const edge=y-.038-.858*z*z
 if(edge<.15&&edge>-.025){
  tone+=line(edge-.065,.012)
  if(abs(x-.5)<.29)tone+=scales(x*13,32*z)
 }
 return [tone,0]
}
export function decorate(kind,n,x,y,z,wear){
 if(kind==='dragon')return dragon(n,x,y,z,wear)
 if(kind==='mask')return sleeve(x,y,z)
 if(kind.startsWith('lead'))return guardian(x,y,z,wear)
 if(kind==='broken')return [0,clamp((wear-1.3)*2)]
 let tone=0
 if(y<.65){
  tone+=scales(16*z-4*y,17*y+4*z)*.62*clamp((.52-y)*10)
  tone+=line(y-.483+.11*(z-.61),.013)+line(y-.517+.11*(z-.61),.009)
 }else{
  tone+=curl(z,y,.701,.764,.093,1.7)
  tone+=line(y-.861-.071*sin(16*z),.01)
  if(z>.73)tone+=line(y-.766+.114*(z-.78),.013)
 }
 const white=n===14?clamp((.286-y+.04*wear)*28)*clamp((z-.607)*21):0
 return [tone,white]
}
