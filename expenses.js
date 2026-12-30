'use strict';
(()=>{
const el=id=>document.getElementById(id), KEY='weekblocks-expenses-v1';
const mk=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=k=>p.find(x=>x.type===k).value;return get('year')+'-'+get('month')+'-'+get('day')};
const validMonth=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&Number(s.slice(0,4))>=1;
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&validMonth(s.slice(0,7))&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const shift=(m,n)=>{let [y,mo]=m.split('-').map(Number);let v=y*12+mo-1+n;return String(Math.floor(v/12)).padStart(4,'0')+'-'+String(v%12+1).padStart(2,'0')};
const formatMonth=m=>new Date(m+'-01T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',month:'long',year:'numeric'});
const shortDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'});
const money=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(n/100);
const total=items=>items.reduce((sum,e)=>sum+e.cents,0);
const validItem=e=>e&&typeof e.id==='string'&&typeof e.name==='string'&&e.name.trim().length>0&&e.name.length<=100&&Number.isSafeInteger(e.cents)&&e.cents>0&&e.cents<=999999999;
function validState(s){return !!s&&typeof s==='object'&&s.fixed&&typeof s.fixed==='object'&&!Array.isArray(s.fixed)&&Object.entries(s.fixed).every(([m,a])=>validMonth(m)&&Array.isArray(a)&&a.every(validItem)&&new Set(a.map(e=>e.id)).size===a.length)&&Array.isArray(s.entries)&&s.entries.every(e=>validItem(e)&&validDate(e.date)&&['expense','income'].includes(e.type))&&new Set(s.entries.map(e=>e.id)).size===s.entries.length}
let data={fixed:{},entries:[]},month=today().slice(0,7),editing=null,kind='expense';
try{const raw=localStorage.getItem(KEY);if(raw){const x=JSON.parse(raw);if(validState(x))data={fixed:x.fixed,entries:x.entries}}}catch{}
const fixed=()=>data.fixed[month]||[];
const entries=type=>data.entries.filter(e=>e.type===type&&e.date.slice(0,7)===month).sort((a,b)=>b.date.localeCompare(a.date));
function notify(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.classList.remove('show'),2800)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));el('moneySave').textContent='Financial records saved on this device only.';return true}catch{el('moneySave').textContent='Storage unavailable — export a backup.';return false}}
function renderList(id,list,type){
 const target=el(id);target.replaceChildren();
 if(!list.length){target.append(mk('div','money-empty',type==='fixed'?'No fixed costs this month. Add your recurring costs or copy the previous month.':type==='income'?'No income recorded yet.':'No spending recorded yet.'));return}
 for(const e of list){
  const row=mk('div','money-row'),ico=mk('span','money-row-icon '+(type==='fixed'?'fixed':type==='income'?'in':''),type==='fixed'?'↻':type==='income'?'+':'−');ico.setAttribute('aria-hidden','true');
  const label=mk('div','money-row-desc');label.append(mk('strong','',e.name));if(type!=='fixed')label.append(mk('small','',shortDate(e.date)));
  const amount=mk('span','money-row-amount '+(type==='income'?'money-in':'money-out'),(type==='income'?'+':'−')+money(e.cents));
  const edit=mk('button','outline','Edit');edit.type='button';edit.setAttribute('aria-label','Edit '+e.name);edit.onclick=()=>open(type,e);
  row.append(ico,label,amount,edit);target.append(row)
 }
}
function render(){
 el('moneyMonthTitle').textContent=formatMonth(month);el('moneyMonth').value=month;
 const a=fixed(),b=entries('expense'),c=entries('income'),ft=total(a),et=total(b),it=total(c);
 el('moneyFixedTotal').textContent=money(ft);el('moneyVariableTotal').textContent=money(et);el('moneyIncomeTotal').textContent=money(it);el('moneyTotalIncome').textContent=money(it);el('moneyTotalExpenses').textContent=money(ft+et);el('moneyBalance').textContent=money(it-ft-et);
 el('moneyExpenseBreakdown').textContent=money(ft)+' fixed · '+money(et)+' other';
 el('moneyCopyFixed').disabled=!data.fixed[shift(month,-1)]?.length;
 renderList('moneyFixedList',a,'fixed');renderList('moneyExpenseList',b,'expense');renderList('moneyIncomeList',c,'income');
}
function go(m){if(validMonth(m)){month=m;render()}}
el('moneyPrev').onclick=()=>go(shift(month,-1));el('moneyNext').onclick=()=>go(shift(month,1));el('moneyToday').onclick=()=>go(today().slice(0,7));el('moneyMonth').onchange=e=>go(e.target.value);
el('moneyCopyFixed').onclick=()=>{const prev=data.fixed[shift(month,-1)]||[];if(!prev.length)return;if(fixed().length&&!confirm('Replace fixed costs for '+formatMonth(month)+' with the previous month’s list?'))return;data.fixed[month]=prev.map(e=>({...e,id:uid()}));if(persist())notify('Fixed costs copied');render()};
function open(type,e=null){
 kind=type;editing=e?.id||null;
 el('moneyDialogTitle').textContent=(editing?'Edit ':'Add ')+(type==='fixed'?'fixed cost':type==='income'?'income':'expense');
 el('moneyDialogSubtitle').textContent=type==='fixed'?'Included in total expenses for '+formatMonth(month)+'.':'Record the payment date.';
 el('moneyName').value=e?.name||'';el('moneyAmount').value=e?(e.cents/100).toFixed(2):'';el('moneyName').placeholder=type==='fixed'?'e.g. Studio rent':type==='income'?'e.g. Video editing project':'e.g. Groceries';
 el('moneyDateLabel').hidden=type==='fixed';el('moneyDate').required=type!=='fixed';el('moneyDate').value=e?.date||(today().startsWith(month)?today():month+'-01');
 el('moneyDelete').hidden=!editing;el('moneyError').textContent='';el('moneyDialog').showModal()
}
el('moneyAddFixed').onclick=()=>open('fixed');el('moneyAddExpense').onclick=()=>open('expense');el('moneyAddIncome').onclick=()=>open('income');el('moneyClose').onclick=()=>el('moneyDialog').close();
el('moneyForm').onsubmit=e=>{
 e.preventDefault();const name=el('moneyName').value.trim(),raw=el('moneyAmount').value,cents=Math.round(Number(raw)*100),item={id:editing||uid(),name,cents};
 if(!raw||!validItem(item)){el('moneyError').textContent='Enter a description and a positive amount in euros.';return}
 if(kind==='fixed'){data.fixed[month]=[...fixed().filter(x=>x.id!==item.id),item]}
 else{const date=el('moneyDate').value;if(!validDate(date)){el('moneyError').textContent='Choose a valid date.';return}data.entries=[...data.entries.filter(x=>x.id!==item.id),{...item,date,type:kind}];month=date.slice(0,7)}
 const saved=persist();el('moneyDialog').close();render();if(saved)notify(editing?'Entry updated':'Entry saved')
};
el('moneyDelete').onclick=()=>{if(!editing||!confirm('Delete this entry?'))return;if(kind==='fixed')data.fixed[month]=fixed().filter(x=>x.id!==editing);else data.entries=data.entries.filter(x=>x.id!==editing);const saved=persist();render();el('moneyDialog').close();if(saved)notify('Entry deleted')};
el('moneyExport').onclick=()=>{const a=mk('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:KEY,...data},null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-expenses.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)};
el('moneyImport').onclick=()=>el('moneyFile').click();
el('moneyFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(x.format!==KEY||!validState(x))throw Error('invalid');if(confirm('Replace all saved expenses, fixed costs and income with this backup?')){data={fixed:x.fixed,entries:x.entries};const saved=persist();render();if(saved)notify('Expenses data restored')}}catch{notify('This is not a valid expenses backup.')}finally{el('moneyFile').value=''}};
render();
globalThis.WeekblocksStorageValidators??={};globalThis.WeekblocksStorageValidators[KEY]=validState;
})();
