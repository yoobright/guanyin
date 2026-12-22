// Mist, successive washes of pigment, and broken outlines of the Jizhou hills.
export function landscape(){
 const L=document.getElementById('land'),G=document.getElementById('paper')
 if(L.width===Math.round(innerWidth*1.25)&&L.height===Math.round(innerHeight*1.25)&&G.width===384)return
 const W=L.width=Math.round(innerWidth*1.25),H=L.height=Math.round(innerHeight*1.25)
 const ctx=L.getContext('2d')
 let seed=984
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const noise=Array.from({length:8192},()=>random()-.5)
 function wave(x){let k=Math.floor(x),u=x-k;return noise[k%8192]*(1-u)+noise[(k+1)%8192]*u}
 for(let j=0;j<5;j++){
  let pts=[]
  for(let i=0;i<=W;i++){
   let x=i/W,f=Math.pow(Math.abs(x-.52)*2,1.35)
   let y=0
   for(let a=0;a<10;a++)y+=wave(x*5*2**a+Math.floor(378+j*1627+a*41))*.136*Math.pow(.569,a)
   let h=.56+j*.038-(.167-j*.018)*f+y*(.2+f*.91)
   pts.push(h*H)
  }
  for(let l=0;l<4;l++){
   ctx.beginPath();ctx.moveTo(0,H)
   for(let i=0;i<=W;i++)ctx.lineTo(i,pts[i]+1.8*wave(i*.38+j*37)+random()*l*1.9)
   ctx.lineTo(W,H);ctx.closePath()
   let grad=ctx.createLinearGradient(0,H*(.29+j*.063),0,H*(.57+j*.047))
   grad.addColorStop(0,'rgba(82,105,94,'+(.037+j*.007)+')')
   grad.addColorStop(.52,'rgba(101,121,111,'+(.024+j*.002)+')')
   grad.addColorStop(1,'rgba(131,141,131,0)')
   ctx.fillStyle=grad;ctx.fill()
  }
  if(j>1){
   ctx.fillStyle='rgba(76,94,80,.048)'
   for(let q=0;q<W*.48;q++){
    let i=Math.floor(random()*W),h=H*(random()**2*.017+.002)*(j-1)/3
    if(i/W>.18&&i/W<.82)continue
    ctx.beginPath();ctx.moveTo(i,pts[i]-h);ctx.lineTo(i-h*.28,pts[i]+1);ctx.lineTo(i+h*.32,pts[i]+1);ctx.closePath();ctx.fill()
   }
  }
 }
 if(G.width===384)return
 G.width=384;G.height=384
 const p=G.getContext('2d'),pix=p.createImageData(384,384)
 for(let i=0;i<pix.data.length;i+=4){let k=255*random();pix.data.set([k,k,k,255],i)}
 p.putImageData(pix,0,0)
 document.documentElement.style.setProperty('--noise','url('+G.toDataURL()+')')
}
