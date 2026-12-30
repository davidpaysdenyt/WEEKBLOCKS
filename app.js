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
const duration=n=>Number.isInteger(n)?n+'h':n.toFixed(1)+'h';
const colors=(el,c)=>{let k=C[c]||C.other;el.style.setProperty('--bg',k.bg);el.style.setProperty('--fg',k.fg);el.style.setProperty('--bc',k.bc)};
function element(tag,className,txt){let x=document.createElement(tag);if(className)x.className=className;if(txt!==undefined)x.textContent=txt;return x}
function sample(){const a=[];const put=(day,start,end,cat,title,notes='')=>a.push({id:id(),day,start:parse(start),end:parse(end),cat,title,notes});
 for(let d=0;d<5;d++){put(d,'08:30','09:00','health','Health / mobility','Only the routine cleared by your clinician, or use this time for an easy start.');put(d,'15:00','19:00','paid','Client work / Alloy (provisional)','Illustrative overlap; actual contract hours not confirmed.');put(d,'19:00','21:00','rest','Evening — yours');}
 for(let d of [0,2,4]){put(d,'09:00','12:00','band','Vanarin — album session','Placeholder; move to match the band.');put(d,'12:00','13:00','gym','Gym');put(d,'13:00','14:00','rest','Lunch');}
 for(let d of [1,3]){put(d,'09:00','12:00','solo','Solo music');put(d,'12:00','13:00','rest','Lunch');put(d,'13:00','14:00','business','Outreach & applications');}
 put(5,'10:00','11:00','gym','Gym / flexible');put(5,'14:00','17:00','rest','Enjoy your Saturday');put(6,'10:00','11:00','business','Weekly reset / planning');put(6,'14:00','18:00','rest','Sunday — protected downtime');return a;}
let data={timezone:'Europe/Rome',week:'2027-01-04',weeks:{'2027-01-04':sample()}},undoStack=[],mode=innerWidth<=700?'day':'week',selectedDay=0,editing=null,drag=null,toastTimer;
try{let saved=localStorage.getItem(key);if(saved){let parsed=JSON.parse(saved);if(valid(parsed))data=parsed;}}catch{}
function valid(x){return x&&typeof x==='object'&&(x.timezone===undefined||tz.valid(x.timezone))&&/^\d{4}-\d{2}-\d{2}$/.test(x.week)&&!isNaN(date(x.week))&&x.weeks&&Object.entries(x.weeks).every(([k,a])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&!isNaN(date(k))&&Array.isArray(a)&&a.every(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.notes==='string'&&Object.hasOwn(C,e.cat)&&Number.isInteger(e.day)&&e.day>=0&&e.day<=6&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=START&&e.end<=END&&e.start<e.end))}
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
 document.querySelectorAll('.swap-ready,.swap-blocked,.dragover').forEach(x=>x.classList.remove('swap-ready','swap-blocked','dragover'));
}
function dropTarget(ev,col){
 const hit=ev.target.closest?.('.event');
 return hit&&col.contains(hit)?events().find(x=>x.id===hit.dataset.eventId):null;
}

function stats(){let tot={};for(let e of events())tot[e.cat]=(tot[e.cat]||0)+(e.end-e.start)/60;
 const arr=[['Paid work',tot.paid||0,C.paid.fg,'Client delivery'],['Business',tot.business||0,C.business.fg,'Pipeline & planning'],['Music',(tot.solo||0)+(tot.band||0),C.band.fg,duration(tot.band||0)+' Vanarin · '+duration(tot.solo||0)+' solo'],['Health',(tot.gym||0)+(tot.health||0),C.gym.fg,'Gym & mobility'],['Downtime',tot.rest||0,C.rest.fg,'Explicitly protected']];
 $('stats').replaceChildren();for(let [label,h,c,n] of arr){let x=element('div','stat'),t=element('div','stat-title'),d=element('span','dot');d.style.background=c;t.append(d,document.createTextNode(label));x.append(t,element('strong','',duration(h)),element('small','',n));$('stats').append(x)}
 const used=Object.values(tot).reduce((a,b)=>a+b,0);$('weekSubtitle').textContent=duration(used)+' planned · '+duration(Math.max(0,112-used))+' unallocated (7am–11pm)';
}
function palette(){for(let [cat,c] of Object.entries(C)){let b=element('button','brick');colors(b,cat);b.draggable=true;b.append(element('span','grip','⠿'));let s=element('span');s.append(element('strong','',c.label),element('small','',duration(c.hours)+' block'));b.append(s);b.onclick=()=>openEditor({cat,day:selectedDay,start:firstFree(selectedDay,c.hours*60),title:c.default});b.ondragstart=e=>{drag={cat};e.dataTransfer.setData('text/plain',cat);e.dataTransfer.effectAllowed='copy'};b.ondragend=()=>drag=null;$('palette').append(b)}}
function firstFree(day,d){for(let start=9*60;start+d<=END;start+=30){if(!conflict({day,start,end:start+d}))return start}return Math.max(START,END-d)}
function setMode(m){mode=m;renderCalendar()}
function render(){let a=date(data.week),b=date(add(data.week,6));const month=d=>d.toLocaleDateString('en-GB',{month:'long'});$('weekTitle').textContent=a.getMonth()===b.getMonth()?a.getDate()+'–'+b.getDate()+' '+month(b)+' '+b.getFullYear():a.getDate()+' '+month(a)+' – '+b.getDate()+' '+month(b)+' '+b.getFullYear();stats();renderCalendar()}
function renderCalendar(){$('timezoneBtn').textContent=zone().replaceAll('_',' ');let cal=$('calendar');cal.replaceChildren();cal.className='cal'+(mode==='day'?' single':'');$('weekView').classList.toggle('on',mode==='week');$('dayView').classList.toggle('on',mode==='day');$('dayTabs').hidden=mode!=='day';$('dayTabs').replaceChildren();for(let i=0;i<7;i++){let b=element('button',i===selectedDay?'on':'',short[i]);b.append(element('small','',date(add(data.week,i)).getDate()));b.onclick=()=>{selectedDay=i;renderCalendar()};$('dayTabs').append(b)}
 const show=mode==='day'?[selectedDay]:[0,1,2,3,4,5,6];cal.append(element('div','corner',tz.short(data.week,zone())));for(let i of show){let hd=element('div','dayhead'+(i>=5?' weekend':'')+(add(data.week,i)===todayKey()?' today':''));hd.append(element('small','',mode==='day'?days[i]:short[i]),element('b','',date(add(data.week,i)).getDate()));cal.append(hd)}
 let time=element('div','timecol');for(let h=7;h<23;h++){let l=element('span','time-label',String(h).padStart(2,'0')+':00');l.style.top=((h-7)/16*100)+'%';time.append(l)}cal.append(time);
 for(let i of show){let col=element('div','daycol'+(i>=5?' weekend':''));col.dataset.day=i;let slot=e=>Math.min(END-30,Math.max(START,START+Math.floor((e.clientY-col.getBoundingClientRect().top)/col.getBoundingClientRect().height*32)*30));
 col.onclick=e=>{if(e.target!==col)return;selectedDay=i;openEditor({day:i,start:slot(e),cat:'other',title:''})};
 col.ondragover=e=>{
  if(!drag)return;e.preventDefault();
  clearDropMarks();col.classList.add('dragover');
  const target=dropTarget(e,col);
  if(drag.event&&target&&target.id!==drag.event.id){
   const hit=e.target.closest('.event');
   const valid=swapPlan(drag.event,target,events()).ok;
   hit.classList.add(valid?'swap-ready':'swap-blocked');
   // Keep the drop enabled so an impossible swap gives an explanatory message.
   e.dataTransfer.dropEffect='move';
  }else e.dataTransfer.dropEffect=drag.event?'move':'copy';
 };
 col.ondragleave=e=>{if(!col.contains(e.relatedTarget))clearDropMarks()};
 col.ondrop=e=>{
  e.preventDefault();clearDropMarks();if(!drag)return;
  const current=drag;drag=null;selectedDay=i;let st=slot(e);
  if(current.event){
   let old=current.event,target=dropTarget(e,col);
   if(target){if(target.id!==old.id)performSwap(old,target);return}
   let len=old.end-old.start;st=Math.min(END-len,st);
   let ne={...old,day:i,start:st,end:st+len};let overlap=conflict(ne);
   if(overlap){toast('That overlaps '+overlap.title+'. Choose an empty time or drop directly on the block.');return}
   change(events().map(x=>x.id===old.id?ne:x),'Block moved');
  }else openEditor({cat:current.cat,day:i,start:Math.min(st,END-C[current.cat].hours*60),title:C[current.cat].default});
 };
 for(let e of events().filter(e=>e.day===i).sort((a,b)=>a.start-b.start)){let block=element('button','event'+(e.end-e.start<=60?' short':''));colors(block,e.cat);block.style.top=((e.start-START)/(END-START)*100)+'%';block.style.height='calc('+((e.end-e.start)/(END-START)*100)+'% - 2px)';block.append(element('strong','',e.title),element('small','',fmt(e.start)+'–'+fmt(e.end)));block.title=e.title+' · '+fmt(e.start)+'–'+fmt(e.end)+(e.notes?' · '+e.notes:'');block.setAttribute('aria-label',block.title);block.dataset.eventId=e.id;block.draggable=true;block.onclick=ev=>{ev.stopPropagation();selectedDay=i;openEditor(e)};block.ondragstart=ev=>{drag={event:e};ev.dataTransfer.setData('text/plain',e.id);ev.dataTransfer.effectAllowed='move';block.classList.add('dragging')};block.ondragend=()=>{drag=null;block.classList.remove('dragging');clearDropMarks()};col.append(block)}
 cal.append(col)}
}
function openEditor(e={}){editing=e.id||null;let cat=e.cat||'other',day=e.day??selectedDay,st=e.start??firstFree(day,C[cat].hours*60);$('modalTitle').textContent=editing?'Edit block':'Add block';$('eventTitle').value=e.title??C[cat].default;$('eventCategory').value=cat;$('eventDay').value=day;$('eventStart').value=fmt(st);$('eventEnd').value=fmt(e.end??Math.min(END,st+C[cat].hours*60));$('eventNotes').value=e.notes||'';$('formError').textContent='';$('deleteBlock').hidden=!editing;$('duplicateBlock').hidden=!editing;$('swapBlock').hidden=!editing;$('editor').showModal();$('eventTitle').focus()}
function readForm(){return {id:editing||id(),title:$('eventTitle').value.trim(),cat:$('eventCategory').value,day:Number($('eventDay').value),start:parse($('eventStart').value),end:parse($('eventEnd').value),notes:$('eventNotes').value.trim()}}
function check(e){if(!e.title)return 'Give your block a name.';if(!(e.start>=START&&e.end<=END&&e.end>e.start))return 'Choose a valid time between 07:00 and 23:00.';if(e.start%30||e.end%30)return 'Use half-hour increments.';let o=conflict(e);if(o)return 'This overlaps “'+o.title+'”. Move one of the blocks first.';return ''}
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
for(let [k,c] of Object.entries(C)){let o=element('option','',c.label);o.value=k;$('eventCategory').append(o)}days.forEach((d,i)=>{let o=element('option','',d);o.value=i;$('eventDay').append(o)});
$('closeModal').onclick=()=>$('editor').close();$('prev').onclick=()=>go(add(data.week,-7));$('next').onclick=()=>go(add(data.week,7));$('today').onclick=()=>{selectedDay=(date(todayKey()).getDay()+6)%7;go(monday())};$('newBlock').onclick=()=>openEditor();$('custom').onclick=()=>openEditor({title:''});$('weekView').onclick=()=>setMode('week');$('dayView').onclick=()=>setMode('day');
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
palette();save();render();
