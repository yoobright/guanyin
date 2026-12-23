import * as T from 'three'
import {stations} from './earthen.mjs'

// Group behind the smaller animals. Profile stations are local to the saddle.
// Positive Z runs toward the eaves. The lateral relief, especially the hidden
// jaw, legs and the rider's back, interpolates the two southern camera views.
export function dragon(high){
 const g=new T.Group(),P=[],C=[],F=[]
 const vector=(...args)=>new T.Vector3(...args)
 function add(p,t){
  P.push(...p.toArray());C.push(t,t,t);return P.length/3-1
 }
 function sweep(rows,color=.9,n=9){
  rows=stations(rows.map(([x,y,z,r,d=r,c=1])=>[x,y,z,r,d,c]),3)
  n=Math.max(n,14)
  let prev,x=vector(1,0,0)
  const path=rows.map(([x,y,z])=>vector(x,y,z))
  for(let j=0;j<path.length;j++){
   const [,,,r,s=r]=rows[j],p=path[j],ring=[]
   const tangent=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize()
   if(Math.abs(x.dot(tangent))>.96)x=vector(0,1,0)
   const y=x.clone().cross(tangent).normalize()
   x=tangent.clone().cross(y).normalize()
   for(let i=0;i<n;i++){
    const angle=i/n*Math.PI*2
    ring.push(add(p.clone().addScaledVector(x,r*Math.sin(angle)).addScaledVector(y,s*Math.cos(angle)),color))
   }
   if(!j||j===path.length-1){
    const k=add(p,color*.95)
    for(let i=0;i<n;i++){
     const a=ring[i],b=ring[(i+1)%n]
     if(!j)F.push(k,b,a);else F.push(k,a,b)
    }
   }
   if(prev)for(let i=0;i<n;i++){
    const a=prev[i],b=prev[(i+1)%n],c=ring[i],d=ring[(i+1)%n]
    F.push(a,b,c,c,b,d)
   }
   prev=ring
  }
 }
 function lump(x,y,z,w,h,d,c=.98,n=9){
  sweep([[-.99,.14],[-.71,.704],[0,1],[.71,.704],[.99,.14]].map(([a,b])=>[x,y+h*a,z,w*b,d*b]),c,n)
 }
 // Low, haunched torso and upward-turning neck. The jaw is open through
 // the head and has an independent tongue and raised lip on both sides.
 sweep([[0,.22,-.51,.108,.159],[0,.208,-.448,.168,.202],[0,.211,-.273,.175,.196],
        [0,.219,-.112,.161,.158],[0,.25,.018,.178,.21],[0,.33,.119,.174,.216],
        [0,.459,.19,.172,.18],[0,.539,.232,.15,.155],[0,.58,.27,.122,.132]],.88,14)
 sweep([[0,.327,-.421,.057],[0,.42,-.448,.043],[0,.485,-.475,.045],[0,.512,-.503,.019]],.94)
 sweep([[0,.466,.186,.152,.109],[0,.552,.245,.164,.118],[0,.586,.315,.131,.101],
        [0,.643,.406,.095,.061],[0,.716,.504,.095,.067],[0,.764,.549,.09,.065],[0,.78,.578,.054,.042],[0,.779,.594,.019,.017]],.97,14)
 sweep([[0,.339,.182,.129,.112],[0,.321,.266,.147,.088],[0,.322,.349,.123,.067],
        [0,.344,.426,.106,.052],[0,.382,.467,.089,.051],[0,.405,.491,.054,.036],[0,.426,.497,.03,.018]],.86,12)
 sweep([[0,.389,.25,.097,.064],[0,.38,.338,.079,.031],[0,.388,.409,.052,.022],[0,.411,.443,.022]],.56)
 sweep([[0,.391,.165,.083,.06],[0,.466,.21,.09,.061],[0,.521,.257,.09,.062]],.38)
 for(let k of [-1,1]){
  const strip=(list,c=.91,n=8)=>sweep(list.map(([x,...tail])=>[k*x,...tail]),c,n)
  // Hind legs, forelegs and paws
  lump(.118*k,.219,-.369,.089,.149,.136,.9)
  strip([[.169,.26,-.308,.067],[.161,.183,-.213,.065],[.156,.109,-.304,.05],
         [.157,.05,-.339,.054],[.146,.038,-.255,.049,.041],[.148,.039,-.206,.038,.036]])
  strip([[.131,.286,.066,.078],[.16,.201,.005,.067],[.167,.133,.055,.054],
         [.175,.057,.119,.045],[.166,.038,.171,.057,.039],[.17,.037,.209,.046,.036]])
  // Layered cheeks, eyes, brows, curled ears, nostrils
  lump(k*.138,.522,.207,.073,.108,.119,.85)
  lump(k*.162,.57,.281,.055,.052,.053,.42)
  lump(k*.201,.57,.285,.031,.033,.034,1)
  lump(k*.223,.57,.291,.012,.016,.017,.19,7)
  strip([[.101,.597,.353,.019],[.132,.618,.314,.038],[.176,.633,.244,.045],
         [.169,.612,.175,.032],[.16,.628,.113,.03],[.137,.654,.098,.012]],.99)
  strip([[.099,.577,.201,.029],[.127,.635,.152,.046],[.145,.659,.08,.033],[.143,.686,.04,.009]])
  lump(k*.073,.758,.5,.053,.053,.062,1)
  strip([[.075,.732,.505,.019],[.11,.778,.516,.032],[.095,.81,.523,.015]],.81)
  // Recurved fangs and the small tips on the upper edge of the snout.
  strip([[.064,.365,.441,.029],[.063,.437,.469,.026],[.062,.489,.44,.009]],.79)
  strip([[.058,.649,.364,.031],[.061,.708,.354,.026],[.058,.736,.33,.007]],.95)
  lump(k*.096,.779,.509,.026,.013,.033,.36)
  strip([[.074,.69,.56,.019],[.098,.633,.462,.02],[.118,.57,.375,.021],
         [.124,.47,.292,.033],[.127,.415,.317,.033],[.122,.38,.37,.025],[.086,.405,.45,.018]],.99)
  for(let j=0;j<3;j++){
   let a=j*.066
   strip([[.121,.48-a,.2-a,.032],[.175,.429-a*.91,.206-a,.031],
          [.19,.363-a*.8,.169-a,.033],[.175,.343-a*.73,.11-a,.026],[.158,.367-a*.75,.074-a,.014]],.98)
  }
  for(let j=0;j<3;j++){
   const z=.338+.06*j,y=.545+j*.056
   strip([[.070,y+.036,z-.008,.026],[.072,y-.017,z,.02],[.069,y-(j===2?.074:.052),z-.018,.006]],1,6)
  }
  // Rider's legs straddling the back
  strip([[.051,.43,-.178,.061],[.122,.411,-.132,.059],[.177,.384,-.06,.055],
         [.189,.32,-.136,.042],[.193,.29,-.145,.039],[.198,.281,-.088,.029]],.78)
 }
 // The pale surface on the lower rider is also visible in the oblique view.
 const lift=high?0:.051
 const coat=high?.82:1.0
 sweep([[0,.344,-.216,.108,.105],[0,.45,-.181,.092,.094],[0,.572,-.136,.074,.085],
        [0,.662+lift,-.112,.103,.083],[0,.704+lift,-.109,.067,.064],[0,.74+lift,-.104,.048,.049]],coat,12)
 for(let k of [-1,1]){
  let q=k*.085
  const hand=k>0&&high?[q,.547,-.249]:[q*.46,.661+lift,.113]
  sweep([[q*.75,.675+lift,-.124,.042],[q*1.21,.638+lift,-.11,.051],
   [q*1.47,.587+lift,k>0&&high?-.213:-.038,.037],[...hand,.026]],coat)
  lump(...hand,.031,.031,.035,coat)
 }
 sweep([[0,.64+lift,.093,.011],[0,.591,.121,.011],[0,.585,.166,.011]],.57,6)
 // The rider has a projecting forehead, a narrow chin and a turned face.
 sweep([[0,.707+lift,-.044,.034,.047],[0,.733+lift,-.062,.063,.081],
   [0,.79+lift,-.087,.082,.094],[0,.832+lift,-.087,.071,.08],
   [0,.865+lift,-.093,.035,.046]],coat,12)
 lump(0,.778+lift,.008,.025,.028,.026,coat)
 for(let k of [-1,1]){
  lump(k*.077,.782+lift,-.099,.017,.031,.022,coat)
  lump(k*.035,.793+lift,.001,.02,.01,.013,.34)
  sweep([[k*.083,.787+lift,-.015,.012],[k*.044,.815+lift,.004,.017],[0,.811+lift,.013,.012]],coat)
 }
 sweep([[0,.826+lift,-.082,.097,.119],[0,.846+lift,-.087,.105,.118],[0,.86+lift,-.089,.083,.085],
       [0,.879+lift,-.098,.058,.056],[0,.905+lift,-.099,.018,.018]],coat,12)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(P,3))
 geom.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geom.setIndex(F);geom.computeVertexNormals()
 g.add(new T.Mesh(geom,new T.MeshStandardMaterial()))
 return g
}
