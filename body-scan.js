'use strict';
(()=>{
const el=id=>document.getElementById(id),KEY='weekblocks-body-scan-v1';
const F={weight:['Weight','kg'],bodyFat:['Body fat','%'],fatMass:['Fat mass','kg'],muscle:['Skeletal muscle mass','kg'],leanMass:['Lean body mass','kg'],bmi:['BMI','kg/m²'],bmr:['Basal metabolic rate','kcal/day'],visceral:['Visceral fat level',''],height:['Height','cm']};
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const ranges={weight:[1,500],bodyFat:[0,100],fatMass:[0,500],muscle:[0,300],leanMass:[0,500],bmi:[1,150],bmr:[1,10000],visceral:[0,100],height:[40,250]};
const validValue=(k,v)=>v===null||(typeof v==='number'&&Number.isFinite(v)&&v>=ranges[k][0]&&v<=ranges[k][1]);
const valid=s=>s&&validDate(s.date)&&s.values&&Object.keys(F).every(k=>s.values[k]===undefined||validValue(k,s.values[k]))&&Object.keys(F).some(k=>typeof s.values[k]==='number')&&typeof s.source==='string'&&s.source.length<=500;
const clean=s=>({date:s.date,source:s.source,values:Object.fromEntries(Object.keys(F).map(k=>[k,s.values[k]??null]))});
const currentDate=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const dateDisplay=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
let data=null,stagedSource='',reading=0,busy=false;
try{const raw=localStorage.getItem(KEY);if(raw){const x=JSON.parse(raw);if(valid(x))data=clean(x)}else if(valid(globalThis.WeekblocksBodySeed)){data=clean(globalThis.WeekblocksBodySeed);localStorage.setItem(KEY,JSON.stringify(data))}}catch{}
function notify(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{notify('Storage unavailable — export a scan backup.');return false}}
function render(){
 el('bodyScanDate').textContent=data?'Scan · '+dateDisplay(data.date):'No scan recorded';
 const container=el('bodyMetrics');container.replaceChildren();
 for(const [k,[label,unit]] of Object.entries(F)){const card=mk('div','body-metric'),value=mk('strong','',data?.values[k]===null||data?.values[k]===undefined?'—':new Intl.NumberFormat('en-GB',{maximumFractionDigits:2}).format(data.values[k]));if(data?.values[k]!==null&&data?.values[k]!==undefined&&unit)value.append(mk('small','',' '+unit));card.append(mk('span','',label),value);container.append(card)}
 el('bodySource').textContent=data?data.source+' · Saved locally on this device.':'Upload a scan PDF or enter measurements manually. Nothing is stored in the public website source.';
 el('bodyExport').disabled=!data
}
for(const [k,[label,unit]] of Object.entries(F)){const lab=mk('label','',label+(unit?' ('+unit+')':'')),input=mk('input');input.id='bodyField_'+k;input.type='number';input.inputMode='decimal';input.step='any';input.min=ranges[k][0];input.max=ranges[k][1];input.placeholder='Optional';lab.append(input);el('bodyFields').append(lab)}
function setStatus(msg,error=false){const n=el('bodyScanStatus');n.textContent=msg;n.hidden=!msg;n.classList.toggle('body-error',error)}
function openEditor(useCurrent=true){
 ++reading;busy=false;el('bodyChoosePdf').disabled=false;el('bodyScanForm').querySelector('[type=submit]').disabled=false;
 stagedSource=useCurrent&&data?'Manually reviewed body composition measurements':'Manually entered measurements';
 el('bodyScanInputDate').value=useCurrent?(data?.date||currentDate()):'';
 for(const k of Object.keys(F))el('bodyField_'+k).value=useCurrent?(data?.values[k]??''):'';
 el('bodyTextDetails').hidden=true;el('bodyReportText').value='';setStatus('');if(!el('bodyScanDialog').open)el('bodyScanDialog').showModal()
}
el('bodyEdit').onclick=()=>openEditor(true);el('bodyScanClose').onclick=()=>el('bodyScanDialog').close();el('bodyScanDialog').addEventListener('close',()=>{++reading;busy=false;el('bodyReportText').value=''});
el('bodyUpload').onclick=()=>el('bodyPdfFile').click();el('bodyChoosePdf').onclick=()=>el('bodyPdfFile').click();
const patterns={weight:/\b(?:body weight|weight|peso corporeo|peso)\b/,bodyFat:/\b(?:percent body fat|percentage body fat|body fat percentage|body fat\s*\(%\)|pbf|percentuale (?:di )?grasso(?: corporeo)?|massa grassa\s*\(%\))/,fatMass:/\b(?:body fat mass|fat mass|massa grassa|massa adiposa)\b/,muscle:/\b(?:skeletal muscle mass|smm|massa muscolare scheletrica)\b/,leanMass:/\b(?:fat[- ]free mass|lean body mass|lean mass|massa magra|massa priva di grasso)\b/,bmi:/\b(?:body mass index|bmi|imc|indice di massa corporea)\b/,bmr:/\b(?:basal metabolic rate|bmr|metabolismo basale)\b/,visceral:/\b(?:visceral fat level|livello (?:di )?grasso viscerale)\b/,height:/\b(?:height|altezza|statura)\b/};
function parseReport(text){
 const lines=norm(String(text)).split(/\r?\n/).map(x=>x.trim()).filter(Boolean),values={};
 const numbers=s=>[...s.matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(',','.')));
 for(const [k,re] of Object.entries(patterns)){
  for(let i=0;i<lines.length;i++){
   const line=lines[i],m=line.match(re);if(!m)continue;
   if(k==='weight'&&/control|target|ideal|adjust|controllo|obiettivo|ideale/.test(line))continue;
   if(k==='fatMass'&&/%|percent|percentuale|control|controllo/.test(line))continue;
   const tail=line.slice(m.index+m[0].length).replace(/\bkg\s*\/\s*m\s*[²2]/g,'').replace(/\bm\s*[²2]/g,'').replace(/\([^)]*\)/g,'');
   const n=numbers(tail),next=lines[i+1]||'',candidate=n.length?n[0]:/^[\d.,]+\s*(?:kg|cm|%|kcal)?\s*$/.test(next)?numbers(next)[0]:undefined;
   if(candidate!==undefined&&validValue(k,candidate)){values[k]=candidate;break}
  }
 }
 let date=null;
 for(const line of lines.slice(0,35)){for(const m of line.matchAll(/\b(20\d{2})[-./](\d{1,2})[-./](\d{1,2})\b|\b(\d{1,2})[-./](\d{1,2})[-./](20\d{2})\b/g)){const d=m[1]?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):m[6]+'-'+m[5].padStart(2,'0')+'-'+m[4].padStart(2,'0');if(validDate(d)){date=d;break}}if(date)break}
 return {date,values}
}
globalThis.WeekblocksBodyParser={parseReport};
function fillFromText(){const r=parseReport(el('bodyReportText').value);el('bodyScanInputDate').value=r.date||'';for(const k of Object.keys(F))el('bodyField_'+k).value=r.values[k]??'';const count=Object.keys(r.values).length;setStatus(count?'Detected '+count+' measurements. Verify all numbers and the date against the PDF, then save.':'No reliable measurements detected. Enter the values from the report manually.',!count)}
el('bodyParseAgain').onclick=fillFromText;
let pdfLib;
async function readPdf(file,status){
 if(!pdfLib){pdfLib=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs');pdfLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs'}
 const pdf=await pdfLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
 try{
  let text='';const pages=Math.min(pdf.numPages,8);
  for(let i=1;i<=pages;i++){status('Reading PDF page '+i+' of '+pages+'…');const page=await pdf.getPage(i),content=await page.getTextContent(),rows=[];for(const item of content.items){if(!item.str)continue;const y=item.transform?.[5]||0,x=item.transform?.[4]||0;let row=rows.find(r=>Math.abs(r.y-y)<3);if(!row){row={y,items:[]};rows.push(row)}row.items.push({x,str:item.str})}text+=rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.str).join(' ')).join('\n')+'\n'}
  if(Object.keys(parseReport(text).values).length<3&&globalThis.WeekblocksNutritionScan){let ocr='';for(let i=1;i<=Math.min(pdf.numPages,2);i++){status('Image-only or complex PDF: scanning page '+i+'…');const p=await pdf.getPage(i),v=p.getViewport({scale:1.75}),canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);await p.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;ocr+=await globalThis.WeekblocksNutritionScan.scan(canvas,(s,n)=>status('Scanning PDF page '+i+(n===null?'':' · '+Math.round(n*100)+'%')+'…'))+'\n'}if(ocr.trim())text=ocr+'\n'+text}
  return text
 }finally{await pdf.destroy()}
}
el('bodyPdfFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;openEditor(false);const run=reading;stagedSource='Values reviewed from uploaded InBody PDF';if(file.size>25000000){setStatus('Choose a PDF smaller than 25 MB, or enter measurements manually.',true);return}busy=true;el('bodyChoosePdf').disabled=true;el('bodyScanForm').querySelector('[type=submit]').disabled=true;setStatus('Preparing PDF reader…');try{const text=await readPdf(file,s=>{if(reading===run)setStatus(s)});if(reading!==run)return;el('bodyReportText').value=text;el('bodyTextDetails').hidden=false;fillFromText()}catch{if(reading===run)setStatus('Could not read the PDF. You can enter the measurements manually or try another PDF.',true)}finally{if(reading===run){busy=false;el('bodyChoosePdf').disabled=false;el('bodyScanForm').querySelector('[type=submit]').disabled=false}}};
el('bodyScanForm').onsubmit=e=>{e.preventDefault();if(busy)return;const next={date:el('bodyScanInputDate').value,source:stagedSource,values:{}};for(const k of Object.keys(F)){const raw=el('bodyField_'+k).value;next.values[k]=raw===''?null:Number(raw)}if(!valid(next)){setStatus('Choose a valid scan date and enter at least one valid measurement.',true);return}if(data&&!confirm('Replace the currently displayed scan with these reviewed measurements?'))return;data=clean(next);const saved=persist();render();el('bodyScanDialog').close();if(saved)notify('Body composition saved')};
el('bodyExport').onclick=()=>{if(!data)return;const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-body-scan.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)};
el('bodyImport').onclick=()=>el('bodyJsonFile').click();el('bodyJsonFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!valid(x))throw Error('invalid');if(data&&!confirm('Replace the displayed body composition scan?'))return;data=clean(x);const saved=persist();render();if(saved)notify('Scan imported')}catch{notify('This is not a valid body composition backup.')}};
render();
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=valid;
})();
