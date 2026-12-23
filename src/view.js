import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {readPack,materials} from './packs.js'
import {landscape} from './landscape.js'
const $=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)]
const v=(x,y,z)=>new T.Vector3(x,y,z),deg=Math.PI/180
const canvas=$('model'),body=document.body
let renderer,camera,model,controls,scene,shadow,sun,sky,fill
// Object-space mineral detail is shared by the two ceramic materials.
const mineral=new T.DataTexture(Uint8Array.from(atob(CLAY_GRAIN),c=>c.charCodeAt(0)),128,128,T.RedFormat)
mineral.wrapS=mineral.wrapT=T.RepeatWrapping
mineral.magFilter=T.LinearFilter
mineral.minFilter=T.LinearMipmapLinearFilter
mineral.generateMipmaps=true
mineral.needsUpdate=true
const detailStatus={},pieces=[],layers={},cuts=[new T.Plane(v(0,0,-1),.65)]
const names={base:'台基与月台',hall:'下层柱网',skirt:'下檐瓦作',mezzanine:'暗层与斜撑',gallery:'平座与勾栏',upper:'上层与铺作',roof:'屋架与歇山顶',statue:'观音与须弥坛'}
const modes={
 all:['全阁',24,7,39.85,[0,9.5,.7],37.5],
 front:['南立面',0,0,34.8,[0,10.7,0],33],
 east:['东立面',90,0,34.8,[0,10.7,1.95],37],
 back:['北立面',180,0,34.8,[0,10.7,0],34],
 west:['西立面',-90,0,34.8,[0,10.7,1.95],37],
 steps:['月台踏道',22,10,3.18,[0,.54,18.51],5.66],
 section:['正剖',0,4,35.6,[0,10.82,0],34],
 oblique:['斜剖',26,11,38,[0,10.3,0],37],
 well:['空井俯视',10,70,15.8,[0,10,-.5],19.8],
 joint:['上檐柱头',25,-14,3.16,[6.31,14.59,7.78],3.58],
 pillar:['檐柱',21,-4,6.81,[6.725,3.15,7.27],4.34],
 foot:['柱础',26,-6,1.56,[6.725,1.24,7.26],1.98],
 post:['撑柱',32,-9,2.24,[11.74,6.88,8.82],2.79],
 corner:['东南转角',42,-14,6.4,[10.36,14.56,7.66],7.7],
 lower:['下檐铺作',-8,-10,5.45,[6.39,5.83,7.94],8.46],
 infill:['栱眼壁',-6,-4,2.14,[8.17,5.48,7.19],4.33],
 sidejoint:['山面铺作',82,-6,5.31,[10.62,10.2,-.12],9.65],
 deck:['平座',21,1,5.07,[2.02,11.06,8.48],8.8],
 plaque:['觀音之閣',0,-27,3.96,[0,14.32,8.4],3.16],
 scroll:['具足圓成',0,-12,2.56,[0,5.38,8.07],3.84],
 inner:['普門香界',0,-7,1.96,[0,5.39,4.2],3.25],
 gate:['隔扇',-14,1,5.67,[4.15,2.96,7.15],6.47],
 top:['歇山顶',24,32,28.4,[0,18.21,.25],42.5],
 gable:['山花',86,6,7.31,[7.54,19.98,0],13.15],
 eastridge:['东正吻',-16,3,3.74,[7.52,21.9,0],3.91],
 ridge:['西正吻',16,3,3.74,[-7.52,21.9,0],3.91],
 pavilion:['脊心小亭',10,4,3.04,[0,21.99,0],3.77],
 beasts:['东南上檐',-22,-7,2.88,[12.32,17.17,9.33],5.62],
 westbeasts:['西南上檐',22,-7,2.88,[-12.32,17.17,9.33],5.62],
 skirtbeasts:['东南下檐',-28,5,2.36,[12.62,8.53,9.63],4.46],
 westskirt:['西南下檐',28,5,2.36,[-12.62,8.53,9.63],4.46],
 northeast:['东北上檐',-158,-6,2.88,[12.32,17.17,-9.33],5.62],
 northwest:['西北上檐',158,-6,2.88,[-12.32,17.17,-9.33],5.62],
 nelow:['东北下檐',-152,1,2.39,[12.62,8.52,-9.63],4.46],
 nwlow:['西北下檐',152,1,2.39,[-12.62,8.52,-9.63],4.46],
 mask:['套兽',-29,-6,.91,[13.66,16.417,10.68],1.17],
 rider:['垂兽',-37,3,1.55,[11.77,8.88,8.78],1.59],
 guardian:['甲士',-37,1,1.08,[13.333,8.593,10.343],.97],
 wadang:['上檐瓦当',2,-6,.83,[-.173,15.737,10.67],1.49],
 lowtiles:['下檐瓦当',-5,-9,.79,[.155,7.187,10.60],1.43],
 bell:['风铎',-31,-3,1.32,[12.89,15.63,9.91],2.09],
 deity:['全像',0,1,25.5,[0,8.34,-.65],12],
 face:['面部',9,-5,4.68,[0,15.82,-.69],3.6],
 lotus:['莲座',15,8,5.72,[0,2.19,.51],11.55],
 sanctum:['阁内仰望',19.65,-36.6,0,[0,12.2,-.8],0],
 canopy:['藻井',22,-39,0,[0,15.92,-1.04],0]
}
const menus={all:['all'],front:['front','east','back','west','steps'],section:['section','oblique','well'],joint:['joint','corner','lower','infill','deck','sidejoint','pillar','foot','post'],plaque:['plaque','scroll','inner','gate'],beasts:['beasts','westbeasts','northeast','northwest','skirtbeasts','westskirt','nelow','nwlow','mask','rider','guardian'],top:['top','gable','ridge','eastridge','pavilion','wadang','lowtiles','bell'],deity:['deity','face','lotus','sanctum','canopy']}
let active='all',family='all',clay=false,cut=false,spread=0,labels=false,spinning=false
let software=false,request=0,anim=null,dirty=true,lighting=true,prev=0,ortho=false
const settings={az:-35,el:42,cloud:18}
const level={base:0,hall:0,skirt:1,mezzanine:2,gallery:3,upper:4,roof:5,statue:0}
function queue(light=false){dirty=true;if(light===true)lighting=true;if(!request&&model)request=requestAnimationFrame(draw)}
function updateLight(){
 const {az,el,cloud}=settings,u=cloud/100
 sun.position.set(48*Math.sin(az*deg)*Math.cos(el*deg),10+48*Math.sin(el*deg),48*Math.cos(az*deg)*Math.cos(el*deg))
 sun.position.add(sun.target.position);sun.position.y-=10
 sun.color.set(el<24?0xffd7ab:0xffefd3)
 sun.intensity=(3.37-2.7*u)*(family==='section'?.8:1)
 // Diffuse daylight at the south opening and the upper doors. Preserve
 // self-shadowing under the arms, the lotus and the ceiling battens.
 const inside=!!interiorViews[active]
 sky.intensity=1.95+u*.92+(inside?1.08:cut?.78:0)
 if(inside)fill.position.set(-4,4,9)
 else fill.position.set(8,5,3)
 fill.intensity=.55+u*.3+(inside?1.48:cut?.5:0)
 shadow.material.opacity=.142*(1-u*.86)
 body.dataset.sky=el<24?'warm':u>.6?'cloud':'normal'
 $('orb').style.left=50+az/4+'%';$('orb').style.bottom=el+'%'
}
function prepare(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:new URLSearchParams(location.search).has('plate'),powerPreference:'high-performance'})
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 software=!!(ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
 renderer.localClippingEnabled=true
 renderer.setClearColor(0,0)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(26,1,.055,450)
 controls=new OrbitControls(camera,canvas)
 controls.enableDamping=!software;controls.dampingFactor=.13
 controls.rotateSpeed=.66;controls.zoomSpeed=1.06
 controls.minDistance=.56;controls.maxDistance=320
 controls.maxPolarAngle=2.91
 controls.screenSpacePanning=true;controls.zoomToCursor=true
 controls.addEventListener('change',()=>queue())
 controls.addEventListener('start',()=>{anim=null;setSpin(false)})
 sky=new T.HemisphereLight(0xfff9f0,0xf2d7c1,2.35)
 fill=new T.DirectionalLight(0xd3e7ff,.65);fill.position.set(8,5,3)
 sun=new T.DirectionalLight(0xfff2db,3.2)
 sun.castShadow=true;sun.target.position.set(0,10,0)
 sun.shadow.mapSize.setScalar(innerWidth>680?2048:1536)
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:25,bottom:-24,near:.4,far:100})
 sun.shadow.normalBias=.037;sun.shadow.bias=-.00024
 scene.add(sky,fill,sun,sun.target)
 shadow=new T.Mesh(new T.PlaneGeometry(112,112),new T.ShadowMaterial({color:0x594836,opacity:.2,transparent:true,depthWrite:false}))
 shadow.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 ground;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nground=position.xy;')
  s.fragmentShader='varying vec2 ground;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a*=1.0-smoothstep(11.8,22.,length(ground));\n#include <tonemapping_fragment>')
 }
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.012;shadow.receiveShadow=true
 scene.add(shadow)
 const sh=document.createElement('canvas');sh.width=sh.height=512
 let a=sh.getContext('2d');a.fillStyle='#3e291d';a.filter='blur(17px)';a.fillRect(78,84,356,275);a.fillRect(148,353,216,104)
 let tex=new T.CanvasTexture(sh)
 let contact=new T.Mesh(new T.PlaneGeometry(38,38),new T.MeshBasicMaterial({color:0x312414,map:tex,transparent:true,opacity:.36,depthWrite:false,side:T.FrontSide}))
 contact.rotation.x=-Math.PI/2;contact.position.z=2.53;contact.position.y=-.006;contact.name='contact';scene.add(contact)
}
function setSpin(on){spinning=on;$('spin').setAttribute('aria-pressed',on);queue()}
function currentSpan(){return camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:controls.getDistance()*2*Math.tan(camera.fov*deg/2)}
// Inside the pavilion the camera must stay on the same side of the
// balustrade at every aspect ratio. Change the lens, not the viewpoint.
const interiorViews={sanctum:[5.366,77,91],canopy:[4.82,63,76]}
function viewSpan(h,width,ratio){
 const small=innerHeight>=601&&innerHeight<770?1+(770-innerHeight)*.00053:1
 return Math.max(h*small,width/ratio)
}
function framing(key,ratio){
 let [,,,height,,width]=modes[key]
 if(key==='lotus')width=Math.min(width,Math.max(7.2,ratio*9))
 const span=viewSpan(height,width,ratio)
 if(key==='deity'&&ratio<.78)return Math.max(span,32)
 return innerWidth<660&&ratio<1&&key!=='all'?Math.max(span,height*1.13):span
}
function resize(){
 const w=innerWidth,h=innerHeight
 landscape()
 if(!renderer)return
 const cover=$('poster')
 const size=39.85/viewSpan(39.85,37.5,w/h)
 cover.style.cssText='height:'+h*size+'px;width:'+h*size*1.6+'px;left:'+(w/2-h*size*.8)+'px;top:'+(h*(w<640?.476:.453)-h*size*.453)+'px;'
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(3900000/(w*h))))
 renderer.setSize(w,h,false)
 let old=camera.aspect
 if(!ortho&&interiorViews[active]){
  camera.fov=interiorViews[active][w<h?2:1]
 }else if(model&&old&&Math.abs(old-w/h)>.001&&modes[active]){
  const rel=framing(active,w/h)/framing(active,old)
  if(ortho)camera.zoom/=rel
  else camera.position.sub(controls.target).multiplyScalar(rel).add(controls.target)
 }
 camera.aspect=w/h
 if(camera.isOrthographicCamera){
  camera.right=camera.top*w/h;camera.left=-camera.right
 }
 camera.setViewOffset(w,h,0,Math.round(h*(w<640?.024:.047)),w,h)
 camera.updateProjectionMatrix();queue()
}
function changeCamera(flag){
 if(flag===ortho)return
 ortho=flag
 // Use a stable orthographic frustum even when a direct elevation link
 // opens before the perspective camera has moved away from its target.
 let span=flag?modes.front[3]:currentSpan(),ratio=innerWidth/innerHeight
 let next=flag?new T.OrthographicCamera(-span*ratio/2,span*ratio/2,span/2,-span/2,.05,500):new T.PerspectiveCamera(26,ratio,.045,450)
 let d=camera.position.clone().sub(controls.target).normalize()
 next.position.copy(controls.target).addScaledVector(d,flag?110:span/(2*Math.tan(13*deg)))
 next.lookAt(controls.target)
 camera=next;controls.object=camera;controls.update()
 resize()
}
function select(key,instant=false,history=true){
 if(!modes[key])key='all'
 const enter=interiorViews[key],leave=interiorViews[active]
 active=key
 family=Object.keys(menus).find(m=>menus[m].includes(key))
 body.dataset.family=family
 body.classList.toggle('step-view',active==='steps')
 const [,az,el,,t]=modes[key]
 const ratio=innerWidth/innerHeight,span=framing(key,ratio)
 setSpin(false)
 if(history)try{window.history.replaceState(null,'',key==='all'?location.pathname+location.search:'#'+key)}catch{}
 for(let [name,obj] of Object.entries(layers)){
  obj.visible=family==='deity'&&!enter?name==='statue':active==='well'?!['roof','upper'].includes(name):true
 }
 cut=(family==='section'&&key!=='well')||key==='inner'
 cuts[0].constant=key==='inner'?5.4:.7
 $('offset').value=cuts[0].constant
 spread=0;$('spread').value=0
 if(key==='all'){clay=false;labels=false}
 setLayer()
 $$('#nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===family))
 $('options').replaceChildren()
 for(let id of menus[family]){
  let b=document.createElement('button');b.textContent=modes[id][0];b.setAttribute('aria-pressed',id===active)
  b.onclick=()=>select(id);$('options').appendChild(b)
 }
 $('options').hidden=menus[family].length<2
 $('active').textContent=modes[active][0]
 if(!model)return
 if(family==='beasts')requestDetail('ornaments')
 if(family==='joint')requestDetail('wood')
 changeCamera(family==='front'&&active!=='steps')
 if(!ortho){
  camera.fov=enter?enter[ratio<1?2:1]:26
  camera.updateProjectionMatrix()
 }
 let goal=v(...t),dir=new T.Spherical(ortho?110:enter?enter[0]:span/(2*Math.tan(camera.fov*deg/2)),(90-el)*deg,az*deg)
 if(ortho){camera.zoom=(camera.top-camera.bottom)/span;camera.updateProjectionMatrix()}
 const start=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
 while(dir.theta-start.theta>Math.PI)dir.theta-=Math.PI*2
 while(dir.theta-start.theta< -Math.PI)dir.theta+=Math.PI*2
 anim={start,goal,dir,p:controls.target.clone(),when:performance.now(),duration:instant||enter||leave||software||matchMedia('(prefers-reduced-motion: reduce)').matches?0:760}
 queue()
}
let lastShadows=''
function setLayer(){
 $('restore').hidden=!clay
 $('cut').setAttribute('aria-pressed',cut);$('clay').setAttribute('aria-pressed',clay)
 $('labels').setAttribute('aria-pressed',labels);$('offsetBox').hidden=!cut
 $('spreadVal').textContent=spread+'%'
 $('offsetVal').textContent=cuts[0].constant.toFixed(1)+' m'
 $$('#parts input').forEach(x=>x.checked=layers[x.value].visible)
 for(let [key,obj] of Object.entries(layers))obj.position.y=level[key]*spread*.028
 for(let obj of pieces){
  obj.userData.original.userData.ambient.value=(cut||family==='deity'||active==='well'||spread>0||!layers.hall.visible||!layers.upper.visible||!layers.roof.visible)?1:0
  obj.material=clay?obj.userData.clay:obj.userData.original
  const clip=cut&&obj.userData.layer!=='statue'
  if(!!obj.material.clippingPlanes?.length!==clip){obj.material.clippingPlanes=clip?cuts:null;obj.material.clipShadows=clip;obj.material.needsUpdate=true}
 }
 if(scene){
  scene.getObjectByName('contact').visible=layers.base?.visible&&!cut
  shadow.visible=layers.base?.visible
 }
 const signature=[family==='section',!!interiorViews[active],cut,cuts[0].constant,spread,clay,Object.values(layers).map(x=>+x.visible).join('')].join('/')
 updateLabels();queue(lastShadows!==signature)
 lastShadows=signature
}
// A fixed whole-building shadow map resolves only a few texels on a
// round tile. Concentrate it on the visible ornament in close-up views.
let shadowView=''
function focusSun(){
 const radius={face:5,lotus:7,gate:10,lower:11,infill:6,deck:11,sidejoint:11,steps:7,gable:14,bell:3}[active]
 const preset=(radius||family==='beasts'||['wadang','lowtiles','ridge','eastridge','pavilion'].includes(active))&&currentSpan()<(radius||6)&&controls.target.distanceTo(v(...modes[active][4]))<1.6?active:''
 if(shadowView===preset)return
 shadowView=preset
 const cam=sun.shadow.camera,r=preset?radius||3:24
 sun.target.position.copy(preset?v(...modes[preset][4]):v(0,10,0))
 Object.assign(cam,{left:-r,right:r,top:r,bottom:-r})
 cam.updateProjectionMatrix()
 sun.shadow.normalBias=preset?r*.00155:.037
 sun.shadow.bias=preset?-r*.000013:-.00024
 lighting=true
}
function draw(time){
 request=0
 if(!dirty&&!spinning&&!anim)return
 dirty=false
 if(anim){
  let {start,goal,dir,p,when,duration}=anim
  let q=duration?Math.min(1,Math.max(0,(time-when)/duration)):1,t=q<.5?4*q*q*q:1-((-2*q+2)**3)/2
  controls.target.copy(p).lerp(goal,t)
  camera.position.setFromSphericalCoords(start.radius+(dir.radius-start.radius)*t,start.phi+(dir.phi-start.phi)*t,start.theta+(dir.theta-start.theta)*t).add(controls.target)
  if(q===1)anim=null
 }
 if(spinning&&!anim)camera.position.sub(controls.target).applyAxisAngle(v(0,1,0),Math.min(.1,(time-prev)/1000)*.17).add(controls.target)
 prev=time
 controls.update()
 if(!anim)focusSun()
 if(lighting){
  updateLight();lighting=false;renderer.shadowMap.needsUpdate=true
 }
 if(!anim)updateDetail()
 renderer.render(scene,camera)
 const unit=innerHeight/currentSpan()
 const length=[.05,.1,.2,.5,1,2,5,10,20,50].filter(n=>n*unit<103).pop()||.05
 $('ticks').style.width=length*unit+'px';$('meters').textContent=length+' m'
 $('needle').setAttribute('transform','rotate('+(controls.getAzimuthalAngle()/deg)+' 32 32)')
 positionLabels()
 if(anim||spinning||dirty)queue()
}
const features=[
 ['歇山顶','roof',7.4,21.97,0,'top',1],
 ['上檐铺作','upper',-6.34,14.45,7.98,'joint',-1],
 ['觀音之閣','upper',0,14.4,8.4,'plaque',1],
 ['角兽','roof',12.68,17.5,9.68,'beasts',1],
 ['平座','gallery',9.14,11,8.48,'deck',1],
 ['下檐铺作','hall',-6.85,6.46,8.46,'lower',-1],
 ['檐柱','hall',6.725,2.9,7.36,'pillar',1],
 ['月台踏道','base',.91,.51,18.45,'steps',1],
 ['十一面观音','statue',0,15.64,-.59,'deity',-1]
]
function updateLabels(){
 $('pins').replaceChildren()
 if(!labels)return
 features.forEach(([txt,layer,x,y,z,key,side])=>{
  if(!layers[layer]?.visible||layer==='statue'&&layers.upper.visible&&!cut||layer!=='statue'&&cut&&z>cuts[0].constant)return
  const b=document.createElement('button')
  b.className='pin '+(side===1?'right':'left')
  b.textContent=txt;b.point=v(x,y+layers[layer].position.y,z)
  b.onclick=()=>{labels=false;select(key)}
  $('pins').appendChild(b)
 })
}
function positionLabels(){
 for(let b of $('pins').children){
  let p=b.point.clone().project(camera)
  if(innerWidth<720){
   b.classList.toggle('left',p.x>0)
   b.classList.toggle('right',p.x<=0)
  }
  b.style.left=(p.x+1)*50+'%';b.style.top=(1-p.y)*50+'%'
  b.hidden=p.z>1||p.z< -1||Math.abs(p.x)>.885||Math.abs(p.y)>.8
 }
}
function zoom(mult){
 anim=null
 if(ortho){camera.zoom=T.MathUtils.clamp(camera.zoom/mult,.2,25);camera.updateProjectionMatrix()}
 else camera.position.sub(controls.target).multiplyScalar(mult).add(controls.target)
 controls.update();queue()
}
// Swap only the requested group. The entire overview remains usable while
// each optional pack loads, including after a failed or superseded request.
const early={}
function requestDetail(key){
 if(detailStatus[key])return
 detailStatus[key]=body.dataset[key]='loading'
 const pending=early[key]||readPack(key)
 delete early[key]
 pending.then(asset=>{
  mount(asset,key)
  detailStatus[key]=body.dataset[key]='ready'
  setLayer()
 }).catch(error=>{
  detailStatus[key]=body.dataset[key]='failed'
  console.warn('Detail unavailable',key,error)
  message('近景资源暂未载入，保留全阁精度')
 })
}
// Zoom-to-cursor can leave the orbit pivot deep inside the building.
// Test the visible detail in screen space, including elevation views.
const panels=[['upper',v(0,14.4,8.4),2.2],['hall',v(0,5.4,8.08),3.08],['hall',v(0,5.4,4.2),2.54]]
const corners=[],brackets=[]
for(const sign of [-1,1]){
 for(const side of [-1,1]){
  corners.push(['roof',v(sign*12.32,17.17,side*9.33),3.5],['roof',v(sign*7.99,17.5,side*8.1),1.24],['skirt',v(sign*12.62,8.53,side*9.63),3])
 }
 for(const [layer,y,w,d] of [['upper',14.6,9.64,6.6],['hall',6,10.1,7.13]]){
  for(const x of [-1,-.65,-.23,.23,.65,1])brackets.push([layer,v(x*w,y,sign*(d+1)),2.6])
  for(const z of [-.5,0,.5])brackets.push([layer,v(sign*(w+1),y,z*d),2.6])
 }
}
const screen=v()
function inFrame(regions,limit,margin=1){
 for(const [layer,center,w] of regions){
  if(!layers[layer].visible||cut&&center.z>cuts[0].constant)continue
  if(regions===panels&&camera.position.z<center.z)continue
  screen.copy(center)
  screen.y+=layers[layer].position.y
  screen.applyMatrix4(camera.matrixWorldInverse)
  if(screen.z>=0)continue
  const height=camera.isOrthographicCamera?currentSpan():-2*screen.z*Math.tan(camera.fov*deg/2)
  if(height>limit)continue
  screen.applyMatrix4(camera.projectionMatrix)
  if(Math.abs(screen.x)<margin+w/(height*camera.aspect)&&Math.abs(screen.y)<margin+w/height)return true
 }
 return false
}
function updateDetail(){
 const span=currentSpan(),q=controls.target
 const close=span<13
 const timber=layers.hall.visible||layers.upper.visible||layers.mezzanine.visible
 const focusLayer=({joint:'upper',corner:'upper',pillar:'hall',foot:'hall',post:'hall',lower:'hall',infill:'hall',deck:'mezzanine',sidejoint:'mezzanine',gate:'hall'})[active]
 const ceramicLayer=['skirtbeasts','westskirt','nelow','nwlow','rider','guardian'].includes(active)?'skirt':'roof'
 const boardLayer=active==='plaque'?'upper':active==='inner'||active==='scroll'?'hall':null
 camera.updateMatrixWorld()
 // Close views of the eaves and the steps already have all their detail
 // in the main mesh. A plaque far behind a tile can project into the same
 // screen rect. Resume spatial loading as soon as the user pans away.
 const atDetail=['steps','wadang','lowtiles','bell'].includes(active)&&q.distanceTo(v(...modes[active][4]))<.48
 const nearBoards=family!=='deity'&&!atDetail&&timber&&inFrame(panels,14)
 const free=family==='front'&&active!=='steps'||family==='all'
 body.classList.toggle('closeup',free&&span<19||!!interiorViews[active]||['well','lotus'].includes(active))
 const roofView=family==='top'&&(active==='top'||active==='gable'||Math.abs(q.z)>4)
 const nearCorner=(free||roofView)&&inFrame(corners,10,.84)
 const nearJoint=free&&timber&&!nearCorner&&inFrame(brackets,9,.62)
 const enabled={
  statue:layers.statue.visible&&(family==='deity'||family==='section'||(close&&q.y<18&&Math.abs(q.x)<3.1&&Math.abs(q.z)<3)),
  ornaments:family==='beasts'?layers[ceramicLayer].visible:
    !atDetail&&(nearCorner||family!=='joint'&&close&&Math.abs(q.x)>9&&Math.abs(q.z)>6.5&&(layers.roof.visible||layers.skirt.visible)),
  boards:boardLayer?layers[boardLayer].visible:nearBoards,
  wood:focusLayer?layers[focusLayer].visible:
    nearJoint||!atDetail&&timber&&close&&!boardLayer&&family!=='top'&&family!=='deity'&&family!=='beasts'&&q.y<17&&(Math.abs(q.x)>3||Math.abs(q.z)>2)
 }
 for(const key in enabled){
  if(enabled[key])requestDetail(key)
  // Allow another attempt on a subsequent visit, never spin on an outage.
  else if(detailStatus[key]==='failed'&&!window.inlineData)delete detailStatus[key]
 }
 for(const mesh of pieces){
  const {slot,detail}=mesh.userData
  if(!slot)continue
  const visible=!!(enabled[slot]&&detailStatus[slot]==='ready')===detail
  if(visible!==mesh.visible){mesh.visible=visible;renderer.shadowMap.needsUpdate=true}
 }
}
function mount(asset,detail){
 for(const node of [...asset.children]){
  const layer=node.name
  if(!layers[layer]){
   const g=new T.Group();g.name=layer
   model.add(g);layers[layer]=g
  }
  layers[layer].add(node)
  node.traverse(obj=>{
   if(!obj.isMesh)return
   obj.userData.slot=materials[obj.material.name]
   obj.userData.detail=!!detail
   obj.visible=!detail
   const props={map:obj.material.map,vertexColors:true,side:T.DoubleSide}
   // The red channel is independent of the photograph. Height responds
   // to moving light, green controls the surviving glaze and abraded clay.
   // The statue has independent normal and packed G/B roughness and
   // metallic maps. Retain glTF's tangent basis and channel conventions.
   const sculpted=obj.material.name==='statue'&&!!obj.material.normalMap
   const surface=!sculpted&&obj.material.roughnessMap
   const orig=sculpted?obj.material:surface?new T.MeshStandardMaterial({...props,metalness:0,roughness:1,
     roughnessMap:surface,bumpMap:surface,bumpScale:obj.material.name==='crest'?.005:.00195})
     :new T.MeshLambertMaterial(props)
   // Preserve detail on shaded inscription panels without altering the wood.
   if(['guanyin','juzu','pumen'].includes(obj.material.name)){
    orig.emissiveMap=orig.map;orig.emissive.setScalar(.19)
   }
   orig.userData.ambient={value:0}
   orig.onBeforeCompile=shader=>{
    if(surface){
     shader.uniforms.mineral={value:mineral}
     shader.fragmentShader='uniform sampler2D mineral;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
       // Blend the three projections continuously. Only local height and
       // mineral relief perturb the normal, never the photographic dye.
       vec3 objectN=inverseTransformDirection(normal,viewMatrix);
       vec3 weights=objectN*objectN;
       weights*=weights;
       weights/=dot(weights,vec3(1.));
       vec3 q=localPosition*7.5;
       float pores=dot(weights,vec3(texture2D(mineral,q.yz).r,texture2D(mineral,q.zx).r,texture2D(mineral,q.xy).r))-.5;
       diffuseColor.rgb*=1.+.68*pores;
       roughnessFactor=clamp(roughnessFactor+.22*pores,.45,.98);
       vec2 pixel=vec2(length(dFdx(localPosition)),length(dFdy(localPosition)));
       float h=texture2D(bumpMap,vBumpMapUv).r*bumpScale+pores*.00044;
       vec2 slope=vec2(dFdx(h),dFdy(h))/max(pixel,vec2(.0007));
       normal=perturbNormalArb(-vViewPosition,normal,clamp(slope,vec2(-.24),vec2(.24)),faceDirection);
      `)
    }
    shader.uniforms.interior=orig.userData.ambient
    shader.vertexShader='varying vec3 localPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPosition=position/1280.;')
    shader.fragmentShader='varying vec3 localPosition; uniform float interior;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=localPosition;
    vec2 wall=mix(vec2(9.6,6.73),vec2(8.96,6.15),smoothstep(8.0,11.,p.y));
    float inside=(1.-smoothstep(-1.0,.3,max(abs(p.x)-wall.x,abs(p.z)-wall.y)))*smoothstep(.12,.89,p.y)*(1.-smoothstep(16.45,17.2,p.y));
    float eave=max(smoothstep(4.25,6.68,p.y)*(1.-smoothstep(7.,7.39,p.y)),smoothstep(13.,15.5,p.y)*(1.-smoothstep(16.5,16.98,p.y)));
    float backWall=(1.-smoothstep(-5.9,-4.9,p.z))*(1.-smoothstep(9.05,9.78,abs(p.x)))*smoothstep(.9,1.,p.y)*(1.-smoothstep(15.,16.,p.y))*smoothstep(.05,.95,dot(normalize(cameraPosition-vec3(0.,10.,0.)),vec3(0.,0.,1.)));
    outgoingLight*=mix((1.-.939*max(inside,backWall))*(1.-eave*.245),1.,interior);
    #include <opaque_fragment>`)
   }
   if(orig.map){
    const decorated=['boards','ornaments','statue'].includes(obj.userData.slot)||['wadang','joint','column','crest','tile','facade','gallery'].includes(obj.material.name)
    orig.map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),decorated?8:software?1:3)
    if(surface)surface.anisotropy=Math.min(4,orig.map.anisotropy)
    if(sculpted)orig.normalMap.anisotropy=orig.roughnessMap.anisotropy=Math.min(4,orig.map.anisotropy)
   }
   obj.castShadow=true;obj.receiveShadow=true
   obj.userData.layer=layer

   let clayMat=new T.MeshLambertMaterial({color:0xe2d6bd,vertexColors:true,side:T.DoubleSide})
   clayMat.onBeforeCompile=shader=>shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb = vec3(0.12+color.a*0.85);')
   obj.userData.original=orig;obj.userData.clay=clayMat;pieces.push(obj)
  })
 }
}
async function loadModel(){
 const first=location.hash.slice(1)
 // A direct detail link can start its second request alongside the overview.
 // Only mount after the layer containers have been created.
 const pack=menus.beasts.includes(first)?'ornaments':menus.joint.includes(first)||first==='gate'?'wood':menus.deity.includes(first)||menus.section.includes(first)?'statue':null
 const overview=readPack('guanyin')
 if(pack&&!window.inlineData){
  early[pack]=readPack(pack)
  early[pack].catch(()=>{}) // handled in requestDetail after the base mesh
 }
 const asset=await overview
 model=new T.Group()
 mount(asset)
 scene.add(model)
 for(let [name,t] of Object.entries(names).reverse()){
  const row=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=name;c.checked=true
  c.onchange=()=>{layers[name].visible=c.checked;setLayer()}
  row.append(c,t);$('parts').append(row)
 }
 select(location.hash.slice(1),true,false)
 cancelAnimationFrame(request);draw(performance.now())
 body.dataset.ready='true'
}
// Build-time camera for the static, sliding comparison plate.
if(new URLSearchParams(location.search).has('plate'))window.plate=(x,y,z,yaw,pitch,fov,width,height)=>{
 const cam=new T.PerspectiveCamera(fov,width/height,.08,160)
 cam.position.set(x,y,z)
 cam.rotation.order='YXZ'
 cam.rotation.set(pitch*deg,yaw*deg,0)
 renderer.setPixelRatio(1);renderer.setSize(width,height,false)
 renderer.render(scene,cam)
 return canvas.toDataURL('image/webp',.97)
}
function panel(id){
 for(let k of ['layers','sun']){
  let p=$(k+'Panel')
  let show=k===id&&p.hidden
  $(k).setAttribute('aria-pressed',show)
  p.hidden=!show
 }
}
function message(t){
 $('toast').textContent=t;$('toast').hidden=false
 clearTimeout(message.timer);message.timer=setTimeout(()=>$('toast').hidden=true,2300)
}
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await body.requestFullscreen()}
 catch{body.classList.toggle('immersive')}
}
document.addEventListener('fullscreenchange',()=>$('full').setAttribute('aria-pressed',!!document.fullscreenElement))
$('plus').onclick=()=>zoom(.8);$('minus').onclick=()=>zoom(1.25);$('spin').onclick=()=>setSpin(!spinning)
$('home').onclick=()=>{panel();select('all');Object.assign(settings,{az:-35,el:42,cloud:18});syncLight()}
$('layers').onclick=()=>panel('layers');$('sun').onclick=()=>panel('sun')
$$('.close').forEach(b=>b.onclick=()=>panel())
$('labels').onclick=()=>{labels=!labels;setLayer()}
$('showAll').onclick=()=>{for(let obj of Object.values(layers))obj.visible=true;setLayer()}
$('cut').onclick=()=>{cut=!cut;setLayer()}
$('restore').onclick=()=>{clay=false;setLayer()}
$('clay').onclick=()=>{clay=!clay;setLayer()}
$('spread').oninput=e=>{
 const next=+e.target.value
 if(family==='all'||family==='section'||family==='front'){
  const diff=(next-spread)*.067
  const dist=camera.position.clone().sub(controls.target)
  controls.target.y+=diff
  const ratio=(1+.0049*next)/(1+.0049*spread)
  if(ortho){camera.zoom/=ratio;camera.updateProjectionMatrix()}
  else dist.multiplyScalar(ratio)
  camera.position.copy(controls.target).add(dist)
  controls.update()
 }
 spread=next;setLayer()
}
$('offset').oninput=e=>{cuts[0].constant=+e.target.value;setLayer()}
function syncLight(){
 for(let [key,n] of Object.entries(settings)){$(key).value=n;$(key+'Val').textContent=n+(key==='cloud'?'%':'°')}
 queue(true)
}
for(let key of Object.keys(settings))$(key).oninput=e=>{settings[key]=+e.target.value;syncLight()}
$('defaultSun').onclick=()=>{Object.assign(settings,{az:-35,el:42,cloud:18});syncLight()}
$$('#nav button').forEach(b=>b.onclick=()=>{panel();select(b.dataset.mode)})
const photos=[
 [2,'南面对照','EditQ','Avalokitesvara_Pavilion.jpg','by-sa','左右拖动分界线，比较台基、柱头与两道檐口。模型视角按照片估算，镜头畸变与前景遮挡会影响重合程度。','front'],
 [8,'南面全景','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','全阁外观分作两层，平座以下还藏着一层。上、下檐之间的细长角柱在两侧都能看到。','front'],
 [4,'东南望阁','Xin','Guanyin_Pavilion_of_Dule_Temple.JPG','by-sa','从东南侧看，歇山顶两端的山花收在檐口之内。下檐沿山面转折，檐角下悬有风铎。','top'],
 [9,'上檐匾额','Patrick20242023','独乐寺观音阁“观音之阁”匾.jpg','by','右列「觀音」，左列「之閣」。方匾向下微倾，匾的两侧可以看到出跳的铺作。匾面色彩和卷边取自这张照片，顶部可见一排瓦当。','plaque'],
 [24,'十一面观音','Patrick20242023','辽代十一面观音.jpg','by-sa','观音立于阁心偏北的须弥坛上。沿衣带抬头看，暗层矩形井之上是六角井，宝冠上方可见八面斜收的藻井。','deity'],
 [18,'下檐匾额','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','「具足圓成」四字从右往左读。模型保留了蓝地的斑驳与雕花外框。香炉尖挡住的下沿用另一张斜拍照片补齐。图为局部。','scroll'],
 [1,'内匾','EditQ','Avalokitesvara_Pavilion_2.jpg','by-sa','「普門香界」悬于内槽。可见上方的小印和下沿两处托件。模型打开局部剖切，以便从正面观察。图为局部。','inner'],
 [28,'东南上檐','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','从右至左看，檐尖的人像伸出一臂，身后依次有四只蹲兽和张口仰首的大兽。图为 2020 年照片局部。','beasts'],
 [48,'西南上檐','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','与另一侧相比，靠近大兽的一件仅余下半截。向下看，套兽包着角梁的端头。图为局部。','westbeasts'],
 [38,'东南下檐','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','檐端坐像后面有两只完整的蹲兽，第三只残缺。白色人像位于大兽背上。图为局部。','skirtbeasts'],
 [58,'西南下檐','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','树枝掩映下可以辨出三只蹲兽，最前的坐像朝向檐外。图为局部。','westskirt'],
 [54,'套兽','Patrick20242023','独乐寺辽代观音阁正面.jpg','by-sa','在最外一排瓦当下方，角梁端头微微上翘。与 2020 年的照片相比，大兽背上人像在此图中不明显。图为局部。','mask'],
 [64,'下檐侧影','Patrick20242023','独乐寺辽代观音阁正面.jpg','by-sa','沿屋脊自右向左可见坐像、蹲兽与大兽。图为局部，模型取其侧影与表面颜色。','skirtbeasts'],
 [19,'上檐铺作','Patrick20242023','独乐寺观音阁“观音之阁”匾.jpg','by','上匾东侧的柱头铺作。留意斗耳上的残蓝、向上卷起的栱端和柱头处变浅的旧漆。图为近照局部。','joint'],
 [29,'下檐与柱','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','下檐铺作落在门侧的圆柱上。柱头渐收，柱身凸出墙面。照片下缘的植物遮住了柱脚。','pillar'],
 [68,'栱眼壁','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','南面东侧。左为次间，栱下留有云头边框和山水。右为梢间，浅色灰地上有赭色开光。仔细看左边，枋下的斗悬在彩画前方。','infill'],
 [98,'平座勾栏','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','明间的平座向外挑出，正面分为四格，扶手在两端转折。栏下可以辨认连续回纹与斗上残彩。','deck'],
 [75,'隔扇与楹联','EditQ','独乐观音阁.jpg','by-sa','三扇透雕横披下方是四扇隔扇，中间两扇向内开启。两侧黑底楹联的笔迹沿用此照片。','gate'],
 [49,'门侧柱脚','Patrick20242023','独乐寺辽代观音阁正面.jpg','by-sa','沿门框向下看，柱脚与台明相接。低矮的柱础局部被遮住，模型按可见的外缘推拟。','foot'],
 [39,'檐角撑柱','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','东南下檐转角。画面右侧是独立撑柱，柱身削棱，柱顶逐层收折，向上托住角梁。','post'],
 [78,'西正吻','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','尾端向外卷曲，口部咬住正脊。吻背上斜插的短柄和吻下相接的垂脊，在图中都能辨认。图为西端局部。','ridge'],
 [31,'东正吻','Rolfmueller','Dule_temple_roof_scape_2011_11.jpg','by-sa','从斜侧看东端，卷尾钩尖较短，吻背未见西端那样的长柄。花板接到吻口，天空前的细线是避雷设施。','eastridge'],
 [34,'东山两角','Xin','Guanyin_Pavilion_of_Dule_Temple.JPG','by-sa','从东南望向东北。近处的东南下檐立着甲士，远处的东北下檐可见小兽，檐尖留空。','east'],
 [88,'脊心小亭','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','正脊中央有一座小亭，左右各有一张向内张开的兽口。沿正脊向两边看，花板逐格排到正吻下方。图为脊心局部。','pavilion'],
 [85,'月台踏道','EditQ','独乐观音阁.jpg','by-sa','月台南侧的四级石阶。两旁的垂带石从台沿斜抵地面，踏面可见拼缝。','steps'],
 [81,'上檐瓦当','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','图中左侧连续六枚瓦头素灰斑驳，右边仍能看到圆形当面。下方一排方飞椽、一排圆檐椽，排列比瓦垄密。','wadang'],
 [82,'下檐瓦当','ScareCriterion12','独乐寺观音阁2020.jpg','by-sa','从南面看腰檐，弧形板瓦向两边上卷，接在两枚瓦当之间。下檐的筒瓦比上檐排得密。','lowtiles'],
 [83,'檐角风铎','Patrick20242023','独乐寺辽代观音阁正面.jpg','by-sa','东南上檐的两枚风铎。铎身下缘开豁口，下悬一片迎风摆动的风招，宽而短。','bell'],
 [null,'山花与瓦口',null,null,null,'东山的两块博风板在脊下相交。沿斜边可见一排圆瓦头，下面是连续起伏的瓦口。点开东山正视照片可放大查看。','gable'],
 [null,'北面实拍',null,null,null,'从北向南看，照片左侧是东北角，右侧是西北角。东北下檐最前一段空着，西北上檐靠近甲士的小兽较矮。可在摄影原页放大核对。','back']
]
// The linked photographs remain with the photographers. Embed only the
// Commons material. These links are never requested by the viewer itself.
const viewsNorth=['back','northeast','northwest','nelow','nwlow']
const survey='https://commons.wikimedia.org/wiki/File:NLC404-01J000317-23024_中國營造學社彙刊_1932年3卷2期.pdf?page='
const evidence={
 deity:[
  ['空井与西侧楼梯','梁思成 · 图 25',survey+67],
  ['斗八藻井与平闇','梁思成 · 原刊第 72 页',survey+97],
  ['十一面观音旧照','梁思成 · 图 59、60',survey+116],
  ['坛座与供桌剖面','梁思成 · 图 61',survey+117],
  ['莲座近景','阁内实拍','https://www.sohu.com/a/208238991_340293']
 ],
 back:[
  ['北立面全景','天涯色影人 · 1920 × 1253','https://www.sohu.com/a/253617324_100146616'],
  ['东北下檐兽列','任真通达 · 1280 × 960','https://www.toutiao.com/w/1835524304768000/'],
  ['后檐斗栱与门墙','茹月 · 2000 × 1500','https://www.meipian.cn/5hhe6hxn'],
  ['西北角与西山','BoZai游记 · 1242 × 720','https://baijiahao.baidu.com/s?id=1833291554811764524']
 ],
 east:[
  ['东山正视与勾栏','李文博 · 2250 × 1500','https://www.sina.cn/news/detail/4956819481169324.html'],
  ['山面下檐铺作','jiangzhijin · 900 × 675','https://www.huitu.com/photo/show/20220106/092000803070.html'],
  ['西山与北面航拍','BoZai游记 · 1242 × 720','https://baijiahao.baidu.com/s?id=1833291554811764524']
 ]
}
function photo(i){
 let [n,t,author,file,lic,desc,mode]=photos[i]
 const plate=$('sheet').querySelector('img')
 if(!i&&!plate.hasAttribute('src'))plate.src=plate.dataset.src
 $('photoArea').classList.toggle('compare',i===0);$('overlay').hidden=i!==0
 $('swipe').value=50;$('overlay').style.setProperty('--split','50%')
 $('photoArea').hidden=!n
 $('photoArea').classList.toggle('side',mode==='east')
 $('author').parentElement.hidden=!n
 if(n){
  $('real').src=window.inlinePhotos?.[n]||'photos/'+n+'.jpg';$('real').alt=t
  const version=n===31?'3.0':'4.0'
  $('author').textContent=author+' · Wikimedia Commons';$('author').href='https://commons.wikimedia.org/wiki/File:'+file
  $('license').textContent='CC '+lic.toUpperCase()+' '+version
  $('license').href='https://creativecommons.org/licenses/'+lic+'/'+version+'/'
 }
 const list=$('fieldLinks')
 list.replaceChildren()
 for(const [title,credit,url] of evidence[mode==='gable'?'east':mode]||[]){
  const link=document.createElement('a'),source=document.createElement('span')
  link.href=url;link.target='_blank';link.rel='noopener';link.textContent=title
  source.textContent=credit+' ↗';link.append(source);list.append(link)
 }
 $('photoName').textContent=t;$('description').textContent=desc
 const drawing=mode==='deity'?[8,'观音阁纵断面图']:mode==='gable'?[7,'西面立面图']:mode==='steps'?[6,'南面立面图']:mode==='east'?[82,'平座铺作']:menus.beasts.includes(mode)||['back','ridge','eastridge','pavilion','wadang','lowtiles','bell'].includes(mode)?[110,'图 53 观音阁瓦饰']:
  mode==='joint'?[91,'图 43 上檐柱头']:mode==='pillar'?[74,'图 28 下层柱头']:mode==='infill'?[78,'下檐补间铺作']:mode==='deck'?[6,'南面立面图']:null
 if(drawing){
  const link=document.createElement('a')
  link.href=survey+drawing[0];link.target='_blank';link.textContent='梁思成 · '+drawing[1]
  $('description').append(' ',link)
 }
 const stay=mode==='deity'&&['deity','section'].includes(family)||mode==='back'&&viewsNorth.includes(active)||mode==='east'&&['west','sidejoint'].includes(active)
 $('match').onclick=()=>{$('album').close();select(stay?active:mode)}
 $$('#tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
$('swipe').oninput=e=>$('overlay').style.setProperty('--split',e.target.value+'%')
photos.forEach((p,i)=>{let b=document.createElement('button');b.textContent=p[1];b.onclick=()=>photo(i);$('tabs').append(b)})
$('photos').onclick=()=>{panel();setSpin(false);const related=viewsNorth.includes(active)?'back':({sanctum:'deity',canopy:'deity',face:'deity',lotus:'deity',well:'deity',section:'deity',oblique:'deity',sidejoint:'east',west:'east',lower:'pillar',corner:'post',rider:'skirtbeasts',guardian:'skirtbeasts'})[active]||active;const i=photos.findIndex(p=>p[6]===related);photo(i<0?({deity:4,plaque:3,top:2})[family]||0:i);$('album').showModal()}
$('about').onclick=()=>{panel();setSpin(false);$('info').showModal()}
$$('dialog').forEach(d=>{d.querySelector('.dismiss').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close()})})
window.addEventListener('hashchange',()=>select(location.hash.slice(1),false,false))
window.addEventListener('resize',resize)
window.addEventListener('keydown',e=>{
 if($$('dialog[open]').length||e.target.tagName==='INPUT'||!model)return
 if(e.key==='Escape'){panel();body.classList.remove('immersive')}
 if(e.key==='Home')$('home').click()
 if(e.key==='+'||e.key==='=')zoom(.8)
 if(e.key==='-')zoom(1.25)
})
async function init(){
 try{prepare();resize();syncLight();await loadModel()}
 catch(e){console.error(e);$('loadText').textContent='三维视图暂不可用，可打开实景图录';body.dataset.ready='error'}
}
init()
