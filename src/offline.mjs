import fs from 'node:fs'
const file=(p,type)=>'data:'+type+';base64,'+fs.readFileSync('public/'+p,'base64')
let html=fs.readFileSync('public/index.html','utf8')
let css=fs.readFileSync('public/style.css','utf8').replace('song.woff2',()=>file('song.woff2','font/woff2'))
const photos=Object.fromEntries(fs.readdirSync('public/photos').filter(n=>n.endsWith('.jpg')).map(n=>n.slice(0,-4)).map(n=>[n,file('photos/'+n+'.jpg','image/jpeg')]))
let bundle=fs.readFileSync('public/view.js','utf8').replaceAll(/<\/script/gi,'<\\/script')
const payload='<script>window.inlineData="'+fs.readFileSync('public/guanyin.glb.gz','base64')+'";window.inlinePhotos='+JSON.stringify(photos)+'</script>'
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('poster.webp',()=>file('poster.webp','image/webp')).replace('photos/plate.webp',()=>file('photos/plate.webp','image/webp'))
 .replace('href="NOTICE.txt" target="_blank"',()=> 'href="'+file('NOTICE.txt','text/plain;charset=utf-8')+'" download="NOTICE.txt"')
 .replace('<script src="view.js"></script>',()=>payload+'<script>'+bundle+'</script>')
fs.writeFileSync('独乐寺观音阁·三维图录.html',html)
