// Aufruf: node tests/test.js <dist der vorigen Version>. Nur erfundene Zahlen.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert'),os=require('os');
const neu=path.join(__dirname,'../dist'),alt=process.argv[2];let dir=alt||neu;
const typ={'.webp':'image/webp','.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=new URL(q.url,'http://x').pathname;if(f==='/')f='/index.html';f=path.join(dir,path.basename(f));
 if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':typ[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f));});
const version=d=>/APP_VERSION='([^']+)'/.exec(fs.readFileSync(d+'/app-v2.js','utf8'))[1];
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/`;
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mg-'));
 const recs=[1,2,3].map(i=>({month:'2020-0'+i,gross:300000+i,deductions:100000,net:200000+i,source:'original',note:'Test'}));
 const file=(n,o)=>{const f=path.join(tmp,n);fs.writeFileSync(f,JSON.stringify(o));return f;};
 const gut=file('gut.json',{format:'mein-gehalt-v2',records:recs,profile:null});
 const schlecht=file('schlecht.json',{format:'mein-gehalt-v2',records:[{...recs[0],net:1}],profile:null});
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true}),p=await c.newPage();
 p.setDefaultTimeout(8000);const fehler=[],fremd=[];p.on('pageerror',e=>fehler.push(e.message));p.on('dialog',d=>d.accept());
 c.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(url))fremd.push(r.url());});
 const daten=()=>p.evaluate(()=>localStorage.getItem('mein-gehalt:local:v2')),anzahl=async()=>JSON.parse(await daten()).records.length;
 const bereit=()=>p.waitForFunction(()=>/Offline/.test(document.querySelector('#offlineStatus').textContent)&&document.querySelector('#offlineStatus').classList.contains('ready'));
 await p.goto(url);await bereit();
 assert.equal(await daten(),null,'App muss leer starten');
 await p.setInputFiles('#importFile',schlecht);await p.waitForTimeout(300);assert.equal(await daten(),null,'fehlerhafte Datei abgelehnt');
 await p.setInputFiles('#importFile',gut);await p.waitForTimeout(300);assert.equal(await anzahl(),3);
 if(alt){const vorher=await daten();assert.notEqual(version(alt),version(neu));dir=neu;await p.reload();await bereit();
  await p.waitForFunction(()=>document.querySelector('.update-top').dataset.action==='install');
  assert.equal(await p.textContent('#appVersion'),version(alt),'Update wartet auf Zustimmung');
 // Bis 1.2.4 installiert der Knopf sofort, danach öffnet sich das Update-Fenster des Fuchses.
  if(fs.existsSync(alt+'/fuchsfenster.js')){await p.waitForSelector('dialog.ff[open]');if(process.env.BILDER)await p.screenshot({path:path.join(process.env.BILDER,'update.png')});await p.click('.ff .haupt');}else await p.click('.update-top');
  await p.waitForFunction(v=>document.querySelector('#appVersion')?.textContent===v,version(neu));
  assert.equal(await daten(),vorher,'Daten nach Update unverändert');await bereit();
  if(!fs.existsSync(alt+'/fuchsfenster.js')){await p.waitForSelector('dialog.ff[open]');assert.match(await p.innerText('dialog.ff'),/Update fertig/);if(process.env.BILDER)await p.screenshot({path:path.join(process.env.BILDER,'fertig.png')});await p.click('.ff .haupt');await p.reload();await bereit();}
  await p.waitForTimeout(2500);assert.equal(await p.locator('dialog.ff').count(),0,'Update-Fenster erscheint nur einmal');console.log('Update',version(alt),'->',version(neu),'ok');}
 await bereit();await new Promise(r=>{srv.close(r);srv.closeAllConnections();});
 await p.reload();await p.waitForSelector('#lifetimeNet');assert.equal(await anzahl(),3);
 for(const [id,w] of [['imprintDialog',/32339 Espelkamp/],['privacyDialog',/GitHub Pages[\s\S]*Nordrhein-Westfalen/]]){
  await p.click(`[data-legal=${id}]`);assert.match(await p.innerText('#'+id),w);assert(await p.evaluate(i=>{const d=document.getElementById(i);return d.scrollWidth<=d.clientWidth;},id),id+' zu breit');
  if(process.env.BILDER)await p.screenshot({path:path.join(process.env.BILDER,id+'.png')});await p.click(`#${id} .close`);assert(!await p.evaluate(i=>document.getElementById(i).open,id));}
 if(process.env.BILDER)await p.screenshot({path:path.join(process.env.BILDER,'fuss.png'),fullPage:true});
 await p.click('#forwardBtn');const wege=await p.$$eval('.ff a',a=>a.map(x=>decodeURIComponent(x.href)));assert.equal(wege.length,2);
 for(const w of wege)assert(/^(https:\/\/wa\.me\/|mailto:\?)/.test(w)&&w.includes('https://gehalt.fuchs-boule.de/')&&!/\d{4,}/.test(w),w);
 if(process.env.BILDER)await p.screenshot({path:path.join(process.env.BILDER,'weiterleiten.png')});await p.locator('.ff button',{hasText:'Schließen'}).click();
 await p.locator('[data-add]').first().click();await p.fill('#monthInput','2020-04');await p.fill('#grossInput','3000,00');await p.fill('#dedInput','1000,00');
 await p.click('#editDialog button[type=submit]');await p.waitForTimeout(300);assert.equal(await anzahl(),4);
 const dl=p.waitForEvent('download');await p.evaluate(()=>document.getElementById('exportBtn').click());const f=path.join(tmp,'e.json');await (await dl).saveAs(f);
 const e=JSON.parse(fs.readFileSync(f));assert.equal(e.personalData.records.length,4);assert.equal(e.appDefinition.appVersion,version(neu));
 assert.deepEqual(fremd,[]);assert.deepEqual(fehler,[]);await b.close();fs.rmSync(tmp,{recursive:true});console.log('Alles ok: Import, Offline, Hinzufügen, Export, keine fremden Server');
})().catch(e=>{console.error(e);process.exit(1);});
