// node textes.js <pub.json> <dossier> : calque de textes transparent, 360 images (15 s a 24 i/s)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const [,,j,out]=process.argv,x=JSON.parse(fs.readFileSync(j));fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();
await Promise.all([0,1,2].map(async k=>{const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+path.join(__dirname,'texte.html'));await p.evaluate(x=>init(x),x);
await p.evaluate(()=>Promise.all(['500 140px C','600 66px C','500 29px I'].map(f=>document.fonts.load(f))));
for(let f=k;f<360;f+=3){await p.evaluate(t=>T(t),f/24);await p.screenshot({path:`${out}/${String(f).padStart(4,'0')}.png`,omitBackground:true})}}));await b.close()})()
