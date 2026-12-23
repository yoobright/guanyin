// Three eave-end impressions. Source "独乐寺观音阁“观音之阁”匾.jpg"
// by Patrick20242023 (Wikimedia Commons, CC BY 4.0). Run from project root:
// node src/tile-map.mjs [directory containing full9.jpg and full8.jpg]
import fs from 'node:fs'
import jpeg from 'jpeg-js'

const dir = process.argv[2] || 'scratch/sources'
const file = ['full9', 'original9', '9'].map(s => dir + '/' + s + '.jpg').find(p => fs.existsSync(p))
if (!file) throw Error('Missing full9.jpg in ' + dir)
const im = jpeg.decode(fs.readFileSync(file), { useTArray: true })
if (im.width !== 1702 || im.height !== 1276) throw Error('Expected original 1702×1276 photo')

// Fitted ellipse of the stamp in pixels, local luminance and RMS contrast.
// The broken ninth end and the overexposed ones to its left are excluded.
const ends = [
  [773.68, 13.44, 14.71, 12.85, 230, 22],
  [984.71, 19.29, 15.15, 13.53, 203, 36],
  [1093.0, 22.64, 13.93, 14.12, 207, 38],
  [1203.23, 21.05, 14.48, 13.15, 216, 28],
  [1305.84, 21.61, 14.29, 13.56, 199, 33],
  [1413.86, 19.40, 15.91, 14.63, 212, 34],
  [1522.44, 19.54, 14.82, 13.68, 205, 34],
  [1628.0, 20.05, 14.74, 14.04, 203, 33]
]
// Separate the two stamp families before alignment. The last two slots
// share a design but preserve different worn areas and rotations.
// [end, dx, dy, degrees, scale, contribution]
const stamps = [
  [[7,0,0,0,1,1], [1,-.077,-.042,8.67,.995,1], [4,-.213,0,2.65,.989,.85], [6,.205,-.311,13.07,.984,.87]],
  [[5,0,0,0,1,1.1], [2,-1.057,-.65,9.46,1.067,1.2], [3,-.145,-.414,10.46,.983,.53], [0,.048,-.331,-2.07,.977,.29]],
  [[3,0,0,0,1,1.3], [0,.176,.018,-11.52,.995,.81], [2,-.988,-.210,-1.50,1.081,.45], [5,.234,.42,-10.53,1.017,.39]]
]
const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi,v))
const lerp = (a,b,t) => a+(b-a)*t
const kernel = x => {
  const u = x*Math.PI
  return Math.abs(u) < 1e-7 ? 1 : 3*Math.sin(u)*Math.sin(u/3)/(u*u)
}
// Lanczos resampling across each aligned footprint, with sky rejected
// prior to filtering so it cannot bleed into the outer ring.
function sample(x,y,skipSky=true) {
  let value=0, den=0
  for(let j=Math.floor(y)-2;j<=Math.floor(y)+3;j++) {
    if (j<0) continue
    const wy=kernel(y-j)
    for(let i=Math.floor(x)-2;i<=Math.floor(x)+3;i++) {
      const k=(j*im.width+i)*4
      const r=im.data[k], g=im.data[k+1], b=im.data[k+2]
      if (skipSky&&b>r+4) continue
      const w=wy*kernel(x-i)
      value+=w*(.31*r+.58*g+.11*b)
      den+=w
    }
  }
  return den>.7 ? clamp(value/den,60,258) : NaN
}
const size=96, radius=44, width=3*size, height=4*size
const data=Buffer.alloc(width*height*4,255)
for (let tile=0;tile<3;tile++) {
  const tone=new Float32Array(size*size)
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const u=(i+.5-size/2)/radius, v=(j+.5-size/2)/radius
    const r=Math.hypot(u,v)
    let total=0, weight=0
    for(const [key,dx,dy,theta,scale,mix] of stamps[tile]) {
      const [cx,cy,rx,ry,mean,rms]=ends[key]
      // Pad four pixels or more beyond the usable disc. Mirror the plain
      // clay rim if it continues past the top of the photograph.
      const f=scale/.56*(r>.924?(1.848-Math.min(r,1))/r:1)
      const a=theta*Math.PI/180
      const x=(u*Math.cos(a)-v*Math.sin(a))*rx*f
      const y=(v*Math.cos(a)+u*Math.sin(a))*ry*f
      const outer=clamp((r-.593)/.083)
      let value=sample(cx+dx+x,cy+dy+y)
      if ((cy+dy+y<1 || !Number.isFinite(value)) && r>.565)
        value=sample(cx+dx+x,cy+dy-y)
      if (!Number.isFinite(value)) continue
      const normalized=(value-mean)*33/rms
      const rim=clamp(value-(mean*.5+117),-45,34)
      const w=mix*lerp(1,key===stamps[tile][0][0]?1.7:.31,outer)
      total+=w*lerp(normalized,rim,outer)
      weight+=w
    }
    tone[j*size+i]=weight?total/weight:0
  }
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const r=Math.hypot(i+.5-size/2,j+.5-size/2)/radius
    const p=(j*width+i+tile*size)*4
    const t=tone[j*size+i]
    let smooth=0
    for(let b=-2;b<=2;b++) for(let a=-2;a<=2;a++)
      smooth+=tone[clamp(j+b,0,size-1)*size+clamp(i+a,0,size-1)]/25
    // Edge-limited local contrast compensates for blur after stacking.
    const sharp=clamp((t-smooth)*.78,-22,19)
    const l=159+t*1.21+sharp-9*clamp((r-.88)/.11)
    for(let c=0;c<3;c++) data[p+c]=Math.round(clamp(l+[8,2,-5][c],51,236))
  }
}
// The upper south elevation retains a row of six worn or patched faces,
// west of centre. Sample them individually, preserving the seams between
// the pale infill and the broken barrel rim. Pixels beyond the disc are
// padding for mipmaps, never the neighbouring sky or the pan tiles.
const south=jpeg.decode(fs.readFileSync(dir+'/full8.jpg'),{useTArray:true,maxMemoryUsageInMB:1024})
if(south.width!==5870||south.height!==3602)throw Error('Expected original 5870×3602 photo')
const patched=[[2510,418,15.6],[2575,418,16.2],[2639,419,16.3],[2703,420,16.5],[2768,420,16.6],[2832,420,16.4]]
for(const [k,[cx,cy,r]] of patched.entries()){
 const at=(x,y)=>{const j=4*(x+y*south.width);return .3*south.data[j]+.6*south.data[j+1]+.1*south.data[j+2]}
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const a=i+.5-size/2,b=j+.5-size/2,s=r/Math.max(radius,Math.hypot(a,b))
  const x=cx+s*a,y=cy+s*b,X=Math.floor(x),Y=Math.floor(y)
  const l=lerp(lerp(at(X,Y),at(X+1,Y),x-X),lerp(at(X,Y+1),at(X+1,Y+1),x-X),y-Y)
  const q=4*((1+Math.floor(k/3))*width*size+j*width+k%3*size+i)
  const light=clamp(156+1.04*(l-163),36,217)
  for(let c=0;c<3;c++)data[q+c]=Math.round(light+[3,2,1][c])
 }
}
// End grain, exposed by the square cut above and the round cut below,
// in the same photograph as the stamp impressions (full9). Six pairs
// occupy the bottom 48 px strips, independent of the nine ceramic cells.
const cuts=[[730,804,872,953,1031,1105],[731,804,871,956,1030,1102]]
for(let row=0;row<2;row++)for(let k=0;k<6;k++){
 const x=cuts[row][k],y=row?207:114
 for(let j=0;j<48;j++)for(let i=0;i<48;i++){
  const u=clamp((i-23.5)/20,-1,1),v=clamp((j-23.5)/20,-1,1)
  const r=row?16/Math.max(1,Math.hypot(u,v)):10
  const l=sample(x+u*r,y+v*r,false)
  const value=clamp(159+(l-(row?132:212))*.94,71,206)
  const q=4*((3*size+row*48+j)*width+k*48+i)
  for(let c=0;c<3;c++)data[q+c]=Math.round(value+[10,3,-8][c])
 }
}
fs.writeFileSync('assets/field/wadang.jpg', jpeg.encode({data,width,height},97).data)
