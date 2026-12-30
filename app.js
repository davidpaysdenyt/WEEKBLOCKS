'use strict';
const $=id=>document.getElementById(id);
const C={
 paid:{label:'Client work',bg:'#dfe5fa',fg:'#414e91',bc:'#bec9ee',hours:4,default:'Client work / Alloy (provisional)'},
 business:{label:'Business development',bg:'#e7e0f5',fg:'#694f9a',bc:'#d8c8ec',hours:1,default:'Outreach & applications'},
 solo:{label:'Solo music',bg:'#f8e6b8',fg:'#785a15',bc:'#e9d296',hours:3,default:'Solo music'},
 band:{label:'Vanarin',bg:'#f9dcd5',fg:'#a54b3f',bc:'#f0bdb0',hours:3,default:'Vanarin — album session'},
 gym:{label:'Gym',bg:'#d8eee4',fg:'#316b53',bc:'#aed7c5',hours:1,default:'Gym'},
 health:{label:'Health & mobility',bg:'#dff1ed',fg:'#23776f',bc:'#b7ded4',hours:.5,default:'Prescribed mobility routine'},
 rest:{label:'Downtime & meals',bg:'#f0e8d9',fg:'#826c48',bc:'#e3d6bd',hours:1,default:'Rest / personal time'},
 other:{label:'Other commitments',bg:'#ebeaf0',fg:'#605b75',bc:'#dad7e4',hours:1,default:'Other commitment'}
};
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], short=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], START=7*60,END=23*60;
const key='weekblocks-v1';const id=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
function iso(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function date(s){return new Date(s+'T12:00:00')}
function add(s,n){let d=date(s);d.setDate(d.getDate()+n);return iso(d)}
const tz=globalThis.WeekblocksTZ;
function zone(){return tz.valid(data.timezone)?data.timezone:'Europe/Rome'}
function todayKey(){return tz.dateKey(new Date(),zone())}
function monday(){let t=date(todayKey());t.setDate(t.getDate()-(t.getDay()+6)%7);return iso(t)}
const fmt=(m)=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const parse=t=>{let [h,m]=t.split(':').map(Number);return h*60+m};
const minutesLabel=m=>[Math.floor(m/60)?Math.floor(m/60)+'h':'',m%60?m%60+'m':''].filter(Boolean).join(' ')||'0m';
const duration=n=>minutesLabel(Math.round(n*60));
const colors=(el,c)=>{let k=C[c]||C.other;el.style.setProperty('--bg',k.bg);el.style.setProperty('--fg',k.fg);el.style.setProperty('--bc',k.bc)};
function element(tag,className,txt){let x=document.createElement(tag);if(className)x.className=className;if(txt!==undefined)x.textContent=txt;return x}
function sample(){const a=[];const put=(day,start,end,cat,title,notes='')=>a.push({id:id(),day,start:parse(start),end:parse(end),cat,title,notes});
 for(let d=0;d<5;d++){put(d,'08:30','09:00','health','Health / mobility','Only the routine cleared by your clinician, or use this time for an easy start.');put(d,'15:00','19:00','paid','Client work / Alloy (provisional)','Illustrative overlap; actual contract hours not confirmed.');put(d,'19:00','21:00','rest','Evening — yours');}
 for(let d of [0,2,4]){put(d,'09:00','12:00','band','Vanarin — album session','Placeholder; move to match the band.');put(d,'12:00','13:00','gym','Gym');put(d,'13:00','14:00','rest','Lunch');}
 for(let d of [1,3]){put(d,'09:00','12:00','solo','Solo music');put(d,'12:00','13:00','rest','Lunch');put(d,'13:00','14:00','business','Outreach & applications');}
 put(5,'10:00','11:00','gym','Gym / flexible');put(5,'14:00','17:00','rest','Enjoy your Saturday');put(6,'10:00','11:00','business','Weekly reset / planning');put(6,'14:00','18:00','rest','Sunday — protected downtime');return a;}
function defaultTemplates(){return Object.entries(C).map(([cat,c])=>({id:'default-'+cat,cat,title:c.label,minutes:c.hours*60,notes:''}))}
function validTemplates(a){return Array.isArray(a)&&new Set(a.map(t=>t?.id)).size===a.length&&a.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&!!t.title.trim()&&t.title.length<=80&&Object.hasOwn(C,t.cat)&&Number.isInteger(t.minutes)&&t.minutes>=5&&t.minutes<=END-START&&t.minutes%5===0&&typeof t.notes==='string'&&t.notes.length<=400)}
function templates(){return data.templates??defaultTemplates()}
let data={timezone:'Europe/Rome',week:'2027-01-04',weeks:{'2027-01-04':sample()}},undoStack=[],mode=innerWidth<=700?'day':'week',selectedDay=0,editing=null,drag=null,toastTimer;
try{let saved=localStorage.getItem(key);if(saved){let parsed=JSON.parse(saved);if(valid(parsed))data=parsed;}}catch{}
function valid(x){return x&&typeof x==='object'&&(x.timezone===undefined||tz.valid(x.timezone))&&/^\d{4}-\d{2}-\d{2}$/.test(x.week)&&!isNaN(date(x.week))&&(x.templates===undefined||validTemplates(x.templates))&&x.weeks&&Object.entries(x.weeks).every(([k,a])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&!isNaN(date(k))&&Array.isArray(a)&&a.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.notes==='string'&&Object.hasOwn(C,e.cat)&&Number.isInteger(e.day)&&e.day>=0&&e.day<=6&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=START&&e.end<=END&&e.start<e.end))}
function events(){return data.weeks[data.week]||[]}
function save(){try{localStorage.setItem(key,JSON.stringify(data));$('saveStatus').textContent='Saved on this device'}catch{$('saveStatus').textContent='Storage unavailable — export a backup'}}
function checkpoint(){undoStack.push(JSON.stringify(data));if(undoStack.length>30)undoStack.shift();$('undo').disabled=false}
function change(list,msg){checkpoint();data.weeks[data.week]=list;save();render();if(msg)toast(msg)}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2700)}
function go(w){data.week=w;save();render()}
function conflict(e,list=events()){return list.find(x=>x.id!==e.id&&x.day===e.day&&e.start<x.end&&e.end>x.start)}
// Swap the start positions, preserving both durations and every other block.
function swapPlan(a,b,list){
 if(!a||!b||a.id===b.id)return {ok:false,reason:'Choose a different block.'};
 const first={...a,day:b.day,start:b.start,end:b.start+(a.end-a.start)};
 const second={...b,day:a.day,start:a.start,end:a.start+(b.end-b.start)};
 if(first.start<START||second.start<START||first.end>END||second.end>END)
  return {ok:false,reason:'One block would extend beyond the calendar.'};
 const next=list.map(x=>x.id===a.id?first:x.id===b.id?second:x);
 const hit=conflict(first,next)||conflict(second,next);
 if(hit)return {ok:false,reason:'The swap would overlap '+hit.title+'.'};
 return {ok:true,list:next,first,second};
}
function performSwap(a,b){
 const plan=swapPlan(a,b,events());
 if(!plan.ok){toast(plan.reason+' Schedule unchanged.');return false;}
 selectedDay=plan.first.day;change(plan.list,'Blocks swapped — durations preserved');return true;
}
function clearDropMarks(){
 document.querySelectorAll('.swap-ready,.swap-blocked,.dragover,.touch-slot,.touch-day-target').forEach(x=>{x.classList.remove('swap-ready','swap-blocked','dragover','touch-slot','touch-day-target');x.style.removeProperty('--drop-top');x.removeAttribute('data-drop-time')});
}
function dropTarget(node,col){
 const hit=node?.closest?.('.event');
 return hit&&col.contains(hit)?events().find(x=>x.id===hit.dataset.eventId):null;
}
function calendarSlot(col,y){
 const r=col.getBoundingClientRect();
 return Math.min(END-5,Math.max(START,START+Math.floor((y-r.top)/r.height*((END-START)/5))*5));
}
function dropStart(current,col,y){
 const len=current.event?current.event.end-current.event.start:current.template.minutes;
 return Math.min(END-len,calendarSlot(col,y));
}
function applyCalendarDrop(current,col,node,y){
 if(!current||!col)return;const day=Number(col.dataset.day),st=dropStart(current,col,y);selectedDay=day;
 if(current.event){
  const old=events().find(e=>e.id===current.event.id);if(!old)return;
  const target=dropTarget(node,col);
  if(target){if(target.id!==old.id)performSwap(old,target);return}
  const ne={...old,day,start:st,end:st+old.end-old.start},overlap=conflict(ne);
  if(overlap){toast('That overlaps '+overlap.title+'. Choose an empty time or drop directly on the block.');return}
  if(old.day===day&&old.start===st)return;
  change(events().map(x=>x.id===old.id?ne:x),'Block moved');
 }else if(current.template)addFromTemplate(current.template,day,st);
}
function markCalendarDrop(current,col,node,y,showSlot=false){
 clearDropMarks();col.classList.add('dragover');const target=dropTarget(node,col);
 if(current.event&&target&&target.id!==current.event.id){
  node.closest('.event').classList.add(swapPlan(current.event,target,events()).ok?'swap-ready':'swap-blocked');
 }else if(showSlot){
  const start=dropStart(current,col,y);col.style.setProperty('--drop-top',((start-START)/(END-START)*100)+'%');
  col.dataset.dropTime=fmt(start);col.classList.add('touch-slot');
 }
}
// Native HTML drag-and-drop is unreliable on iOS. Use a non-passive touch move
// only after a short hold, leaving swipes and normal taps alone.
const touchPrimary=matchMedia('(pointer: coarse)').matches;
let touchDrag=null,lastTouchDrop=null;
const holdDelay=300,moveTolerance=10;
function touchPoint(list,ident){return Array.from(list||[]).find(t=>t.identifier===ident)}
function suppressTouchClick(e){
 if(!lastTouchDrop||Date.now()-lastTouchDrop.at>450)return;
 if(Math.hypot(e.clientX-lastTouchDrop.x,e.clientY-lastTouchDrop.y)<28){e.preventDefault();e.stopImmediatePropagation();lastTouchDrop=null}
}
document.addEventListener('click',suppressTouchClick,true);
function touchHit(g){return document.elementFromPoint(g.x,g.y)}
function touchFeedback(g){
 if(touchDrag!==g||!g.active)return;
 g.ghost.style.left=g.x+'px';g.ghost.style.top=g.y+'px';
 const node=touchHit(g),col=node?.closest('.daycol'),dayTab=node?.closest('#dayTabs button');
 if(col){markCalendarDrop(g.payload,col,node,g.y,true);const target=dropTarget(node,col);g.caption.textContent=g.payload.event&&target&&target.id!==g.payload.event.id?(swapPlan(g.payload.event,target,events()).ok?'Swap with '+target.title:'Cannot swap here'):days[Number(col.dataset.day)]+' · '+fmt(dropStart(g.payload,col,g.y))}
 else{clearDropMarks();if(dayTab){dayTab.classList.add('touch-day-target');g.caption.textContent='Drop to choose time on '+days[Number(dayTab.dataset.day)]}else g.caption.textContent='Drag onto calendar'}
}
function edgeSpeed(pos,low,high,edge=48){
 if(pos>=low&&pos<low+edge)return -Math.ceil(13*(low+edge-pos)/edge);
 if(pos<=high&&pos>high-edge)return Math.ceil(13*(pos-(high-edge))/edge);
 return 0;
}
function autoScroll(g){
 if(touchDrag!==g||!g.active)return;
 const scroller=document.querySelector('.calendar-scroll'),r=scroller?.getBoundingClientRect();
 let verticalMoved=false;
 if(r&&g.x>=r.left&&g.x<=r.right&&g.y>=Math.max(0,r.top)&&g.y<=Math.min(innerHeight,r.bottom)){
  const dx=edgeSpeed(g.x,r.left,r.right),dy=edgeSpeed(g.y,Math.max(0,r.top),Math.min(innerHeight,r.bottom));
  const before=scroller.scrollTop;scroller.scrollTop+=dy;scroller.scrollLeft+=dx;verticalMoved=scroller.scrollTop!==before;
 }
 if(!verticalMoved){const dy=edgeSpeed(g.y,0,innerHeight,70);if(dy)window.scrollBy(0,dy)}
 touchFeedback(g);g.frame=requestAnimationFrame(()=>autoScroll(g));
}
function beginTouch(g){
 if(touchDrag!==g)return;g.active=true;g.source.classList.add('touch-drag-source');
 const block=g.payload.event||g.payload.template;const ghost=element('div','touch-drag-ghost');colors(ghost,block.cat);
 ghost.setAttribute('aria-hidden','true');ghost.append(element('strong','',block.title));g.caption=element('small','','Drag onto calendar');ghost.append(g.caption);g.ghost=ghost;document.body.append(ghost);document.body.classList.add('touch-dragging');touchFeedback(g);g.frame=requestAnimationFrame(()=>autoScroll(g));
}
function finishTouch(g,commit){
 if(touchDrag!==g)return;clearTimeout(g.timer);cancelAnimationFrame(g.frame);const active=g.active;
 const node=active&&commit?touchHit(g):null,col=node?.closest('.daycol'),dayTab=node?.closest('#dayTabs button');
 g.source.classList.remove('touch-drag-source');g.source.draggable=g.wasDraggable;g.ghost?.remove();document.body.classList.remove('touch-dragging');clearDropMarks();touchDrag=null;
 if(!active)return;lastTouchDrop={at:Date.now(),x:g.x,y:g.y};
 if(!commit)return;
 if(col)applyCalendarDrop(g.payload,col,node,g.y);
 else if(dayTab){const day=Number(dayTab.dataset.day),event=g.payload.event;
  if(event){if(day!==event.day)openEditor({...event,day})}
  else addFromTemplate(g.payload.template,day,firstFree(day,g.payload.template.minutes));
 }else toast('Drag cancelled — calendar unchanged');
}
function bindTouchDrag(source,payload){
 source.addEventListener('touchstart',ev=>{
  if(touchDrag){if(ev.touches.length!==1)finishTouch(touchDrag,false);return}if(ev.touches.length!==1)return;const t=ev.changedTouches[0];if(!t)return;
  const g={source,payload,ident:t.identifier,x:t.clientX,y:t.clientY,startX:t.clientX,startY:t.clientY,active:false,handle:!!ev.target.closest?.('.grip,.touch-handle'),wasDraggable:source.draggable};
  source.draggable=false;touchDrag=g;g.timer=setTimeout(()=>beginTouch(g),holdDelay);
 },{passive:true});
 source.addEventListener('touchmove',ev=>{
  const g=touchDrag;if(!g||g.source!==source)return;
  if(ev.touches.length!==1){finishTouch(g,false);return}
  const t=touchPoint(ev.touches,g.ident);if(!t)return;g.x=t.clientX;g.y=t.clientY;
  if(!g.active){if(Math.hypot(g.x-g.startX,g.y-g.startY)<=moveTolerance)return;if(!g.handle){finishTouch(g,false);return}clearTimeout(g.timer);beginTouch(g)}
  if(ev.cancelable)ev.preventDefault();touchFeedback(g);
 },{passive:false});
 source.addEventListener('touchend',ev=>{
  const g=touchDrag;if(!g||g.source!==source)return;const t=touchPoint(ev.changedTouches,g.ident);if(!t)return;
  g.x=t.clientX;g.y=t.clientY;if(g.active&&ev.cancelable)ev.preventDefault();
  // A stationary long press never moves a block or opens the editor.
  finishTouch(g,Math.hypot(g.x-g.startX,g.y-g.startY)>moveTolerance);
 },{passive:false});
 source.addEventListener('touchcancel',()=>{if(touchDrag?.source===source)finishTouch(touchDrag,false)},{passive:true});
 source.addEventListener('contextmenu',ev=>{if(touchPrimary||touchDrag?.source===source)ev.preventDefault()});
}
window.addEventListener('blur',()=>{if(touchDrag)finishTouch(touchDrag,false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&touchDrag)finishTouch(touchDrag,false)});
function stats(){let tot={};for(let e of events())tot[e.cat]=(tot[e.cat]||0)+(e.end-e.start)/60;
 const arr=[['Paid work',tot.paid||0,C.paid.fg,'Client delivery'],['Business',tot.business||0,C.business.fg,'Pipeline & planning'],['Music',(tot.solo||0)+(tot.band||0),C.band.fg,duration(tot.band||0)+' Vanarin · '+duration(tot.solo||0)+' solo'],['Health',(tot.gym||0)+(tot.health||0),C.gym.fg,'Gym & mobility'],['Downtime',tot.rest||0,C.rest.fg,'Explicitly protected']];
 $('stats').replaceChildren();for(let [label,h,c,n] of arr){let x=element('div','stat'),t=element('div','stat-title'),d=element('span','dot');d.style.background=c;t.append(d,document.createTextNode(label));x.append(t,element('strong','',duration(h)),element('small','',n));$('stats').append(x)}
 const used=Object.values(tot).reduce((a,b)=>a+b,0);$('weekSubtitle').textContent=duration(used)+' planned · '+duration(Math.max(0,112-used))+' unallocated (7am–11pm)';
}
function palette(){
 const root=$('palette');root.replaceChildren();
 for(const t of templates()){
  const wrap=element('div','template-brick');colors(wrap,t.cat);
  const b=element('button','brick');b.type='button';b.draggable=!touchPrimary;b.title='Add '+t.title;
  b.append(element('span','grip','⠿'));let label=element('span','template-label');
  label.append(element('strong','',t.title),element('small','',minutesLabel(t.minutes)+' block'));b.append(label);
  b.onclick=()=>addFromTemplate(t,selectedDay,firstFree(selectedDay,t.minutes));
  b.ondragstart=e=>{drag={template:t};e.dataTransfer.setData('text/plain',t.id);e.dataTransfer.effectAllowed='copy'};
  b.ondragend=()=>{drag=null;clearDropMarks()};bindTouchDrag(b,{template:t});
  const edit=element('button','template-edit','✎');edit.type='button';edit.title='Edit '+t.title+' template';edit.setAttribute('aria-label',edit.title);edit.onclick=()=>openTemplateEditor(t);
  wrap.append(b,edit);root.append(wrap)
 }
 if(!templates().length)root.append(element('p','hint','No templates yet. Create one below.'));
}
function addFromTemplate(t,day,start){start=Math.max(START,Math.min(start,END-t.minutes));openEditor({cat:t.cat,day,start,end:start+t.minutes,title:t.title,notes:t.notes})}
function firstFree(day,d){for(let start=9*60;start+d<=END;start+=5){if(!conflict({day,start,end:start+d}))return start}return Math.max(START,END-d)}
let templateEditing=null;
function openTemplateEditor(t){
 templateEditing=t?.id??null;$('templateModalTitle').textContent=t?'Edit template':'New template';
 $('templateName').value=t?.title??'';$('templateCategory').value=t?.cat??'other';$('templateMinutes').value=t?.minutes??60;$('templateNotes').value=t?.notes??'';
 $('templateDelete').hidden=!t;$('templateError').textContent='';$('templateEditor').showModal();$('templateName').focus();
}
function updateTemplates(next,msg){checkpoint();data.templates=next;save();palette();toast(msg)}
$('templateForm').onsubmit=e=>{
 e.preventDefault();const t={id:templateEditing??id(),title:$('templateName').value.trim(),cat:$('templateCategory').value,minutes:Number($('templateMinutes').value),notes:$('templateNotes').value.trim()};
 if(!validTemplates([t])){$('templateError').textContent='Enter a name and a duration of 5–960 minutes, in 5-minute increments.';return}
 const next=templateEditing?templates().map(x=>x.id===templateEditing?t:x):[...templates(),t];
 updateTemplates(next,templateEditing?'Template updated':'Template created');$('templateEditor').close()
};
$('templateDelete').onclick=()=>{if(templateEditing&&confirm('Delete this reusable template? Scheduled blocks will stay unchanged.')){updateTemplates(templates().filter(t=>t.id!==templateEditing),'Template removed');$('templateEditor').close()}};
$('templateClose').onclick=()=>$('templateEditor').close();
function setMode(m){mode=m;renderCalendar()}
function render(){let a=date(data.week),b=date(add(data.week,6));const month=d=>d.toLocaleDateString('en-GB',{month:'long'});$('weekTitle').textContent=a.getMonth()===b.getMonth()?a.getDate()+'–'+b.getDate()+' '+month(b)+' '+b.getFullYear():a.getDate()+' '+month(a)+' – '+b.getDate()+' '+month(b)+' '+b.getFullYear();stats();palette();renderCalendar()}
function renderCalendar(){$('timezoneBtn').textContent=zone().replaceAll('_',' ');let cal=$('calendar');cal.replaceChildren();cal.className='cal'+(mode==='day'?' single':'');$('weekView').classList.toggle('on',mode==='week');$('dayView').classList.toggle('on',mode==='day');$('dayTabs').hidden=mode!=='day';$('dayTabs').replaceChildren();for(let i=0;i<7;i++){let b=element('button',i===selectedDay?'on':'',short[i]);b.append(element('small','',date(add(data.week,i)).getDate()));b.dataset.day=i;b.onclick=()=>{selectedDay=i;renderCalendar()};$('dayTabs').append(b)}
 const show=mode==='day'?[selectedDay]:[0,1,2,3,4,5,6];cal.append(element('div','corner',tz.short(data.week,zone())));for(let i of show){let hd=element('div','dayhead'+(i>=5?' weekend':'')+(add(data.week,i)===todayKey()?' today':''));hd.append(element('small','',mode==='day'?days[i]:short[i]),element('b','',date(add(data.week,i)).getDate()));cal.append(hd)}
 let time=element('div','timecol');for(let h=7;h<23;h++){let l=element('span','time-label',String(h).padStart(2,'0')+':00');l.style.top=((h-7)/16*100)+'%';time.append(l)}cal.append(time);
 for(let i of show){let col=element('div','daycol'+(i>=5?' weekend':''));col.dataset.day=i;let slot=e=>calendarSlot(col,e.clientY);
 col.onclick=e=>{if(e.target!==col)return;selectedDay=i;openEditor({day:i,start:slot(e),cat:'other',title:''})};
 col.ondragover=e=>{if(!drag)return;e.preventDefault();markCalendarDrop(drag,col,e.target,e.clientY);e.dataTransfer.dropEffect=drag.event?'move':'copy'};
 col.ondragleave=e=>{if(!col.contains(e.relatedTarget))clearDropMarks()};
 col.ondrop=e=>{e.preventDefault();clearDropMarks();if(!drag)return;const current=drag;drag=null;applyCalendarDrop(current,col,e.target,e.clientY)};
 for(let e of events().filter(e=>e.day===i).sort((a,b)=>a.start-b.start)){let block=element('button','event'+(e.end-e.start<=60?' short':'')+(e.end-e.start<=25?' tiny':''));colors(block,e.cat);block.style.top=((e.start-START)/(END-START)*100)+'%';block.style.height='calc('+((e.end-e.start)/(END-START)*100)+'% - 2px)';block.append(element('strong','',e.title),element('small','',fmt(e.start)+'–'+fmt(e.end)));const handle=element('span','touch-handle','⠿');handle.setAttribute('aria-hidden','true');block.append(handle);block.title=e.title+' · '+fmt(e.start)+'–'+fmt(e.end)+(e.notes?' · '+e.notes:'');block.setAttribute('aria-label',block.title);block.dataset.eventId=e.id;block.draggable=!touchPrimary;block.onclick=ev=>{ev.stopPropagation();selectedDay=i;openEditor(e)};block.ondragstart=ev=>{drag={event:e};ev.dataTransfer.setData('text/plain',e.id);ev.dataTransfer.effectAllowed='move';block.classList.add('dragging')};block.ondragend=()=>{drag=null;block.classList.remove('dragging');clearDropMarks()};bindTouchDrag(block,{event:e});col.append(block)}
 cal.append(col)}
}
function openEditor(e={}){editing=e.id||null;let cat=e.cat||'other',day=e.day??selectedDay,st=e.start??firstFree(day,C[cat].hours*60);$('modalTitle').textContent=editing?'Edit block':'Add block';$('eventTitle').value=e.title??C[cat].default;$('eventCategory').value=cat;$('eventDay').value=day;$('eventStart').value=fmt(st);$('eventEnd').value=fmt(e.end??Math.min(END,st+C[cat].hours*60));$('eventNotes').value=e.notes||'';$('formError').textContent='';$('deleteBlock').hidden=!editing;$('duplicateBlock').hidden=!editing;$('swapBlock').hidden=!editing;$('editor').showModal();$('eventTitle').focus()}
function readForm(){return {id:editing||id(),title:$('eventTitle').value.trim(),cat:$('eventCategory').value,day:Number($('eventDay').value),start:parse($('eventStart').value),end:parse($('eventEnd').value),notes:$('eventNotes').value.trim()}}
function check(e){if(!e.title)return 'Give your block a name.';if(!(e.start>=START&&e.end<=END&&e.end>e.start))return 'Choose a valid time between 07:00 and 23:00.';if(e.start%5||e.end%5)return 'Use five-minute increments.';let o=conflict(e);if(o)return 'This overlaps “'+o.title+'”. Move one of the blocks first.';return ''}
$('editForm').onsubmit=e=>{e.preventDefault();let n=readForm(),err=check(n);if(err){$('formError').textContent=err;return}let list=events().filter(x=>x.id!==n.id);list.push(n);selectedDay=n.day;change(list,editing?'Block updated':'Block added');$('editor').close()};
$('deleteBlock').onclick=()=>{if(editing){change(events().filter(x=>x.id!==editing),'Block removed');$('editor').close()}};
$('duplicateBlock').onclick=()=>{let n=readForm();editing=null;$('modalTitle').textContent='Duplicate block';$('deleteBlock').hidden=true;$('duplicateBlock').hidden=true;$('swapBlock').hidden=true;$('eventDay').value=(n.day+1)%7;$('formError').textContent='Change the day or time, then save your copy.'};
let swapSource=null;
$('swapBlock').onclick=()=>{
 const source=events().find(x=>x.id===editing);if(!source)return;
 const candidates=events().filter(x=>x.id!==source.id).sort((a,b)=>a.day-b.day||a.start-b.start);
 const choice=$('swapTarget');choice.replaceChildren();let count=0;
 for(const target of candidates){const plan=swapPlan(source,target,events());if(!plan.ok)continue;
  const option=element('option','',short[target.day]+' '+fmt(target.start)+'–'+fmt(target.end)+' — '+target.title);option.value=target.id;choice.append(option);count++;
 }
 if(!count){$('formError').textContent='No other block can swap with this one without a conflict.';return}
 swapSource=source.id;$('swapSummary').textContent=source.title+' · '+short[source.day]+' '+fmt(source.start)+'–'+fmt(source.end);
 $('editor').close();$('swapDialog').showModal();
};
$('closeSwap').onclick=()=>$('swapDialog').close();
$('confirmSwap').onclick=()=>{
 const source=events().find(x=>x.id===swapSource),target=events().find(x=>x.id===$('swapTarget').value);
 if(performSwap(source,target))$('swapDialog').close();
};
$('eventCategory').onchange=()=>{if(!$('eventTitle').value.trim())$('eventTitle').value=C[$('eventCategory').value].default};
for(let [k,c] of Object.entries(C)){let o=element('option','',c.label);o.value=k;$('eventCategory').append(o);$('templateCategory').append(o.cloneNode(true))}days.forEach((d,i)=>{let o=element('option','',d);o.value=i;$('eventDay').append(o)});
$('closeModal').onclick=()=>$('editor').close();$('prev').onclick=()=>go(add(data.week,-7));$('next').onclick=()=>go(add(data.week,7));$('today').onclick=()=>{selectedDay=(date(todayKey()).getDay()+6)%7;go(monday())};$('newBlock').onclick=()=>openEditor();$('custom').onclick=()=>openTemplateEditor();$('weekView').onclick=()=>setMode('week');$('dayView').onclick=()=>setMode('day');
$('undo').onclick=()=>{if(!undoStack.length)return;data=JSON.parse(undoStack.pop());$('undo').disabled=!undoStack.length;save();render();toast('Change undone')};
$('template').onclick=()=>{if(!events().length||confirm('Replace this week with the example schedule?'))change(sample(),'Example week loaded')};
$('clear').onclick=()=>{if(events().length&&confirm('Clear all blocks for this week?'))change([],'Week cleared')};
$('copyWeek').onclick=()=>{let prev=data.weeks[add(data.week,-7)];if(!prev||!prev.length){toast('Previous week has no blocks to copy.');return}if(!events().length||confirm('Replace this week with a copy of the previous week?'))change(prev.map(e=>({...e,id:id()})),'Previous week copied')};
function download(name,content,type){let a=element('a');let url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportBtn').onclick=()=>$('exportDialog').showModal();$('closeExport').onclick=()=>$('exportDialog').close();
$('downloadJSON').onclick=()=>{download('weekblocks-backup.json',JSON.stringify(data,null,2),'application/json');$('exportDialog').close()};
const esc=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
$('downloadICS').onclick=()=>{let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Weekblocks//Planner//EN','CALSCALE:GREGORIAN','X-WR-TIMEZONE:'+zone()];let stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');for(let e of events()){let d=add(data.week,e.day),t=n=>tz.utc(d,n,zone()).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');lines.push('BEGIN:VEVENT','UID:'+e.id+'@weekblocks.local','DTSTAMP:'+stamp,'DTSTART:'+t(e.start),'DTEND:'+t(e.end),'SUMMARY:'+esc(e.title),'DESCRIPTION:'+esc(C[e.cat].label+(e.notes?' — '+e.notes:'')),'END:VEVENT')}lines.push('END:VCALENDAR','');download('weekblocks-'+data.week+'.ics',lines.join('\r\n'),'text/calendar;charset=utf-8');$('exportDialog').close()};
$('printWeek').onclick=()=>{$('exportDialog').close();let old=mode;mode='week';renderCalendar();window.print();mode=old;renderCalendar()};
$('importBtn').onclick=()=>$('fileInput').click();$('fileInput').onchange=async()=>{let f=$('fileInput').files[0];if(!f)return;try{let n=JSON.parse(await f.text());if(!valid(n))throw Error('invalid');if(confirm('Replace all saved weeks with this backup?')){checkpoint();data=n;save();render();toast('Backup restored')}}catch{toast('This is not a valid Weekblocks backup.')}finally{$('fileInput').value=''}};
function timezonePreview(){const z=$('timezoneSelect').value;if(tz.valid(z))$('timezonePreview').textContent='Selected time: '+new Intl.DateTimeFormat('en-GB',{timeZone:z,dateStyle:'medium',timeStyle:'short'}).format(new Date())}
$('timezoneBtn').onclick=()=>{const select=$('timezoneSelect');select.replaceChildren();for(const z of [...new Set([...tz.zones(),zone()])].sort()){const o=element('option','',z.replaceAll('_',' '));o.value=z;select.append(o)}select.value=zone();$('timezoneDevice').textContent='Your device: '+tz.device().replaceAll('_',' ');timezonePreview();$('timezoneDialog').showModal()};
$('timezoneSelect').onchange=timezonePreview;$('timezoneUseDevice').onclick=()=>{$('timezoneSelect').value=tz.device();timezonePreview()};$('timezoneClose').onclick=()=>$('timezoneDialog').close();
$('timezoneForm').onsubmit=e=>{e.preventDefault();const z=$('timezoneSelect').value;if(!tz.valid(z))return;data.timezone=z;save();render();$('timezoneDialog').close();toast('Calendar timezone updated')};
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[key]=valid;
save();render();
