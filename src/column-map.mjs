// Old red paint on the east jamb column and the corner strut. Sources and licences
// in assets/field/sources.tsv, full14 and full8 (CC BY-SA 4.0).
import fs from 'node:fs'
import jpeg from 'jpeg-js'
const W=384,H=1024,base=process.argv[2]||'scratch/sources'
function source(id){
  return jpeg.decode(fs.readFileSync(base+'/full'+id+'.jpg'),{useTArray:true,maxMemoryUsageInMB:1600})
}
function sample(im,x,y,k){
  const i=(Math.floor(x)+Math.floor(y)*im.width)*4+k, a=x%1,b=y%1,d=im.width*4
  return ((1-a)*im.data[i]+a*im.data[i+4])*(1-b)+b*((1-a)*im.data[i+d]+a*im.data[i+d+4])
}
function strip(im,x0,y0,x1,y1,r){
  const w=r*2,h=y1-y0,data=new Float32Array(w*h*3),means=new Float32Array(w*3)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<3;k++){
    const v=sample(im,x0+(x1-x0)*y/h+x-r,y+y0,k)
    data[(x+y*w)*3+k]=v; means[x*3+k]+=v/h
  }
  // Remove cylindrical illumination while keeping the pale exposed patches.
  const avg=[0,1,2].map(k=>means.reduce((s,v,i)=>s+(i%3===k?v/w:0),0))
  return (u,v)=>{
    const x=Math.round(u*(w-1)),y=Math.floor(v*(h-1)),i=3*(x+w*y)
    const light=(data[i]-means[x*3])*.48+(data[i+1]-means[x*3+1])*.37+(data[i+2]-means[x*3+2])*.15
    return [0,1,2].map(k=>{
      const residual=data[i+k]-means[x*3+k]
      return (light*.6+residual*.65)*Math.min(1.32,176/avg[0])
    })
  }
}
const a=source(14),b=source(8)
const strips=[
  strip(a,2766,1994,2783,2404,18),
  strip(b,4030,2452,4028,2874,28),
  strip(b,930,2192,916,3001,19),
  strip(b,4858,853,4878,1650,16)
]
const data=Buffer.alloc(W*H*4,255),tau=Math.PI*2
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W,v=y/H, out=[0,0,0];let weight=0
  for(let j=-1;j<=1;j++){
    const i=Math.round(12*u)+j,k=(i+12)%12
    const f=(u*12-i)*.405+.5+.048*Math.sin(v*tau*2+k)
    if(f<=0||f>=1)continue
    const pick=[0,1,0,2,3,1,2,0,3,1,3,2][k]
    // Warp each resample slightly. A circuit of the atlas spans the entire
    // height of the longer source strips and two of the shorter ones.
    const s=strips[pick],t=((k%3===2?-1:1)*v*(pick<2?2:1)+k*.413+3
      +.031*Math.sin(tau*v+k)+.023*Math.sin(tau*3*v-k))%1,
      p=s(k%2?f:1-f,t),q=s(k%2?f:1-f,(t+.51)%1),alpha=Math.sin(Math.PI*t)**2,w=Math.sin(Math.PI*f)**3
    weight+=w
    for(let c=0;c<3;c++)out[c]+=(alpha*p[c]+(1-alpha)*q[c])*w
  }
  const grain=1.6*Math.sin(tau*(u*137+Math.sin(tau*v*8)*.12))+.96*Math.sin(tau*(u*91+v*3))
  const split=Math.max(0,Math.sin(tau*(47*u+.05*Math.sin(tau*v*2)+.024*Math.sin(tau*v*19)+.08*Math.sin(tau*27*u))))**38
  const checking=split* Math.max(0,Math.sin(tau*(17*u+5*v+.26*Math.sin(tau*4*v))))**3
  // The exposed outer column heads in full9 are considerably paler.
  // Preserve the grain and vary the inferred boundary of the worn finish.
  const relief=out[0]/weight
  const edge=.052+.011*Math.sin(tau*3*u)+.004*Math.cos(tau*13*u)+.00065*relief
  const rub=Math.max(0,Math.min(1,(edge-v)*73+.43))
  for(let c=0;c<3;c++){
    const wood=[168,86,65][c]+[50,94,56][c]*rub
    const detail=out[c]/weight*1.13+grain-15*checking+1.5*Math.cos(tau*(27*u+.15*Math.sin(2*tau*v)))+1.6*Math.sin(tau*(8*u-3*v))
    data[4*(x+W*y)+c]=Math.min(255,Math.max(0,Math.round(wood+detail)))
  }
}
fs.writeFileSync('assets/field/column.jpg',jpeg.encode({width:W,height:H,data},94).data)
