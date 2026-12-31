'use strict';
/* Fenster des Fuchses: „Neues Update ist da!“, „Update fertig!“, „Was ist neu?“ und „App weiterleiten“.
   Dieselbe Datei in Rechne wie ein Fuchs, Mein Gehalt, Freischaltwerkzeug und Boule Arena: Änderungen überall übernehmen.
   Jede App ruft einmal FuchsFenster.start({...}) auf:
   version, prefix (Name des Speichers im Service Worker ohne Version), url, text (Nachricht beim Weiterleiten), betreff, sicher (Satz neben dem Schild),
   wartet() = neue Version liegt bereit, installieren(), frei() = nichts anderes offen; bei Bedarf zeige(version), neueVersion(), vorher(), bild, hinweis. */
window.FuchsFenster=(()=>{
  const GESEHEN='fuchs_update_gesehen_v1',ROOT=new URL('./',location.href.split(/[?#]/)[0]).href;
  const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cmp=(a,b)=>a.localeCompare(b,'en',{numeric:true});
  let C=null,zeigt=false,geplant=0,spaeter=null;
  const lies=()=>{try{return localStorage.getItem(GESEHEN)}catch{return null}},merke=v=>{try{localStorage.setItem(GESEHEN,v)}catch{}};
  // Die Datei neuigkeiten.js enthält nach dem Gleichheitszeichen reines JSON, damit die alte Version die neue Liste lesen kann.
  const liste=t=>JSON.parse(t.slice(t.indexOf('FUCHS_NEUIGKEITEN=[')+18,t.indexOf('\n];')+2));
  const punkte=l=>l.map(([art,icon,titel,text])=>`<div class="ffPunkt"><i aria-hidden="true">${esc(icon)}</i><b><span class="ffArt ${esc(art)}">${esc(art[0].toUpperCase()+art.slice(1))}</span>${esc(titel)}</b><p>${esc(text)}</p></div>`).join('');
  const klappe=(titel,html,auf)=>`<details${auf?' open':''}><summary><span>${titel}</span></summary><div>${html}</div></details>`;

  // knoepfe: [Text, Funktion(schließen, Knopf), Art] oder [Text, Adresse, Art]
  function fenster(titel,unter,html,knoepfe,zu){
    const d=document.createElement('dialog');d.className='ff';d.setAttribute('aria-label',titel);
    d.innerHTML=`<div class="ffKopf"><img src="${esc(C.bild)}" alt="" decoding="sync"><div><h2>${esc(titel)}</h2><p>${esc(unter)}</p></div></div>${html}<p class="ffMeldung" role="status"></p><div class="ffFuss"></div>`;
    for(const [text,tun,art] of knoepfe){
      const k=document.createElement(typeof tun==='string'?'a':'button');k.className='ffKnopf '+(art||'');k.textContent=text;
      if(typeof tun==='string'){k.href=tun;if(/^https:/.test(tun)){k.target='_blank';k.rel='noopener noreferrer'}}
      else{k.type='button';k.onclick=()=>tun(()=>d.close(),k)}
      d.lastElementChild.append(k);
    }
    d.addEventListener('close',()=>{d.remove();zu?.()});
    document.body.append(d);d.showModal();d.scrollTop=0;return d;
  }
  const melde=(d,t)=>{d.querySelector('.ffMeldung').textContent=t};

  /* ---------- Update ---------- */
  function updateFenster(titel,unter,von,nach,neu,sicher,knoepfe,zu){
    const l=neu.filter(([v])=>cmp(v,nach)<=0&&cmp(v,von)>0),z=v=>esc(C.zeige(v));
    return fenster(titel,unter,`<div class="ffWeg"><div>bisher<b>${z(von)}</b></div><i aria-hidden="true">➜</i><div>neu<b>${z(nach)}</b></div></div><div class="ffSicher"><span aria-hidden="true">🛡️</span><span>${esc(sicher)}</span></div>`+
      (l.length?klappe('✨ Was ist neu / anders?',l.map(([v,,p])=>(l.length>1?`<div class="ffVersion">Version ${z(v)}</div>`:'')+punkte(p)).join('')):''),knoepfe,zu);
  }
  // Wartet, bis die App sichtbar ist und kein anderes Fenster offen ist.
  const frei=()=>!document.hidden&&!document.querySelector('dialog[open]')&&C.frei();
  const wennFrei=f=>{const t=setInterval(()=>{if(frei()){clearInterval(t);f()}},700);return t};
  async function neueVersion(){
    const v=(await caches.keys()).filter(n=>n.startsWith(C.prefix)).map(n=>n.slice(C.prefix.length)).filter(n=>cmp(n,C.version)>0).sort(cmp).at(-1);
    if(!v)return null;
    try{return [v,liste(await (await (await caches.open(C.prefix+v)).match(ROOT+'neuigkeiten.js')).text())]}catch{return [v,[]]}
  }
  const vorher=async()=>{const r=await (await caches.open(C.prefix+C.version)).match(ROOT+'vorher');return r&&r.text()};
  // jetzt: die Person hat selbst danach gefragt. Sonst gilt „Später“ bis zum nächsten Start.
  function angebot(jetzt){
    if(zeigt||(geplant&&!jetzt)||!C.wartet())return;
    clearInterval(geplant);geplant=0;
    if(jetzt)zeig(true);else geplant=wennFrei(()=>{geplant=0;zeig(false)});
  }
  // Version und Neuigkeiten erst beim Anzeigen lesen: Beim Einplanen kann der Stand noch ein anderer sein (Erstinstallation, zweites Update).
  async function zeig(jetzt){
    const [v,neu]=await C.neueVersion().catch(()=>null)||['neu',[]];
    if(zeigt||!C.wartet()||document.querySelector('dialog.ff')||(!jetzt&&spaeter===v))return;
    if(!jetzt&&!frei())return angebot();
    zeigt=true;
    const d=updateFenster('Neues Update ist da!','Der Fuchs hat eine neue Version für dich.',C.version,v,neu,C.sicher,[
      ['Jetzt aktualisieren',async(zu,k)=>{
        k.disabled=true;k.textContent='Wird installiert …';melde(d,'');
        const halt=t=>{k.disabled=false;k.textContent='Jetzt aktualisieren';melde(d,t)};
        try{if(v!=='neu')merke(v);await C.installieren();setTimeout(()=>halt('Das dauert länger als sonst. Bitte die App ganz schließen und neu öffnen.'),15000)}
        catch(e){merke('');halt('Hat noch nicht geklappt: '+e.message)}
      },'haupt'],
      ['Später',zu=>zu()]],()=>{zeigt=false;spaeter=v});
  }
  // Nach dem Update einmal zeigen, was neu ist, falls es vorher niemand gesehen hat.
  async function fertig(){
    const von=await C.vorher();
    if(!von||lies()===C.version||cmp(von,C.version)>=0)return;
    wennFrei(()=>{
      updateFenster('Update fertig!','Die App ist jetzt auf dem neuesten Stand.',von,C.version,window.FUCHS_NEUIGKEITEN,'Alles gut gegangen: Deine Daten sind noch da.',[['Verstanden',zu=>zu(),'haupt']]);
      merke(C.version);
    });
  }
  const neuigkeiten=()=>fenster('Was ist neu?','Alle Änderungen zum Nachlesen.',window.FUCHS_NEUIGKEITEN.map(([v,tag,p],i)=>klappe(`Version ${esc(C.zeige(v))}${C.zeige(v)===tag?'':' · '+esc(tag)}`,punkte(p),!i)).join(''),[['Schließen',zu=>zu(),'haupt']]);

  /* ---------- Weiterleiten: verschickt nur einen kurzen Text und die Adresse der App ---------- */
  function teilen(){
    const text=C.text+'\n'+C.url,q=encodeURIComponent;
    const d=fenster('App weiterleiten','Schick die App an Freunde und Bekannte.',`<p>Diese Nachricht wird vorbereitet:</p><div class="ffNachricht">${esc(text)}</div><div class="ffSicher"><span aria-hidden="true">🛡️</span><span>${esc(C.hinweis)}</span></div>`,[
      ['💬 Per WhatsApp','https://wa.me/?text='+q(text),'gruen'],
      ['✉️ Per E-Mail','mailto:?subject='+q(C.betreff)+'&body='+q(text.replace(/\n/g,'\r\n')),'haupt'],
      ['🔗 Link kopieren',async()=>{try{await navigator.clipboard.writeText(C.url);melde(d,'Link kopiert.')}catch{melde(d,'Bitte den Link oben lange antippen und kopieren.')}}],
      ...(navigator.share?[['📤 Andere App wählen',()=>navigator.share({title:C.betreff,text:C.text,url:C.url}).catch(e=>{if(e.name!=='AbortError')melde(d,'Teilen hat nicht geklappt.')})]]:[]),
      ['Schließen',zu=>zu()]]);
  }
  function start(einstellungen){
    C={bild:'fuchs.webp',zeige:v=>v,frei:()=>true,neueVersion,vorher,hinweis:'Verschickt wird nur der Link zur App. Deine Daten bleiben auf deinem Gerät.',...einstellungen};
    if(window.caches)setTimeout(()=>fertig().catch(()=>{}),900);
  }
  return Object.freeze({start,angebot,neuigkeiten,teilen,liste});
})();
