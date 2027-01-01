// Bake Cyrillic as editable curves, no external fonts at playback.
const {convertSVGTextToPath}=require('@napi-rs/canvas'),fs=require('fs');
const strings=['ПЛАНЫ НА','2027','СПОРТ','АНГЛИЙСКИЙ','СВОЙ ПРОЕКТ','Ну всё.','В этом году','точно!','Друг мой,','давай в этот раз','не только цифру','поменяем.','В этом году точно!','давай в этот раз','не только','цифру поменяем.','не только цифру поменяем.'];
const obj={};
for(const t of strings){
const svg=convertSVGTextToPath('<svg xmlns="http://www.w3.org/2000/svg" width="2100" height="180"><text x="0" y="130" font-family="Segoe UI" font-weight="900" font-size="110">'+t+'</text></svg>').toString()
const p=[...svg.matchAll(/transform="translate\(([\d.]+) [\d.]+\)" d="([^"]+)"/g)].map(m=>{let i=0;return m[2].replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g,n=>String(Number(n)+(i++%2?0:Number(m[1]))))}).join(' ').replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g,x=>String(+Number(x).toFixed(2)))
if(!p.length)throw Error(t)
obj[t]=p
}
fs.writeFileSync('source/letters.json',JSON.stringify(obj))
