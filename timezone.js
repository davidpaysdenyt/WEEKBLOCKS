'use strict';
(()=>{
const valid=z=>{try{return typeof z==='string'&&z.length<=100&&!!new Intl.DateTimeFormat('en',{timeZone:z}).format()}catch{return false}};
const device=()=>{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;return valid(z)?z:'Europe/Rome'};
const parts=(instant,zone)=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(instant).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
const dateKey=(instant,zone)=>{const p=parts(instant,zone);return p.year+'-'+p.month+'-'+p.day};
const utc=(date,minutes,zone)=>{
 const [y,m,d]=date.split('-').map(Number),target=Date.UTC(y,m-1,d,Math.floor(minutes/60),minutes%60),offsetAt=t=>{const p=parts(new Date(t),zone);return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-t};
 let guess=target;for(let i=0;i<4;i++){const next=target-offsetAt(guess);if(next===guess)break;guess=next}
 return new Date(guess)
};
const short=(day,zone)=>new Intl.DateTimeFormat('en-GB',{timeZone:zone,timeZoneName:'short'}).formatToParts(utc(day,720,zone)).find(x=>x.type==='timeZoneName')?.value||'Local';
const zones=()=>{let all=[];try{all=Intl.supportedValuesOf('timeZone')}catch{};return [...new Set(['Europe/Rome',device(),'UTC','Europe/London','Europe/Paris','Europe/Berlin','Asia/Tokyo','Asia/Seoul','Australia/Perth','Australia/Sydney','America/New_York','America/Los_Angeles',...all])].filter(valid).sort()};
globalThis.WeekblocksTZ={valid,device,dateKey,utc,short,zones};
})();
