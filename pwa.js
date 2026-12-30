'use strict';
(()=>{
const el=id=>document.getElementById(id);
const FORMAT='weekblocks-full-backup-v1';
const sections={
 'weekblocks-v1':'Planner',
 'weekblocks-fitness-v1':'Nutrition & saved meals',
 'weekblocks-workouts-v1':'Workouts',
 'weekblocks-expenses-v1':'Expenses',
 'weekblocks-reminders-v1':'Reminders',
 'weekblocks-body-scan-v1':'Body composition'
};
let registration=null,offlineReady=false,installEvent=null,pendingBackup=null,applyingUpdate=false,statusTimer=null;
function status(text,message,style=''){
 el('appOfflineStatus').textContent=text;el('appOfflineStatus').className='app-offline-status '+style;
 el('appOfflineMessage').textContent=message;el('appOfflineDot').className='app-offline-dot '+style;
}
function showNetwork(){
 if(offlineReady){status(navigator.onLine?'Offline ready':'Offline mode',navigator.onLine?'The app files are downloaded. You can reopen Weekblocks without internet.':'You are using the downloaded app. Your changes save on this device.',navigator.onLine?'ready':'offline')}
 else if(!navigator.onLine)status('Not ready','Open Weekblocks online to prepare offline access.','error');
}
async function checkReady(){
 if(!registration?.active)return;
 try{
  const result=await new Promise((resolve,reject)=>{
   const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('Cache check timed out'))},2500);
   channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
   registration.active.postMessage({type:'OFFLINE_STATUS'},[channel.port2])
  });
  offlineReady=!!result?.ready;
  if(offlineReady)showNetwork();else status('Preparing offline','Some offline files are unavailable. Keep the app open online and check for updates.','error')
 }catch{offlineReady=false;status('Cache unavailable','Offline access could not be verified in this browser. You can still use Weekblocks while online.','error')}
}
function checkWaiting(){
 const waiting=!!registration?.waiting;el('appApplyUpdate').hidden=!waiting;
 if(waiting)el('appOfflineMessage').textContent='An update is ready. Save any open forms, then update and reload.'
}
function observe(reg){
 registration=reg;checkWaiting();checkReady();
 reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='installed'){checkWaiting();if(!reg.waiting)checkReady()}if(worker.state==='redundant'&&!offlineReady)status('Offline setup failed','The app could not download its offline files. Try opening the GitHub-hosted version in Safari and check again.','error')})})
}
async function init(){
 if(!('serviceWorker' in navigator)||!globalThis.isSecureContext){status('Not supported','Offline mode requires an HTTPS website and a browser with service workers.','error');el('appCheckUpdate').disabled=true;return}
 status('Preparing offline','Downloading the app files. Stay online for the initial setup.');
 try{
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});observe(reg);
  navigator.serviceWorker.ready.then(r=>{registration=r;checkReady();checkWaiting()});
  if(navigator.onLine)reg.update().catch(()=>{});
  statusTimer=setTimeout(()=>{if(!offlineReady&&!registration?.active)status('Offline not ready','The app files have not finished downloading. Keep this page open online, or check for updates.','error')},20000)
 }catch{status('Offline unavailable','This browser or hosting environment did not allow the offline worker. Try the HTTPS GitHub Pages site in Safari.','error')}
}
el('appSettingsBtn').onclick=()=>{el('appSettingsDialog').showModal();checkReady();checkWaiting()};
el('appSettingsClose').onclick=()=>el('appSettingsDialog').close();
el('appCheckUpdate').onclick=async()=>{if(!navigator.onLine){showNetwork();return}if(!registration){await init();return}el('appCheckUpdate').disabled=true;el('appCheckUpdate').textContent='Checking…';try{await registration.update();checkWaiting();await checkReady();checkWaiting();if(!registration.waiting&&!registration.installing&&offlineReady)el('appOfflineMessage').textContent='Offline files are ready. No new update is waiting.'}catch{if(offlineReady)showNetwork();else status('Update check failed','Try again when a connection is available.','error')}finally{el('appCheckUpdate').disabled=false;el('appCheckUpdate').textContent='Check for updates'}};
el('appApplyUpdate').onclick=()=>{if(registration?.waiting){applyingUpdate=true;registration.waiting.postMessage({type:'SKIP_WAITING'})}};
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applyingUpdate){location.reload();return}checkReady();checkWaiting()});
window.addEventListener('online',()=>{showNetwork();if(registration)registration.update().catch(()=>{});else init()});
window.addEventListener('offline',showNetwork);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine&&registration)registration.update().catch(()=>{})});
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function installState(){el('appInstallBtn').hidden=standalone()||!installEvent;el('appInstallHelp').textContent=standalone()?'Weekblocks is running as an installed app.':installEvent?'Install Weekblocks as an app on this device. On iPhone, use Safari’s Add to Home Screen.':'On iPhone, open in Safari, tap Share, then Add to Home Screen. Enable Open as Web App if offered. On desktop, use your browser’s install option if available.'}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installState()});
window.addEventListener('appinstalled',()=>{installEvent=null;installState()});
el('appInstallBtn').onclick=async()=>{if(!installEvent)return;const e=installEvent;installEvent=null;try{await e.prompt();await e.userChoice}finally{installState()}};
installState();

function validRecord(key,value){
 if(value===null)return true;
 const check=globalThis.WeekblocksStorageValidators?.[key];return typeof check==='function'&&check(value)
}
function backupObject(){
 const records={};for(const key of Object.keys(sections)){
  const raw=localStorage.getItem(key);let value=raw===null?null:JSON.parse(raw);
  if(!validRecord(key,value))throw Error(sections[key]+' has invalid stored data.');
  records[key]=value
 }
 return {format:FORMAT,exportedAt:new Date().toISOString(),records}
}
function validBackup(data){
 return data&&data.format===FORMAT&&data.records&&typeof data.records==='object'&&!Array.isArray(data.records)&&Object.keys(sections).every(k=>Object.hasOwn(data.records,k)&&validRecord(k,data.records[k]))&&Object.keys(data.records).every(k=>Object.hasOwn(sections,k))
}
function restoreBackup(data){
 if(!validBackup(data))throw Error('This is not a valid complete Weekblocks backup.');
 const old={};for(const k of Object.keys(sections))old[k]=localStorage.getItem(k);
 try{
  for(const k of Object.keys(sections)){
   const value=data.records[k];
   if(value===null&&k!=='weekblocks-body-scan-v1')localStorage.removeItem(k);
   else localStorage.setItem(k,JSON.stringify(value))
  }
 }catch(e){
  // If quota or storage permissions prevented a complete restore, put previous values back.
  for(const k of Object.keys(sections)){try{if(old[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,old[k])}catch{}}
  throw Error('Restore could not be completed. Previous data was retained where storage allowed.')
 }
}
function backupStatus(msg,error=false){el('appBackupStatus').textContent=msg;el('appBackupStatus').classList.toggle('error',error)}
el('appExportAll').onclick=()=>{
 try{const data=backupObject(),a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='weekblocks-full-backup-'+data.exportedAt.slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);backupStatus('Full backup prepared. Keep it private.')}
 catch(e){backupStatus(e.message||'Backup unavailable.',true)}
};
el('appImportAll').onclick=()=>el('appBackupFile').click();
function cancelRestore(){pendingBackup=null;el('appRestoreReview').hidden=true}
el('appRestoreCancel').onclick=()=>{cancelRestore();backupStatus('Restore cancelled.')};
el('appBackupFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;cancelRestore();try{if(file.size>50000000)throw Error('Choose a backup smaller than 50 MB.');const data=JSON.parse(await file.text());if(!validBackup(data))throw Error('This is not a valid complete Weekblocks backup.');pendingBackup=data;const populated=Object.keys(sections).filter(k=>data.records[k]!==null).map(k=>sections[k]);el('appRestoreSummary').textContent='Includes '+(populated.length?populated.join(', '):'no saved records')+'.';el('appRestoreReview').hidden=false;backupStatus('')}catch(e){backupStatus(e.message||'Could not read the backup.',true)}};
el('appRestoreConfirm').onclick=()=>{if(!pendingBackup)return;try{restoreBackup(pendingBackup);cancelRestore();backupStatus('Backup restored. Reloading…');location.reload()}catch(e){backupStatus(e.message||'Restore failed.',true)}};
// Pure data functions also allow validation of a full backup without altering its records.
globalThis.WeekblocksFullBackup={backupObject,validBackup,restoreBackup};
init();
})();
