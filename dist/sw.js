// Repair release 1.2.1: never return a redirected cached response for a navigation.
const CACHE='mein-gehalt-public-v2-1.3.1';
const SHELL=new URL('./',self.registration.scope).href;
const ASSETS=['style-v2.css','app-v2.js','fuchsfenster.css','fuchsfenster.js','neuigkeiten.js','fuchs.webp','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','app-project-v4.json'];
const assetURLs=ASSETS.map(asset=>new URL(asset,SHELL).href);
async function prepareOffline(){
 const cache=await caches.open(CACHE);
 try{
  // Static hosting may redirect /index.html to /. Request the canonical root,
  // then build a fresh Response without redirect metadata (required for manual
  // navigation redirect mode). Keep security and content-type headers.
  const page=await fetch(new Request(SHELL,{cache:'reload',redirect:'follow'}));
  if(!page.ok||page.type==='opaqueredirect'||(page.url&&new URL(page.url).origin!==self.location.origin))throw Error('App-Startseite nicht erreichbar');
  const html=await page.text();
  if(!html.includes('<title>Mein Gehalt</title>')||!html.includes('id="offlineStatus"'))throw Error('Ungültige App-Startseite');
  const headers=new Headers(page.headers);
  for(const name of ['content-encoding','content-length','transfer-encoding','location'])headers.delete(name);
  headers.set('content-type','text/html; charset=utf-8');
  await cache.put(SHELL,new Response(html,{status:200,headers}));
  await cache.addAll(assetURLs.map(url=>new Request(url,{cache:'reload'})));
 }catch(error){await caches.delete(CACHE);throw error;}
 // Wait for explicit activation from the existing app update button.
}
self.addEventListener('install',event=>event.waitUntil(prepareOffline()));
self.addEventListener('message',event=>{if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k.startsWith('mein-gehalt-public-')&&k!==CACHE);
 // Bisherige Version merken, damit die App danach „von … auf …“ zeigen kann. Die kleinste war aktiv, größere wurden nur geladen.
 const from=old.map(k=>k.split('-').pop()).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))[0];
 if(from)await (await caches.open(CACHE)).put(SHELL+'vorher',new Response(from));
 for(const k of old)await caches.delete(k);
 await self.clients.claim();
})()));
async function serveNavigation(request){
 const cache=await caches.open(CACHE);
 const shell=await cache.match(SHELL);
 if(shell&&!shell.redirected)return shell;
 try{return await fetch(request);}catch{
  return new Response('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mein Gehalt – Offline-Start</title><body style="font:18px system-ui;padding:24px;color:#16312c"><h1>Mein Gehalt</h1><p>Die App muss einmal online vollständig geladen werden. Stelle eine Internetverbindung her und öffne die App erneut.</p><p>Deine gespeicherten Gehaltsdaten werden dadurch nicht gelöscht.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
 }
}
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
  event.respondWith(serveNavigation(event.request));
 }else if(assetURLs.some(asset=>new URL(asset).pathname===new URL(event.request.url).pathname)){
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreSearch:true})).then(cached=>cached||fetch(event.request)));
 }
});
