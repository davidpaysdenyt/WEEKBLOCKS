'use strict';
(()=>{
const el=id=>document.getElementById(id), KEY='weekblocks-reminders-v1', kinds=['daily','monthly','general'];
const stages={pending:'Not started',starting:'Starting task',review:'Under review',complete:'Complete'}, stageKeys=Object.keys(stages);
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const validText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=200;
const empty=()=>({daily:[],monthly:[],general:[]});
function validState(s){if(!s||typeof s!=='object'||!kinds.every(k=>Array.isArray(s[k])&&s[k].every(e=>e&&typeof e.id==='string'&&validText(e.text)&&(stageKeys.includes(e.stage)||(e.stage===undefined&&typeof e.done==='boolean')))))return false;const ids=kinds.flatMap(k=>s[k].map(e=>e.id));return new Set(ids).size===ids.length}
const isDone=e=>stageKeys.includes(e.stage)?e.stage==='complete':e.done===true;
function normalise(s){return Object.fromEntries(kinds.map(k=>[k,s[k].map(e=>{const done=isDone(e);return k==='general'?{id:e.id,text:e.text,done}:{id:e.id,text:e.text,stage:stageKeys.includes(e.stage)?e.stage:done?'complete':'pending',done}})]))}
function newEntry(kind,text){return kind==='general'?{id:uid(),text,done:false}:{id:uid(),text,stage:'pending',done:false}}
let data=empty(),editing=null,editingKind=null,cleared=empty();
try{const raw=localStorage.getItem(KEY);if(raw){const x=JSON.parse(raw);if(validState(x))data=normalise(x)}}catch{}
function notify(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));el('reminderSave').textContent='Reminders saved on this device only.';return true}catch{el('reminderSave').textContent='Storage unavailable — export a backup.';return false}}
function setStage(kind,entry,stage,control){
 if(!stageKeys.includes(stage))return;if(kind!=='general')entry.stage=stage;else delete entry.stage;entry.done=stage==='complete';const saved=persist();render();
 if(saved)notify(kind==='general'?(entry.done?'Reminder checked off':'Reminder reopened'):stage==='complete'?'Task completed':'Task moved to '+stages[stage].toLowerCase());
 const next=Array.from(el(kind+'ReminderList').querySelectorAll('[data-task-id]')).find(n=>n.dataset.taskId===entry.id&&n.dataset.taskControl===control);next?.focus()
}
function render(){
 let allOpen=0,allDone=0;
 for(const kind of kinds){
  const list=data[kind],done=list.filter(isDone).length,open=list.length-done;if(kind!=='general'){allOpen+=open;allDone+=done;}
  el(kind+'ReminderCount').textContent=open+' open';el(kind+'ReminderClear').hidden=!done;el(kind+'ReminderUndo').hidden=!cleared[kind].length;
  el(kind+'ReminderClear').textContent=done?'Clear completed ('+done+')':'Clear completed';
  const target=el(kind+'ReminderList');target.replaceChildren();
  if(!list.length){target.append(mk('div','reminder-empty','Nothing on this list yet.'));continue}
  const ordered=kind==='general'?[...list.filter(e=>!isDone(e)),...list.filter(isDone)]:stageKeys.flatMap(stage=>list.filter(e=>e.stage===stage));
  for(const entry of ordered){
   const row=mk('div','reminder-item'+(isDone(entry)?' done':''));if(kind!=='general')row.dataset.stage=entry.stage;
   const top=mk('div','reminder-item-top'),label=mk('label','reminder-check'),check=mk('input'),txt=mk('span','reminder-task-text',entry.text);
   check.type='checkbox';check.checked=isDone(entry);check.dataset.taskId=entry.id;check.dataset.taskControl='check';check.setAttribute('aria-label','Mark '+entry.text+(check.checked?' incomplete':' complete'));check.onchange=()=>setStage(kind,entry,check.checked?'complete':'pending','check');
   label.append(check,txt);const edit=mk('button','reminder-edit','Edit');edit.type='button';edit.setAttribute('aria-label','Edit '+entry.text);edit.onclick=()=>openEdit(kind,entry);top.append(label,edit);
   row.append(top);
   if(kind==='general'){target.append(row);continue}
   const phase=mk('select','reminder-stage-select');phase.setAttribute('aria-label','Phase for '+entry.text);phase.dataset.taskId=entry.id;phase.dataset.taskControl='phase';
   for(const stage of stageKeys){const opt=mk('option','',stages[stage]);opt.value=stage;phase.append(opt)}phase.value=entry.stage;phase.onchange=()=>setStage(kind,entry,phase.value,'phase');
   const stageRow=mk('div','reminder-stage-row'),dot=mk('span','reminder-stage-dot');dot.setAttribute('aria-hidden','true');stageRow.append(dot,phase);
   row.append(stageRow);target.append(row)
  }
 }
 el('reminderOverview').textContent=allOpen+' '+(allOpen===1?'task':'tasks')+' remaining · '+allDone+' complete'
}
for(const kind of kinds){
 const input=el(kind+'ReminderInput');el(kind+'ReminderForm').onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!validText(text)){input.focus();return}data[kind].push(newEntry(kind,text));const saved=persist();input.value='';render();input.focus();if(saved)notify('Reminder added')};
 // Clear immediately: there is no native confirmation prompt to be blocked by a mobile or embedded browser.
 el(kind+'ReminderClear').onclick=()=>{const complete=data[kind].filter(isDone);if(!complete.length)return;cleared[kind].push(...complete);data[kind]=data[kind].filter(e=>!isDone(e));const saved=persist();render();if(saved)notify(complete.length+' completed '+(complete.length===1?'task':'tasks')+' cleared')};
 el(kind+'ReminderUndo').onclick=()=>{if(!cleared[kind].length)return;const ids=new Set(kinds.flatMap(k=>data[k].map(e=>e.id)));data[kind].push(...cleared[kind].filter(e=>!ids.has(e.id)));cleared[kind]=[];const saved=persist();render();if(saved)notify('Completed tasks restored')};
}
function syncEditStage(){const general=el('reminderEditKind').value==='general';el('reminderEditPhaseLabel').hidden=general;el('reminderEditStage').disabled=general}
el('reminderEditKind').onchange=syncEditStage;
function openEdit(kind,entry){editing=entry.id;editingKind=kind;el('reminderEditText').value=entry.text;el('reminderEditKind').value=kind;el('reminderEditStage').value=kind==='general'?(isDone(entry)?'complete':'pending'):entry.stage;syncEditStage();el('reminderDialog').showModal()}
el('reminderClose').onclick=()=>el('reminderDialog').close();
el('reminderEditForm').onsubmit=e=>{e.preventDefault();const text=el('reminderEditText').value.trim(),kind=el('reminderEditKind').value,stage=el('reminderEditStage').value;if(!editing||!validText(text)||!kinds.includes(kind)||!stageKeys.includes(stage))return;const entry=data[editingKind].find(x=>x.id===editing);if(!entry)return;const next=kind==='general'?{id:entry.id,text,done:stage==='complete'}:{id:entry.id,text,stage,done:stage==='complete'};if(kind===editingKind)data[kind]=data[kind].map(x=>x.id===editing?next:x);else{data[editingKind]=data[editingKind].filter(x=>x.id!==editing);data[kind].push(next)}const saved=persist();el('reminderDialog').close();render();if(saved)notify('Reminder updated')};
el('reminderDelete').onclick=()=>{if(!editing||!confirm('Delete this reminder?'))return;data[editingKind]=data[editingKind].filter(x=>x.id!==editing);const saved=persist();el('reminderDialog').close();render();if(saved)notify('Reminder deleted')};
el('reminderExport').onclick=()=>{const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-reminders.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)};
el('reminderImport').onclick=()=>el('reminderFile').click();
el('reminderFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!validState(x))throw Error('invalid');if(confirm('Replace all saved reminders with this backup?')){data=normalise(x);cleared=empty();const saved=persist();render();if(saved)notify('Reminders restored')}}catch{notify('This is not a valid reminders backup.')}finally{el('reminderFile').value=''}};
render();
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=validState;
})();
