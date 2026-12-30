'use strict';
(()=>{
const el=id=>document.getElementById(id),KEY='weekblocks-workouts-v1';
const GROUPS={
 'Chest':[
 'Barbell Bench Press|bench|bench press|flat bench press','Incline Barbell Bench Press|incline bench','Decline Barbell Bench Press','Dumbbell Bench Press|flat dumbbell press','Incline Dumbbell Press|incline db press','Decline Dumbbell Press','Machine Chest Press|chest press','Incline Machine Press','Smith Machine Bench Press','Smith Machine Incline Press','Close-Grip Bench Press|close grip bench','Floor Press','Dumbbell Fly|dumbbell flyes','Incline Dumbbell Fly','Cable Fly|cable crossover','Low-to-High Cable Fly','High-to-Low Cable Fly','Pec Deck|machine fly|butterfly','Push-Up|pushup|press up','Incline Push-Up','Decline Push-Up','Chest Dip|dips'],
 'Back':[
 'Pull-Up|pullup|overhand pull up','Chin-Up|chinup|underhand pull up','Assisted Pull-Up','Assisted Chin-Up','Lat Pulldown|lat pull down|pulldown','Wide-Grip Lat Pulldown','Close-Grip Lat Pulldown','Neutral-Grip Lat Pulldown','Single-Arm Lat Pulldown','Straight-Arm Pulldown|cable pullover','Seated Cable Row|cable row','Wide-Grip Cable Row','Single-Arm Cable Row','Barbell Bent-Over Row|barbell row|bent over row','Pendlay Row','Dumbbell Row|one arm row','Chest-Supported Dumbbell Row','Machine Row','T-Bar Row|landmine row','Meadows Row','Inverted Row|australian pull up','Dumbbell Pullover','Cable Pullover','Dumbbell Shrug|shrugs','Barbell Shrug','Back Extension|hyperextension','Reverse Hyperextension'],
 'Shoulders':[
 'Barbell Overhead Press|military press|ohp','Seated Barbell Shoulder Press','Dumbbell Shoulder Press|shoulder press|db press','Seated Dumbbell Shoulder Press','Arnold Press','Machine Shoulder Press','Smith Machine Shoulder Press','Landmine Press','Dumbbell Lateral Raise|side raise|lateral raise','Cable Lateral Raise','Machine Lateral Raise','Front Raise','Cable Front Raise','Rear Delt Fly|reverse fly','Reverse Pec Deck|rear delt machine','Cable Rear Delt Fly','Face Pull|facepull','Upright Row','Y Raise','Band Pull-Apart'],
 'Biceps':[
 'Barbell Curl|bicep curl|biceps curl','EZ-Bar Curl|ez curl','Dumbbell Curl','Alternating Dumbbell Curl','Hammer Curl','Cross-Body Hammer Curl','Incline Dumbbell Curl','Preacher Curl','Machine Preacher Curl','Cable Curl','Bayesian Cable Curl','Concentration Curl','Spider Curl','Reverse Curl','Zottman Curl','Wrist Curl','Reverse Wrist Curl'],
 'Triceps':[
 'Cable Triceps Pushdown|tricep pushdown|pushdown','Rope Triceps Pushdown|rope pushdown','Straight-Bar Triceps Pushdown','Single-Arm Cable Pushdown','Overhead Cable Triceps Extension','Dumbbell Overhead Triceps Extension','EZ-Bar Skull Crusher|skullcrusher|skull crushers','Dumbbell Skull Crusher','Lying Triceps Extension|french press','Dumbbell Triceps Kickback','Bench Dip','Triceps Dip|dip','Assisted Dip','Diamond Push-Up'],
 'Legs & glutes':[
 'Barbell Back Squat|squat|back squat','Barbell Front Squat|front squat','Goblet Squat','Hack Squat','Smith Machine Squat','Belt Squat','Sissy Squat','Box Squat','Zercher Squat','Split Squat','Bulgarian Split Squat|bulgarian squat|rear foot elevated split squat','Leg Press|45 degree leg press','Single-Leg Press','Horizontal Leg Press','Leg Extension','Seated Leg Curl','Lying Leg Curl|hamstring curl','Standing Leg Curl','Nordic Hamstring Curl','Conventional Deadlift|deadlift','Sumo Deadlift','Trap Bar Deadlift|hex bar deadlift','Romanian Deadlift|rdl','Dumbbell Romanian Deadlift|db rdl','Single-Leg Romanian Deadlift','Stiff-Leg Deadlift','Rack Pull','Good Morning','Barbell Hip Thrust|hip thrust','Machine Hip Thrust','Dumbbell Hip Thrust','Glute Bridge','Single-Leg Glute Bridge','Cable Glute Kickback|kickback','Hip Abduction Machine|hip abductor','Hip Adduction Machine|hip adductor','Walking Lunge|lunges','Reverse Lunge','Forward Lunge','Side Lunge|lateral lunge','Step-Up|step up','Cossack Squat','Standing Calf Raise|calf raise','Seated Calf Raise','Leg Press Calf Raise','Donkey Calf Raise','Tibialis Raise','Kettlebell Swing','Cable Pull-Through'],
 'Core':[
 'Plank|front plank','Side Plank','Dead Bug','Bird Dog','Crunch','Cable Crunch','Machine Ab Crunch','Reverse Crunch','Sit-Up','Hanging Knee Raise','Hanging Leg Raise','Captain’s Chair Leg Raise|captain chair','Lying Leg Raise','Russian Twist','Bicycle Crunch','Mountain Climber','Ab Wheel Rollout|ab rollout','Stability Ball Rollout','Pallof Press','Cable Wood Chop|woodchopper','Hollow Hold','Flutter Kick','Scissor Kick','Heel Touch','Farmer’s Carry|farmers carry|farmer walk','Suitcase Carry'],
 'Cardio & conditioning':[
 'Treadmill Walking','Incline Treadmill Walking','Treadmill Running','Stationary Bike|exercise bike','Indoor Cycling|spin bike','Rowing Machine|row erg','Elliptical Trainer|cross trainer','Stair Climber|stairmaster','Ski Erg','Assault Bike|air bike','Jump Rope|skipping','Burpee','Jumping Jack','Sled Push','Sled Pull','Battle Ropes','Box Jump','Kettlebell Clean','Kettlebell Snatch','Kettlebell Goblet Squat','Medicine Ball Slam','Wall Ball'],
 'Mobility & warm-up':[
 'Cat-Cow','Thoracic Rotation','Open Book Rotation','Thoracic Extension','Wall Slide','Wall Angel','Band External Rotation','Band Internal Rotation','Shoulder Dislocates|band pass through','Scapular Push-Up','Scapular Pull-Up','Hip Flexor Stretch','Hamstring Stretch','Calf Stretch','Ankle Mobility','90/90 Hip Switch','Hip Circles','Glute Stretch','Child’s Pose','Foam Rolling','Dynamic Warm-Up']
};
const catalog=Object.entries(GROUPS).flatMap(([category,items])=>items.map(s=>{let [name,...aliases]=s.split('|');return {name,category,aliases}}));
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const empty=()=>({active:0,routines:Array.from({length:4},(_,i)=>({name:'Workout '+(i+1),exercises:[]}))});
function validState(s){
 return !!s&&Number.isInteger(s.active)&&s.active>=0&&s.active<4&&Array.isArray(s.routines)&&s.routines.length===4&&s.routines.every(r=>r&&typeof r.name==='string'&&r.name.trim()!==''&&r.name.length<=60&&Array.isArray(r.exercises)&&r.exercises.every(e=>e&&typeof e.id==='string'&&typeof e.name==='string'&&e.name.trim()!==''&&e.name.length<=100&&typeof e.category==='string'&&['weight','reps','notes'].every(k=>typeof e[k]==='string'&&e[k].length<=(k==='notes'?1000:60))&&(e.sets===undefined||typeof e.sets==='string'&&e.sets.length<=60)));
}
function withSets(state){return {...state,routines:state.routines.map(r=>({...r,exercises:r.exercises.map(e=>({...e,sets:e.sets??''}))}))}}
let data=empty(),suggested=[],highlight=-1;
try{const raw=localStorage.getItem(KEY);if(raw){const saved=JSON.parse(raw);if(validState(saved))data=withSets(saved)}}catch{}
const routine=()=>data.routines[data.active];
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));el('workoutSave').textContent='Routines saved on this device';return true}catch{el('workoutSave').textContent='Storage unavailable — export your routines';return false}}
function notify(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2500)}
function allExercises(){
 const known=new Set(catalog.map(x=>normalize(x.name)));
 return [...catalog,...data.routines.flatMap(r=>r.exercises).filter(e=>{const n=normalize(e.name);if(known.has(n))return false;known.add(n);return true}).map(e=>({name:e.name,category:e.category||'Custom',aliases:[]}))];
}
function search(query,list){
 const q=normalize(query);if(!q)return [];
 const words=q.split(' ');
 return list.map(x=>{
  const n=normalize(x.name),a=x.aliases.map(normalize),c=normalize(x.category);let score=Infinity;
  if(n===q)score=0;else if(a.includes(q))score=1;else if(n.startsWith(q))score=2;else if(a.some(t=>t.startsWith(q)))score=3;else if(n.includes(q)||a.some(t=>t.includes(q)))score=4;else if(words.every(w=>(n+' '+a.join(' ')+' '+c).includes(w)))score=5;
  return {x,score};
 }).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score||a.x.name.length-b.x.name.length||a.x.name.localeCompare(b.x.name)).slice(0,8).map(x=>x.x);
}
function closeSuggestions(){el('exerciseSuggestions').hidden=true;el('exerciseSearch').setAttribute('aria-expanded','false');el('exerciseSearch').removeAttribute('aria-activedescendant');suggested=[];highlight=-1}
function showSuggestions(){
 const raw=el('exerciseSearch').value.trim(),box=el('exerciseSuggestions');
 if(!raw){closeSuggestions();return}
 suggested=search(raw,allExercises());highlight=-1;
 if(!suggested.some(e=>[e.name,...e.aliases].map(normalize).includes(normalize(raw))))suggested.push({name:raw,category:'Custom',aliases:[],custom:true});
 box.replaceChildren();suggested.forEach((e,i)=>{
  const item=mk('div','suggestion'+(e.custom?' custom':'')),n=mk('span','',e.custom?'Add “'+e.name+'”':e.name);item.id='exerciseSuggestion'+i;item.setAttribute('role','option');item.setAttribute('aria-selected','false');item.append(n,mk('small','',e.custom?'Custom exercise':e.category));
  item.addEventListener('click',()=>addExercise(e));box.append(item)
 });
 box.hidden=!suggested.length;el('exerciseSearch').setAttribute('aria-expanded',String(!!suggested.length))
}
function moveHighlight(n){
 if(!suggested.length)return;highlight=(n+suggested.length)%suggested.length;
 [...el('exerciseSuggestions').children].forEach((a,i)=>{a.classList.toggle('selected',i===highlight);a.setAttribute('aria-selected',String(i===highlight))});
 const focused=el('exerciseSuggestion'+highlight);if(focused){el('exerciseSearch').setAttribute('aria-activedescendant',focused.id);focused.scrollIntoView({block:'nearest'})}
}
function addExercise(ex){
 if(!ex?.name?.trim())return;
 routine().exercises.push({id:uid(),name:ex.name.trim().slice(0,100),category:ex.category||'Custom',weight:'',sets:'',reps:'',notes:''});
 el('exerciseSearch').value='';closeSuggestions();persist();render();notify('Exercise added');
}
function renderTabs(){
 const tabs=el('routineTabs');tabs.replaceChildren();
 data.routines.forEach((r,i)=>{
  const button=mk('button','routine-tab'+(i===data.active?' active':'')),icon=mk('span','routine-icon',String(i+1)),info=mk('span','routine-info');
  button.type='button';button.setAttribute('aria-pressed',String(i===data.active));button.setAttribute('aria-label',r.name+', '+r.exercises.length+' exercises');
  info.append(mk('strong','',r.name),mk('small','',r.exercises.length+(r.exercises.length===1?' exercise':' exercises')));button.append(icon,info);
  button.onclick=()=>{data.active=i;el('exerciseSearch').value='';closeSuggestions();persist();render()};tabs.append(button)
 });
 const n=routine().exercises.length;el('routineCount').textContent=n+(n===1?' exercise':' exercises');
}
function field(entry,key,label,placeholder,textarea=false){
 const wrap=mk('label','exercise-field'+(textarea?' notes':''),label),input=mk(textarea?'textarea':'input');
 input.value=entry[key]??'';input.placeholder=placeholder;input.maxLength=textarea?1000:60;input.setAttribute('aria-label',label+' for '+entry.name);
 if(textarea)input.rows=2;else {input.type='text';if(key==='sets')input.inputMode='numeric'}
 input.oninput=()=>{entry[key]=input.value;persist()};
 wrap.append(input);return wrap;
}
function action(txt,label,fn,disabled=false,remove=false){const b=mk('button','outline'+(remove?' remove-exercise':''),txt);b.setAttribute('aria-label',label);b.title=label;b.type='button';b.disabled=disabled;b.onclick=fn;return b}
function reorder(i,delta){let a=routine().exercises,j=i+delta;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];persist();render()}
function render(){
 renderTabs();el('routineName').value=routine().name;
 const list=el('exerciseList');list.replaceChildren();
 if(!routine().exercises.length){list.append(mk('div','exercise-empty','This routine is empty. Search for an exercise above to start building it.'));return;}
 routine().exercises.forEach((e,i)=>{
  const row=mk('article','exercise-row'),label=mk('div','exercise-label'),name=mk('div','exercise-identity');
  name.append(mk('strong','',e.name),mk('small','',e.category));label.append(mk('span','exercise-number',String(i+1)),name);
  const a=mk('div','exercise-actions');a.append(
    action('↑','Move '+e.name+' up',()=>reorder(i,-1),i===0),
    action('↓','Move '+e.name+' down',()=>reorder(i,1),i===routine().exercises.length-1),
    action('×','Remove '+e.name,()=>{routine().exercises.splice(i,1);persist();render();notify('Exercise removed')},false,true)
  );
  row.append(label,field(e,'weight','Weight','kg / BW'),field(e,'sets','Sets','Sets'),field(e,'reps','Reps','Reps / range'),field(e,'notes','Improvement notes','Form, progress, next session…',true),a);
  list.append(row)
 });
}
el('routineName').oninput=e=>{routine().name=e.target.value.trim()||'Workout '+(data.active+1);persist();renderTabs()};
el('routineName').onblur=()=>el('routineName').value=routine().name;
el('exerciseSearch').oninput=showSuggestions;
el('exerciseSearch').onfocus=()=>{if(el('exerciseSearch').value.trim())showSuggestions()};
el('exerciseSearch').onkeydown=e=>{
 if(e.key==='ArrowDown'&&suggested.length){e.preventDefault();moveHighlight(highlight+1)}
 else if(e.key==='ArrowUp'&&suggested.length){e.preventDefault();moveHighlight(highlight<0?suggested.length-1:highlight-1)}
 else if(e.key==='Escape'){closeSuggestions()}
 else if(e.key==='Enter'&&highlight>=0&&suggested[highlight]){e.preventDefault();addExercise(suggested[highlight])}
};
el('exerciseForm').onsubmit=e=>{
 e.preventDefault();const raw=el('exerciseSearch').value.trim();if(!raw){el('exerciseSearch').focus();return}
 const exact=allExercises().find(x=>[x.name,...x.aliases].map(normalize).includes(normalize(raw)));
 addExercise(exact||{name:raw,category:'Custom'})
};
document.addEventListener('pointerdown',e=>{if(!el('exerciseForm').contains(e.target))closeSuggestions()});
el('exercisePool').textContent=catalog.length+' exercises in the library. You can also add your own.';
function backup(){const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-workouts.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)}
el('workoutExport').onclick=backup;el('workoutImport').onclick=()=>el('workoutFile').click();
el('workoutFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!validState(x))throw Error('invalid');if(confirm('Replace your four saved routines with this backup?')){data=withSets({active:x.active,routines:x.routines});persist();render();notify('Workout routines restored')}}catch{notify('This is not a valid workout backup.')}finally{el('workoutFile').value=''}};
render();
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=validState;
})();
