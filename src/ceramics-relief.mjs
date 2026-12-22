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
  const u=z*18+1.62*y,v=y*16+1.22*sin(7*z)
  const q=(u+.5*(floor(v)&1)+20)%1-.5
  const rim=v-floor(v)-.31-1.39*q*q
  const exposed=clamp(.53+.24*wear+.23*cos(19*z+5*y))
  tone+=field*scales(u,v)
  white+=band(rim-.135,.131)*field*exposed*(lower?.95:.69)
  white+=clamp((wear-1.23)*2.6)*field*.44
  if(z<.23)tone+=line(y-.18-.54*z-.022*cos(37*z),.012)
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
  tone+=ring(u,v,0,0,.041)+ring(u,v,0,0,.022)-disk(u,v,.002,.003,.014)*51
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
  tone+=line(y-.911,.011)
  if(y>.805)tone-=disk(z,y,.439,.867,.019,.012)*47
  if(y>.54&&y<.725)tone+=line(y-.594-.25*abs(z-.36),.012)
 }
 if(lower){
  white=max(white,clamp((.154-z)*23)*clamp((y-.36+wear*.035)*27))
  white=max(white,clamp((.167-y+.025*wear)*17)*clamp((z-.479)*24))
  white=max(white,disk(z,y,.372+.02*wear,.226,.065,.081)*clamp(1+wear))
 }
 if(y<.25)tone-=5
 return [tone,white]
}
function guardian(x,y,z,wear){
 let tone=0
 const u=abs(x-.5)
 if(y>.65){
  if(z>.50){
   tone+=line(y-.815-.148*u,.007)
   tone-=48*disk(u,y,.081,.799,.042,.011)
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
