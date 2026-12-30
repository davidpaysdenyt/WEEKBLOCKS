'use strict';
(()=>{
const el=id=>document.getElementById(id), KEY='weekblocks-fitness-v1', fields=['energy','protein','carbs','fat'];
const M={protein:{label:'Protein',color:'#498477'},carbs:{label:'Carbohydrates',color:'#a77924'},fat:{label:'Fat',color:'#b46a64'}};
const MEALS=['Breakfast','Lunch','Dinner','Snack','Other'];
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const num=n=>new Intl.NumberFormat('en-GB',{maximumFractionDigits:1}).format(n);
const rounded=n=>Math.round((n+Number.EPSILON)*10)/10;
const kcal=(p,c,f)=>Math.round(p*4+c*4+f*9);
const today=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=k=>p.find(x=>x.type===k).value;return get('year')+'-'+get('month')+'-'+get('day')};
const add=(s,n)=>{let d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dateLabel=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'});
const empty=()=>({goals:{energy:null,protein:null,carbs:null,fat:null},entries:{},saved:[]});
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1000000;
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'));
const validEntry=e=>e&&typeof e.id==='string'&&typeof e.name==='string'&&e.name.trim().length>0&&e.name.length<=100&&MEALS.includes(e.meal)&&fields.every(k=>finite(e[k]))&&typeof e.estimated==='boolean';
const validSaved=s=>Array.isArray(s)&&s.every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=100&&Array.isArray(x.items)&&x.items.length>0&&x.items.every(validEntry))&&new Set(s.map(x=>x.id)).size===s.length;
function validState(s){
 return !!s&&typeof s==='object'&&s.goals&&fields.every(k=>s.goals[k]===null||finite(s.goals[k])&&s.goals[k]>0)&&s.entries&&typeof s.entries==='object'&&!Array.isArray(s.entries)&&Object.entries(s.entries).every(([d,arr])=>validDate(d)&&Array.isArray(arr)&&arr.every(validEntry))&&(s.saved===undefined||validSaved(s.saved));
}
let data=empty(),day=today(),editing=null,active='planner';
try{const saved=localStorage.getItem(KEY);if(saved){const obj=JSON.parse(saved);if(validState(obj))data={...obj,saved:obj.saved||[]}}}catch{}
const entries=()=>data.entries[day]||[];
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{toast('Nutrition data could not be saved. Export a backup.');return false}}
function toast(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function totals(list){const t={energy:0,protein:0,carbs:0,fat:0};for(const e of list)for(const k of fields)t[k]+=e[k];for(const k of fields)t[k]=rounded(t[k]);return t}
function progress(value,goal){return goal>0?Math.max(0,Math.min(100,value/goal*100)):0}
function ring(node,value,goal,unit,color){
 node.style.setProperty('--ring',color);node.style.setProperty('--p',progress(value,goal)+'%');
 node.replaceChildren();let wrap=mk('div','ring-content');wrap.append(mk('strong','',num(value)),mk('small','',goal===null?unit:'of '+num(goal)+' '+unit));node.append(wrap);
 node.setAttribute('role','img');node.setAttribute('aria-label',num(value)+' '+unit+' logged'+(goal===null?', no goal set':' out of '+num(goal)+' '+unit+' goal'));
}
function render(){
 el('fitnessDayTitle').textContent=dateLabel(day)+(day===today()?' · Today':'');el('fitnessDate').value=day;
 const t=totals(entries()),g=data.goals;
 ring(el('energyRing'),t.energy,g.energy,'kcal','#6559ac');
 el('energyLogged').textContent=num(t.energy);el('energyGoal').textContent=g.energy===null?'—':num(g.energy);
 const diff=g.energy===null?null:rounded(g.energy-t.energy);
 el('energyDifferenceLabel').textContent=diff!==null&&diff<0?'Above goal':'Remaining';
 el('energyRemaining').textContent=diff===null?'—':num(Math.abs(diff));
 el('energyNote').textContent=g.energy===null?'No energy goal set. You can still log your meals.':'Your logged energy and current goal are shown above.';
 const macro=el('macroCards');macro.replaceChildren();
 for(const [k,m] of Object.entries(M)){
   const box=mk('div','macro-card'),r=mk('div','fitness-ring');
   ring(r,t[k],g[k],'g',m.color);
   box.append(r,mk('h4','',m.label),mk('p','',g[k]===null?'No goal set':num(t[k])+' / '+num(g[k])+' g'));
   macro.append(box);
 }
 const comp=el('macroComposition'),legend=el('macroLegend');
 comp.replaceChildren();legend.replaceChildren();
 const weights={protein:t.protein*4,carbs:t.carbs*4,fat:t.fat*9},sum=Object.values(weights).reduce((a,b)=>a+b,0);
 for(const [k,m] of Object.entries(M)){
   const pct=sum?weights[k]/sum*100:0;const segment=mk('div');segment.style.width=pct+'%';segment.style.background=m.color;comp.append(segment);
   const item=mk('span'),dot=mk('i');dot.style.background=m.color;item.append(dot,document.createTextNode(m.label+' '+Math.round(pct)+'%'));legend.append(item);
 }
 comp.setAttribute('aria-label',sum?'Approximate macro energy distribution: '+Object.entries(M).map(([k,m])=>m.label+' '+Math.round(weights[k]/sum*100)+'%').join(', '):'No macro energy logged');
 renderLog();
}
function renderLog(){
 const container=el('foodEntries');container.replaceChildren();const all=entries();
 if(!all.length){container.append(mk('div','food-empty','No food logged for this day yet. Add a meal whenever you’re ready.'));return}
 for(const meal of MEALS){
  const list=all.filter(e=>e.meal===meal);if(!list.length)continue;
  const group=mk('section','meal-group'),heading=mk('div','meal-group-title',meal);const actions=mk('div','meal-actions'),save=mk('button','outline','Save meal');save.type='button';save.onclick=()=>openSaveMeal(meal,list);actions.append(mk('span','',num(totals(list).energy)+' kcal'),save);heading.append(actions);group.append(heading);
  for(const entry of list){
   const row=mk('div','food-row'),name=mk('div','food-name'),btn=mk('button','outline','Edit');
   name.append(mk('strong','',entry.name),mk('small','',num(entry.protein)+'g P · '+num(entry.carbs)+'g C · '+num(entry.fat)+'g F'+(entry.estimated?' · estimated kcal':'')));
   btn.type='button';btn.setAttribute('aria-label','Edit '+entry.name);btn.onclick=()=>openFood(entry);
   row.append(name,mk('span','food-kcal',num(entry.energy)+' kcal'),btn);group.append(row);
  }
  container.append(group);
 }
}
function selectTab(tab){
 active=tab;
 for(const [name,view] of [['planner','plannerView'],['fitness','fitnessView'],['workout','workoutView'],['expenses','expensesView'],['reminders','remindersView']]){
  const button=el(name+'Tab'),on=tab===name;
  button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));el(view).hidden=!on;
 }
 el('exportBtn').hidden=tab!=='planner';el('importBtn').hidden=tab!=='planner';
 if(tab==='fitness')render();
}
el('plannerTab').onclick=()=>selectTab('planner');el('fitnessTab').onclick=()=>selectTab('fitness');el('workoutTab').onclick=()=>selectTab('workout');el('expensesTab').onclick=()=>selectTab('expenses');el('remindersTab').onclick=()=>selectTab('reminders');
function go(d){if(validDate(d)){day=d;render()}}
el('fitnessPrev').onclick=()=>go(add(day,-1));el('fitnessNext').onclick=()=>go(add(day,1));el('fitnessToday').onclick=()=>go(today());el('fitnessDate').onchange=e=>go(e.target.value);
const cap=s=>s[0].toUpperCase()+s.slice(1);
el('fitnessGoalsBtn').onclick=()=>{
 for(const k of fields)el('goal'+cap(k)).value=data.goals[k]??'';
 el('fitnessGoalsDialog').showModal()
};
el('closeFitnessGoals').onclick=()=>el('fitnessGoalsDialog').close();
el('fitnessGoalsForm').onsubmit=e=>{
 e.preventDefault();const n={};
 for(const k of fields){const input=el('goal'+cap(k));n[k]=input.value===''?null:Number(input.value);if(n[k]!==null&&(!finite(n[k])||n[k]<=0)){toast('Enter a positive goal or leave it blank.');return}}
 data.goals=n;persist();render();el('fitnessGoalsDialog').close();toast('Goals saved')
};
function openFood(entry=null){
 editing=entry?.id||null;
 el('foodModalTitle').textContent=editing?'Edit food entry':'Log food';el('foodModalDate').textContent=dateLabel(day);
 el('foodName').value=entry?.name||'';el('foodMeal').value=entry?.meal||'Lunch';
 for(const k of ['protein','carbs','fat'])el('food'+cap(k)).value=entry?.[k]??'';
 el('foodEnergy').value=entry&&!entry.estimated?entry.energy:'';
 el('deleteFood').hidden=!editing;el('saveFoodOption').checked=false;resetScan();estimate();el('foodDialog').showModal()
}
function estimate(){
 const inputs=['Protein','Carbs','Fat'].map(k=>el('food'+k).value);
 el('foodEstimate').textContent=inputs.every(x=>x!=='')?'Estimated energy from macros: '+num(kcal(...inputs.map(Number)))+' kcal. Use label calories if available.':'Enter macro amounts to estimate energy.';
}
for(const k of ['Protein','Carbs','Fat'])el('food'+k).oninput=estimate;
el('foodBtn').onclick=()=>openFood();el('foodBtn2').onclick=()=>openFood();el('closeFood').onclick=()=>el('foodDialog').close();
el('foodForm').onsubmit=e=>{
 e.preventDefault();const n={id:editing||uid(),name:el('foodName').value.trim(),meal:el('foodMeal').value};
 if(!n.name){toast('Enter a food or meal name.');return}
 for(const k of ['protein','carbs','fat']){const raw=el('food'+cap(k)).value;n[k]=Number(raw);if(raw===''||!finite(n[k])){toast('Enter a valid amount for each macro.');return}}
 n.estimated=el('foodEnergy').value==='';n.energy=n.estimated?kcal(n.protein,n.carbs,n.fat):Number(el('foodEnergy').value);
 if(!finite(n.energy)){toast('Enter a valid energy value.');return}
 data.entries[day]=[...entries().filter(x=>x.id!==n.id),n];const save=el('saveFoodOption').checked;if(save)addFavourite(n.name,[n]);const saved=persist();render();el('foodDialog').close();if(saved)toast(save?'Logged and saved for reuse':editing?'Entry updated':'Food logged')
};
el('deleteFood').onclick=()=>{if(!editing)return;data.entries[day]=entries().filter(x=>x.id!==editing);persist();render();el('foodDialog').close();toast('Entry removed')};
function downloadJson(){const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:'weekblocks-fitness-v1',...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-nutrition.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)}
el('fitnessExport').onclick=downloadJson;el('fitnessImport').onclick=()=>el('fitnessFile').click();
el('fitnessFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!validState(x))throw Error('invalid');if(confirm('Replace saved nutrition goals, food logs and favourites with this backup?')){data={goals:x.goals,entries:x.entries,saved:x.saved||[]};if(persist()){render();toast('Nutrition backup restored')}}}catch{toast('This is not a valid nutrition backup.')}finally{el('fitnessFile').value=''}};

let scanRun=0,previewUrl=null,mealToSave=[];
const scanFields=['energy','protein','carbs','fat'];
function scanStatus(msg,error=false){const node=el('labelScanStatus');node.textContent=msg;node.hidden=!msg;node.classList.toggle('scan-error',error)}
function resetScan(){
 ++scanRun;if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}
 el('labelPreview').removeAttribute('src');el('labelPreview').hidden=true;el('labelReview').hidden=true;el('labelText').value='';el('labelColumn').value='0';el('labelBasis').value='';el('labelAmount').value='';el('labelAmountTitle').textContent='Amount eaten (g / ml)';
 for(const k of scanFields)el('label'+cap(k)).value='';
 el('labelCamera').disabled=false;el('labelUpload').disabled=false;scanStatus('')
}
el('foodDialog').addEventListener('close',resetScan);
el('labelCamera').onclick=()=>el('labelCameraFile').click();el('labelUpload').onclick=()=>el('labelUploadFile').click();
function readLabel(){
 const result=globalThis.WeekblocksNutritionScan.parse(el('labelText').value,Number(el('labelColumn').value));
 for(const k of scanFields)el('label'+cap(k)).value=result[k]??'';
 const count=scanFields.filter(k=>result[k]!==null).length;
 scanStatus(count?'Review '+count+' detected value'+(count===1?'':'s')+' and fill in any missing fields.':'No reliable values detected. Enter them from the photo manually.',!count)
}
el('labelReparse').onclick=readLabel;
el('labelColumn').onchange=readLabel;
el('labelBasis').onchange=()=>{const serving=el('labelBasis').value==='1';el('labelAmount').value=el('labelBasis').value?(serving?'1':'100'):'';el('labelAmountTitle').textContent=serving?'Servings eaten':'Amount eaten (g / ml)'};
async function scanLabel(file){
 resetScan();const run=scanRun;
 if(!file)return;if(file.size>25000000){scanStatus('Choose an image smaller than 25 MB.',true);return}
 previewUrl=URL.createObjectURL(file);el('labelPreview').src=previewUrl;el('labelPreview').hidden=false;el('labelReview').hidden=false;el('labelCamera').disabled=true;el('labelUpload').disabled=true;scanStatus('Preparing scanner… first use may take a moment.');
 try{
  const result=await globalThis.WeekblocksNutritionScan.scan(file,(status,p)=>{if(run===scanRun)scanStatus((status==='recognizing text'?'Reading label':status.replace(/^./,s=>s.toUpperCase()))+(p===null?'':' '+Math.round(p*100)+'%')+'…')});
  if(run!==scanRun)return;
  el('labelText').value=result;readLabel()
 }catch{if(run===scanRun)scanStatus('Could not read the photo. Try a clearer JPEG/PNG or enter the values manually.',true)}
 finally{if(run===scanRun){el('labelCamera').disabled=false;el('labelUpload').disabled=false}}
}
for(const id of ['labelCameraFile','labelUploadFile'])el(id).onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)scanLabel(file)};
el('labelApply').onclick=()=>{
 const amount=Number(el('labelAmount').value),basis=Number(el('labelBasis').value),ratio=amount/basis;
 if(!basis||!Number.isFinite(ratio)||ratio<=0){scanStatus('Choose the label basis and amount you ate.',true);return}
 const vals={};
 for(const k of scanFields){const input=el('label'+cap(k));if(input.value===''){if(k==='energy'){vals[k]='';continue}scanStatus('Please verify all three macro values before copying.',true);return}const v=Number(input.value);if(!finite(v)||!finite(v*ratio)){scanStatus('Enter a valid label value.',true);return}vals[k]=k==='energy'?Math.round(v*ratio):rounded(v*ratio)}
 for(const k of scanFields)el('food'+cap(k)).value=vals[k];
 estimate();el('labelReview').hidden=true;scanStatus('Verified values copied. Add a food name, then save the entry.')
};
function addFavourite(name,items){
 const snapshot=items.map(e=>({...e}));
 const key=x=>JSON.stringify(x.items.map(({id,...e})=>e));
 const next={id:uid(),name,items:snapshot};
 if(!data.saved.some(x=>x.name===name&&key(x)===key(next)))data.saved.push(next)
}
function renderSaved(){
 el('savedFoodDate').textContent=dateLabel(day);
 const list=el('savedFoodsList');list.replaceChildren();
 if(!data.saved.length){list.append(mk('div','food-empty','Save a food when logging it, or use Save meal beside any meal in your diary.'));return}
 for(const favourite of data.saved){
  const row=mk('div','saved-food-row'),info=mk('div','saved-food-info'),t=totals(favourite.items);
  info.append(mk('strong','',favourite.name),mk('small','',favourite.items.length+' '+(favourite.items.length===1?'entry':'entries')+' · '+num(t.energy)+' kcal · '+num(t.protein)+'g P · '+num(t.carbs)+'g C · '+num(t.fat)+'g F'));
  const remove=mk('button','saved-remove','Remove');remove.type='button';remove.onclick=()=>{if(confirm('Remove '+favourite.name+' from saved foods?')){data.saved=data.saved.filter(x=>x.id!==favourite.id);if(persist())toast('Saved item removed');renderSaved()}};
  const choices=mk('div','saved-food-choices'),meal=mk('select');meal.setAttribute('aria-label','Meal for '+favourite.name);for(const m of MEALS){const opt=mk('option','',m);opt.value=m;meal.append(opt)}meal.value=favourite.items[0].meal;
  const add=mk('button','primary','+ Log');add.type='button';add.onclick=()=>{data.entries[day]=[...entries(),...favourite.items.map(e=>({...e,id:uid(),meal:meal.value}))];const saved=persist();render();el('savedFoodsDialog').close();if(saved)toast(favourite.name+' logged')};
  choices.append(meal,add);row.append(info,remove,choices);list.append(row)
 }
}
el('savedFoodsBtn').onclick=()=>{renderSaved();el('savedFoodsDialog').showModal()};el('savedFoodsClose').onclick=()=>el('savedFoodsDialog').close();
function openSaveMeal(meal,list){mealToSave=list.map(e=>({...e}));el('savedMealName').value=meal;el('saveMealSummary').textContent=list.length+' '+(list.length===1?'entry':'entries')+' · '+num(totals(list).energy)+' kcal';el('saveMealDialog').showModal()}
el('saveMealClose').onclick=()=>el('saveMealDialog').close();el('saveMealForm').onsubmit=e=>{e.preventDefault();const name=el('savedMealName').value.trim();if(!name||!mealToSave.length)return;addFavourite(name,mealToSave);const saved=persist();el('saveMealDialog').close();if(saved)toast(name+' saved for reuse')};

globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=validState;
selectTab('planner');render();
})();
