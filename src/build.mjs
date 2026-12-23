import {build} from 'esbuild'
import fs from 'node:fs'
import jpeg from 'jpeg-js'
// High-pass sample of the mortar patch in the ridge atlas. Mirror it to
// obtain a repeating microtexture with no separate request from the page.
const fired=jpeg.decode(fs.readFileSync('assets/field/crest.jpg'),{useTArray:true})
const grain=Buffer.alloc(128*128)
const yAt=(x,y)=>fired.data[(y*fired.width+x)*4+1]
for(let j=0;j<128;j++)for(let i=0;i<128;i++){
 const x=800+Math.min(i,127-i),y=45+Math.min(j,127-j)
 const mean=(yAt(x-2,y)+yAt(x+2,y)+yAt(x,y-2)+yAt(x,y+2))*.25
 grain[j*128+i]=Math.min(255,Math.max(0,128+(yAt(x,y)-mean)*3.3))
}
await build({define:{CLAY_GRAIN:JSON.stringify(grain.toString('base64'))},entryPoints:['src/view.js'],bundle:true,format:'iife',minify:true,outfile:'public/view.js',legalComments:'inline',target:'es2021'})
const icons={
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',
 spin:'M7 8C4 8 2 10 2 12c0 3 4.5 5.5 10 5.5S22 15 22 12 17.5 6.5 12 6.5M14.5 3.5l-3 3 3 3',
 home:'M3 10V5h5M16 5h5v5M3 14v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 sun:'M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 0 1 8.8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6M17.4 17.4 19 19M5 19l1.6-1.6M17.4 6.6 19 5',
 labels:'M12 22S4.7 15.3 4.7 9a7.3 7.3 0 0 1 14.6 0C19.3 15.3 12 22 12 22ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 photos:'M3 4.5h18v15H3ZM3 16l5-5 4 4 3-3 6 5M17.3 9a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 about:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1Zm0 0v14',
 all:'M1 9q7 0 10-6h2q3 6 10 6M3 9h18M6 9v4M18 9v4M3 13h18M1 16q3-.4 5-3m12 0q2 2.6 5 3H1M5 16v5m5-5v5m4-5v5m5-5v5M2 21h20',
 front:'M3 21h18M5 21V9m14 12V9M9 21v-7h6v7M2 9h20M2 8q5-1 7-5h6q2 4 7 5M5 12h14',
 section:'M3 21h18M5 21V9m14 12V9M2 9h20L15 4H9L2 9Zm10-7v20m0-5 6-6m-5 10 6-6M5 14h7',
 joint:'M10 21v-5h4v5m-9-5h14l2-4h-6l-1 2h-4l-1-2H3ZM6 12V8m12 4V8M2 4h5l1 2h8l1-2h5l-1 4H3ZM12 9v4M8 21h8',
 plaque:'M3 6h18v13H3Zm3 3h12v7H6ZM7 3v3m10-3v3m-7 6h4',
 top:'M2 16q4 1 10-11 6 12 10 11-3 3-10 3T2 16ZM9 5h6M5 18q5-5 7-12 2 7 7 12M12 6v12',
 beasts:'M2 19h20M4 16l2-5 4-1 3-3V3l3 3 3-1 2 4-5 2v5h-2l-1-4-4 1-1 3H4ZM6 11 3 9 2 5m13 3h.2',
 deity:'M12 21C6 19 6 13 12 3c6 10 6 16 0 18ZM8 13 3 8q0 12 9 13 9-1 9-13l-5 5M3 21h18',
 close:'M6 6l12 12M6 18 18 6'
}
function svg(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
const stamp=JSON.parse(fs.readFileSync('assets/maps/letters.json'))
let seal=Object.entries(stamp).filter(([c])=>c==='獨'||c==='樂').map(([c,d])=>'<path transform="translate(6 '+(c==='獨'?24:47)+') scale(.03 -.023)" fill="#fff7d8" d="'+d.map(q=>q.join(' ')).join('')+'"/>').join('')
let html=fs.readFileSync('src/template.html','utf8').replaceAll(/\{(\w+)\}/g,(_,k)=>k==='seal'?seal:svg(k))
fs.writeFileSync('public/index.html',html);fs.copyFileSync('src/style.css','public/style.css')
