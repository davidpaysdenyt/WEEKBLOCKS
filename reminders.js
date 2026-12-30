'use strict';
(()=>{
const el=id=>document.getElementById(id), KEY='weekblocks-reminders-v1', kinds=['daily','monthly','general'];
const stages={starting:'Starting task',review:'Under review',complete:'Complete'}, stageKeys=Object.keys(stages);
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const validText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=200;
const empty=()=>({daily:[],monthly:[],general:[]});
function validState(s){if(!s||typeof s!=='object'||!kinds.every(k=>Array.isArray(s[k])&&s[k].every(e=>e&&typeof e.id==='string'&&validText(e.text)&&(stageKeys.includes(e.stage)||(e.stage===undefined&&typeof e.done==='boolean')))))return false;const ids=kinds.flatMap(k=>s[k].map(e=>e.id));return new Set(ids).size===ids.length}
function normalise(s){return Object.fromEntries(kinds.map(k=>[k,s[k].map(e=>{const stage=stageKeys.includes(e.stage)?e.stage:e.done?'complete':'starting';return {id:e.id,text:e.text,stage,done:stage==='complete'}})]))}
let data=empty(),editing=null,editingKind=null,cleared=empty();
try{const raw=localStorage.getItem(KEY);if(raw){const x=JSON.parse(raw);if(validState(x))data=normalise(x)}}catch{}
function notify(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));el('reminderSave').textContent='Reminders saved on this device only.';return true}catch{el('reminderSave').textContent='Storage unavailable — export a backup.';return false}}
function setStage(kind,entry,stage,control){
 if(!stageKeys.includes(stage))return;entry.stage=stage;entry.done=stage==='complete';const saved=persist();render();
 if(saved)notify(stage==='complete'?'Task completed':'Task moved to '+stages[stage].toLowerCase());
 const next=Array.from(el(kind+'ReminderList').querySelectorAll('[data-task-id]')).find(n=>n.dataset.taskId===entry.id&&n.dataset.taskControl===control);next?.focus()
}
function render(){
 let allOpen=0,allDone=0;
 for(const kind of kinds){
  const list=data[kind],done=list.filter(e=>e.stage==='complete').length,open=list.length-done;allOpen+=open;allDone+=done;
  el(kind+'ReminderCount').textContent=open+' open';el(kind+'ReminderClear').hidden=!done;el(kind+'ReminderUndo').hidden=!cleared[kind].length;
  el(kind+'ReminderClear').textContent=done?'Clear completed ('+done+')':'Clear completed';
  const target=el(kind+'ReminderList');target.replaceChildren();
  if(!list.length){target.append(mk('div','reminder-empty','Nothing on this list yet.'));continue}
  for(const entry of stageKeys.flatMap(stage=>list.filter(e=>e.stage===stage))){
   const row=mk('div','reminder-item'+(entry.stage==='complete'?' done':''));row.dataset.stage=entry.stage;
   const top=mk('div','reminder-item-top'),label=mk('label','reminder-check'),check=mk('input'),txt=mk('span','reminder-task-text',entry.text);
   check.type='checkbox';check.checked=entry.stage==='complete';check.dataset.taskId=entry.id;check.dataset.taskControl='check';check.setAttribute('aria-label','Mark '+entry.text+(check.checked?' incomplete':' complete'));check.onchange=()=>setStage(kind,entry,check.checked?'complete':'starting','check');
   label.append(check,txt);const edit=mk('button','reminder-edit','Edit');edit.type='button';edit.setAttribute('aria-label','Edit '+entry.text);edit.onclick=()=>openEdit(kind,entry);top.append(label,edit);
   const phase=mk('select','reminder-stage-select');phase.setAttribute('aria-label','Phase for '+entry.text);phase.dataset.taskId=entry.id;phase.dataset.taskControl='phase';
   for(const stage of stageKeys){const opt=mk('option','',stages[stage]);opt.value=stage;phase.append(opt)}phase.value=entry.stage;phase.onchange=()=>setStage(kind,entry,phase.value,'phase');
   const stageRow=mk('div','reminder-stage-row'),dot=mk('span','reminder-stage-dot');dot.setAttribute('aria-hidden','true');stageRow.append(dot,phase);
   row.append(top,stageRow);target.append(row)
  }
 }
 el('reminderOverview').textContent=allOpen+' '+(allOpen===1?'task':'tasks')+' remaining · '+allDone+' complete'
}
for(const kind of kinds){
 const input=el(kind+'ReminderInput');el(kind+'ReminderForm').onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!validText(text)){input.focus();return}data[kind].push({id:uid(),text,stage:'starting',done:false});const saved=persist();input.value='';render();input.focus();if(saved)notify('Reminder added')};
 // Clear immediately: there is no native confirmation prompt to be blocked by a mobile or embedded browser.
 el(kind+'ReminderClear').onclick=()=>{const complete=data[kind].filter(e=>e.stage==='complete');if(!complete.length)return;cleared[kind].push(...complete);data[kind]=data[kind].filter(e=>e.stage!=='complete');const saved=persist();render();if(saved)notify(complete.length+' completed '+(complete.length===1?'task':'tasks')+' cleared')};
 el(kind+'ReminderUndo').onclick=()=>{if(!cleared[kind].length)return;const ids=new Set(kinds.flatMap(k=>data[k].map(e=>e.id)));data[kind].push(...cleared[kind].filter(e=>!ids.has(e.id)));cleared[kind]=[];const saved=persist();render();if(saved)notify('Completed tasks restored')};
}
function openEdit(kind,entry){editing=entry.id;editingKind=kind;el('reminderEditText').value=entry.text;el('reminderEditKind').value=kind;el('reminderEditStage').value=entry.stage;el('reminderDialog').showModal()}
el('reminderClose').onclick=()=>el('reminderDialog').close();
el('reminderEditForm').onsubmit=e=>{e.preventDefault();const text=el('reminderEditText').value.trim(),kind=el('reminderEditKind').value,stage=el('reminderEditStage').value;if(!editing||!validText(text)||!kinds.includes(kind)||!stageKeys.includes(stage))return;const entry=data[editingKind].find(x=>x.id===editing);if(!entry)return;const next={...entry,text,stage,done:stage==='complete'};if(kind===editingKind)data[kind]=data[kind].map(x=>x.id===editing?next:x);else{data[editingKind]=data[editingKind].filter(x=>x.id!==editing);data[kind].push(next)}const saved=persist();el('reminderDialog').close();render();if(saved)notify('Reminder updated')};
el('reminderDelete').onclick=()=>{if(!editing||!confirm('Delete this reminder?'))return;data[editingKind]=data[editingKind].filter(x=>x.id!==editing);const saved=persist();el('reminderDialog').close();render();if(saved)notify('Reminder deleted')};
el('reminderExport').onclick=()=>{const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-reminders.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)};
el('reminderImport').onclick=()=>el('reminderFile').click();
el('reminderFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!validState(x))throw Error('invalid');if(confirm('Replace all saved reminders with this backup?')){data=normalise(x);cleared=empty();const saved=persist();render();if(saved)notify('Reminders restored')}}catch{notify('This is not a valid reminders backup.')}finally{el('reminderFile').value=''}};
render();
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=validState;
})();
