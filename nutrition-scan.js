'use strict';
// OCR is run in the browser. The engine is loaded only when a label is selected.
(()=>{
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const nums=s=>[...s.matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(',','.')));
const patterns={protein:/\b(?:proteins?|proteine|protein(a|e)?)\b/i,carbs:/\b(?:total\s+carbohydrates?|carbohydrates?|carboidrati|carbs)\b/i,fat:/\b(?:total\s+fat|fat|grassi|lipidi)\b/i};
function parse(text,col=0){
 const lines=norm(String(text)).split(/\r?\n/).map(x=>x.trim()).filter(Boolean),out={energy:null,protein:null,carbs:null,fat:null};
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  for(const [k,re] of Object.entries(patterns)){
   if(out[k]!==null||(/saturat|saturi|trans|zuccher|sugars|fibra|fibre|fiber/.test(line)))continue;
   const hit=line.match(re);if(!hit)continue;
   const tail=line.slice(hit.index+hit[0].length).replace(/\b\d+(?:[.,]\d+)?\s*%/g,'');
   const next=lines[i+1]||'',valueText=nums(tail).length?tail:/^[<>~]?\s*\d/.test(next)?next:'';
   const vals=nums(valueText);if(vals[col]!==undefined&&vals[col]>=0)out[k]=vals[col];
  }
  if(out.energy===null){
   const kcalMatches=[...line.matchAll(/(\d+(?:[.,]\d+)?)\s*k\s*cal\b/g)].map(m=>Number(m[1].replace(',','.')));
   const afterKcal=line.match(/\bkcal\b\s*[:=]?\s*(\d+(?:[.,]\d+)?)/);
   if(kcalMatches[col]!==undefined)out.energy=kcalMatches[col];
   else if(col===0&&afterKcal)out.energy=Number(afterKcal[1].replace(',','.'));
   else if(/^\s*calories\b/.test(line)){const vals=nums(line.replace(/\b\d+\s*%/g,''));if(vals[col]!==undefined)out.energy=vals[col]}
  }
 }
 return out
}
let loading;
function engine(){
 if(globalThis.Tesseract)return Promise.resolve(globalThis.Tesseract);
 if(!loading)loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.async=true;let timer=setTimeout(()=>{s.remove();reject(new Error('Scanner download timed out'));},20000);s.onload=()=>{clearTimeout(timer);globalThis.Tesseract?resolve(globalThis.Tesseract):reject(new Error('Scanner unavailable'))};s.onerror=()=>{clearTimeout(timer);s.remove();reject(new Error('Scanner download failed'))};document.head.append(s)}).catch(e=>{loading=null;throw e});
 return loading
}
async function scan(file,progress){
 const t=await engine();let worker;
 try{worker=await t.createWorker('eng+ita',1,{logger:m=>progress(m.status,Number.isFinite(m.progress)?m.progress:null)});const result=await worker.recognize(file);return result.data.text}
 finally{if(worker)await worker.terminate()}
}
globalThis.WeekblocksNutritionScan={parse,scan};
})();
