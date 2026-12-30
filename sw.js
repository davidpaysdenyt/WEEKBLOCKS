'use strict';
// Bump VERSION whenever the application shell changes. No personal records are cached here.
const VERSION='weekblocks-pwa-2026-12-30-4';
const BASE=new URL(self.registration.scope);
const PREFIX='weekblocks-shell-'+encodeURIComponent(BASE.pathname)+'-';
const CACHE=PREFIX+VERSION;
const FILES=['index.html','style.css','fitness.css','workout.css','expenses.css','reminders.css','nutrition-tools.css','body-scan.css','pwa.css','timezone.js','app.js','nutrition-scan.js','fitness.js','body-scan.js','workout.js','expenses.js','reminders.js','pwa.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
// The private body-scan-seed.js is deliberately not in this allowlist.
const urls=FILES.map(f=>new URL(f,BASE).href), allowed=new Set(urls), INDEX=new URL('index.html',BASE).href;
function good(response,file){
 if(!response.ok||response.redirected)return false;
 const mime=(response.headers.get('content-type')||'').toLowerCase();
 if(file.endsWith('.html'))return mime.includes('text/html');
 if(file.endsWith('.js'))return /javascript|ecmascript/.test(mime);
 if(file.endsWith('.css'))return mime.includes('text/css');
 if(file.endsWith('.png'))return mime.includes('image/png');
 if(file.endsWith('.webmanifest'))return /json|manifest|octet-stream/.test(mime);
 return false
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await Promise.all(urls.map(async url=>{const response=await fetch(new Request(url,{cache:'reload',credentials:'same-origin'}));if(!good(response,url))throw Error('Offline asset unavailable: '+url);await cache.put(url,response)}))}
 catch(e){await caches.delete(CACHE);throw e}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
 if(event.data?.type==='OFFLINE_STATUS')event.waitUntil((async()=>{const cache=await caches.open(CACHE),results=await Promise.all(urls.map(url=>cache.match(url)));event.ports[0]?.postMessage({ready:results.every(Boolean),version:VERSION})})())
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==BASE.origin||u.search)return;
 const nav=req.mode==='navigate'&&(u.href===BASE.href||u.href===INDEX);
 const privateSeed=u.href===new URL('body-scan-seed.js',BASE).href;
 if(!nav&&!allowed.has(u.href)&&!privateSeed)return;
 // Online requests take precedence: fresh deployments and authentication responses are never hidden by a cached shell.
 // Offline fallback is a complete, versioned snapshot prepared at install, not arbitrary runtime content.
 event.respondWith((async()=>{
  try{return await fetch(req,{cache:'no-cache'})}
  catch(error){if(privateSeed)return new Response('globalThis.WeekblocksBodySeed=null;',{headers:{'Content-Type':'text/javascript'}});const cache=await caches.open(CACHE),response=await cache.match(nav?INDEX:u.href);if(response)return response;throw error}
 })())
});
