'use strict';
const $=id=>document.getElementById(id);
const KEY='mein-gehalt:local:v2';
const APP_VERSION='1.3.0';
const PROJECT_SOURCE='app-project-v4.json';
const fmt=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const number=new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false});
const shortDate=new Intl.DateTimeFormat('de-DE',{month:'short',year:'numeric',timeZone:'UTC'});
const fullDate=new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'});
const money=n=>fmt.format(n/100);
const date=m=>new Date(m+'-01T00:00:00Z');
const monthName=m=>fullDate.format(date(m));
const monthIndex=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
const monthString=n=>String(Math.floor(n/12)).padStart(4,'0')+'-'+String(n%12+1).padStart(2,'0');
const sources={training:'Ausbildung · Annahme',estimate:'Brutto geschätzt',original:'Excel',confirmed:'Beleg bestätigt',manual:'Bearbeitet'};
let records=[],profile=null,range='all',page=1,editing=null,installPrompt=null,activeTab='month',toastTimer;
const chartStates={month:{hover:null,geometry:null},year:{hover:null,geometry:null}};
const pageSize=12;
const series=[{key:'gross',label:'Brutto',color:'#1b7560'},{key:'net',label:'Netto',color:'#377dbc'},{key:'deductions',label:'Abzüge',color:'#d25555'}];
const taxValues=['I','II','III','IV','V','VI','unknown'];
function historicalTax(month){return profile?.taxClasses?.find(r=>month>=r.from&&month<=r.to)?.value||'nicht erfasst';}
const childAllowanceValues=['unknown','0','0.5','1','1.5','2','2.5','3','3.5','4'];
function historicalAllowance(month){return profile?.childAllowances?.find(r=>month>=r.from&&month<=r.to)?.value||'nicht erfasst';}
function childAllowanceLabel(row){if(row.childAllowance==='unknown')return 'unbekannt';if(row.childAllowance!==undefined)return Number(row.childAllowance).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});return historicalAllowance(row.month);}
function taxLabel(row){return row.taxClass==='unknown'?'unbekannt':row.taxClass||historicalTax(row.month);}
function validRecord(r){return r&&typeof r.month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)&&Number(r.month.slice(0,4))>=1900&&['gross','deductions','net'].every(k=>Number.isSafeInteger(r[k])&&Math.abs(r[k])<=10000000000)&&r.gross-r.deductions===r.net&&Object.hasOwn(sources,r.source)&&typeof r.note==='string'&&(r.taxClass===undefined||taxValues.includes(r.taxClass))&&(r.childAllowance===undefined||childAllowanceValues.includes(r.childAllowance));}
function validate(list){return Array.isArray(list)&&list.every(validRecord)&&new Set(list.map(r=>r.month)).size===list.length;}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3600);}
function validProfile(p){
 if(p===null)return true;
 const str=(s,max=5000)=>typeof s==='string'&&s.length<=max;
 const array=(a,cb,max=100)=>Array.isArray(a)&&a.length<=max&&a.every(cb);
 const period=r=>r&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.from)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(r.to)&&r.from<=r.to&&str(r.value,100);
 return p&&typeof p==='object'&&array(p.sections,s=>s&&str(s.title,180)&&array(s.cards,c=>c&&str(c.label,300)&&str(c.value,500)&&str(c.detail,1000),30),20)&&array(p.taxClasses,period)&&array(p.childAllowances,period)&&array(p.rates,r=>r&&str(r.label,300)&&str(r.value,300))&&array(p.notes,n=>str(n))&&array(p.dataNotes,n=>str(n))&&str(p.rateNote);
}
function decodeBackup(obj){
 // Never evaluate, install or persist the app definition from an imported file.
 if(obj?.format==='mein-gehalt-complete-v2')obj=obj.personalData;
 else if(obj?.format==='mein-gehalt-project-v1')obj=obj.backup;
 if(!obj||!validate(obj.records))return null;
 const cleanRecords=obj.records.map(r=>{const out={month:r.month,gross:r.gross,deductions:r.deductions,net:r.net,source:r.source,note:r.note};if(r.taxClass!==undefined)out.taxClass=r.taxClass;if(r.childAllowance!==undefined)out.childAllowance=r.childAllowance;return out;});
 if(obj.format==='mein-gehalt-v2'&&validProfile(obj.profile)){
  const p=obj.profile;
  const cleanProfile=p===null?null:{
   sections:p.sections.map(s=>({title:s.title,cards:s.cards.map(c=>({label:c.label,value:c.value,detail:c.detail}))})),
   taxClasses:p.taxClasses.map(r=>({from:r.from,to:r.to,value:r.value})),
   childAllowances:p.childAllowances.map(r=>({from:r.from,to:r.to,value:r.value})),
   rates:p.rates.map(r=>({label:r.label,value:r.value})),rateNote:p.rateNote,notes:[...p.notes],dataNotes:[...p.dataNotes]
  };
  return {records:cleanRecords,profile:cleanProfile};
 }
 if(obj.format==='mein-gehalt-v1')return {records:cleanRecords,profile};
 return null;
}
try{const saved=localStorage.getItem(KEY);if(saved!==null){const decoded=decodeBackup(JSON.parse(saved));if(!decoded)throw Error('Ungültige lokale Daten');records=decoded.records;profile=decoded.profile;}}
catch(e){setTimeout(()=>toast('Lokale Daten konnten nicht gelesen werden. Bitte importiere deine Sicherung.'),300)}
function persist(next,nextProfile=profile){
 try{localStorage.setItem(KEY,JSON.stringify({format:'mein-gehalt-v2',records:next,profile:nextProfile}));records=next;profile=nextProfile;return true;}catch(e){toast('Speichern fehlgeschlagen: Bitte prüfe den Browserspeicher.');return false;}
}
function makeText(tag,text,cl=''){
 const e=document.createElement(tag);e.textContent=text;if(cl)e.className=cl;return e;
}
function renderProfile(){
 const content=$('profileContent'),notes=$('dataNotes');content.replaceChildren();notes.replaceChildren();
 if(!profile){const empty=document.createElement('div');empty.className='profile-empty';empty.append(makeText('p','Keine persönliche Steuerhistorie importiert.'));const btn=makeText('button','Datei importieren','secondary');btn.type='button';btn.onclick=()=>$('importFile').click();empty.append(btn);content.append(empty);notes.append(makeText('li','Noch keine Informationen zur Datenherkunft.'));return;}
 for(const section of profile.sections){
  const block=document.createElement('section');block.className='profile-section';block.append(makeText('h3',section.title));const grid=document.createElement('div');grid.className='tax-grid';
  for(const card of section.cards){const cell=document.createElement('div');cell.append(makeText('strong',card.label),makeText('span',card.value));if(card.detail)cell.append(makeText('small',card.detail));grid.append(cell);}block.append(grid);content.append(block);
 }
 if(profile.rates.length){const details=document.createElement('details');details.className='rate-details';details.append(makeText('summary','Historische Beitragssätze'));const list=document.createElement('div');list.className='rate-list';for(const rate of profile.rates)list.append(makeText('span',rate.label),makeText('strong',rate.value));details.append(list);if(profile.rateNote)details.append(makeText('p',profile.rateNote));content.append(details);}
 for(const note of profile.notes)content.append(makeText('p',note,'profile-notes'));
 for(const note of profile.dataNotes)notes.append(makeText('li',note));
}
function sort(){records.sort((a,b)=>a.month.localeCompare(b.month));}
function calculateTotals(list){return list.reduce((totals,row)=>{totals.gross+=row.gross;totals.net+=row.net;totals.deductions+=row.deductions;if(row.source==='estimate'||row.source==='training')totals.estimated++;return totals;},{gross:0,net:0,deductions:0,estimated:0});}
function renderLifetime(){
 const totals=calculateTotals(records);
 for(const [id,key] of [['lifetimeGross','gross'],['lifetimeNet','net'],['lifetimeDed','deductions']])$(id).textContent=money(totals[key]);
 $('lifetimePeriod').textContent=records.length?monthName(records[0].month)+' bis '+monthName(records.at(-1).month)+' · '+records.length+' Monate':'Noch keine Abrechnung erfasst.';
 $('lifetimeNote').textContent=totals.estimated?'Enthält '+totals.estimated+' Monate mit angenommenen oder geschätzten Werten.':'Alle erfassten Monate, unabhängig vom ausgewählten Diagrammzeitraum.';
}
function render(){
 sort();
 const latest=records.at(-1),first=records[0];
 $('dateSummary').textContent=latest?monthName(first.month)+' bis '+monthName(latest.month)+' · '+records.length+' Monate erfasst':'Noch keine Abrechnung erfasst.';
 for(const [id,key] of [['latestGross','gross'],['latestNet','net'],['latestDed','deductions']])$(id).textContent=latest?money(latest[key]):'–';
 for(const id of ['latestMonthG','latestMonthN','latestMonthD'])$(id).textContent=latest?monthName(latest.month):'Letzter Monat';
 const years=[...new Set(records.map(r=>r.month.slice(0,4)))].sort().reverse();
 for(const [id,label] of [['yearFilter','Alle Jahre'],['monthChartYear','Alle Jahre'],['annualFrom','Beginn'],['annualTo','Letztes Jahr']]){
  const el=$(id),old=el.value;
  el.replaceChildren(new Option(label,'all'),...years.map(y=>new Option(y,y)));el.value=years.includes(old)?old:'all';
 }
 $('welcomePanel').hidden=records.length>0;renderProfile();renderLifetime();renderTable();renderMonth();renderAnnual();
}
function renderTable(){
 const yr=$('yearFilter').value;const filtered=records.filter(r=>yr==='all'||r.month.startsWith(yr)).slice().reverse();
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.min(page,pages);
 $('recordCount').textContent=filtered.length+' '+(filtered.length===1?'Abrechnung':'Abrechnungen');
 $('totalNet').textContent='Netto gesamt: '+money(filtered.reduce((sum,r)=>sum+r.net,0));
 $('pageInfo').textContent='Seite '+page+' von '+pages;$('prevPage').disabled=page===1;$('nextPage').disabled=page>=pages;
 const tbody=$('records');tbody.replaceChildren();
 for(const r of filtered.slice((page-1)*pageSize,page*pageSize)){
  const tr=document.createElement('tr');
  const td=document.createElement('td');const month=document.createElement('span');month.className='table-month';month.textContent=shortDate.format(date(r.month));td.append(month);
  if(r.source!=='original'||r.note){const tag=document.createElement('span');tag.className='tag '+r.source;tag.textContent=r.note==='Elternzeit'?'Elternzeit':sources[r.source];if(r.note)tag.title=r.note;td.append(tag);}
  const tax=document.createElement('span');tax.className='tax-label';tax.textContent='StKl. '+taxLabel(r)+' · KFB '+childAllowanceLabel(r);td.append(tax);tr.append(td);
  for(const [key,cl] of [['gross',''],['deductions','ded-cell'],['net','net-cell']]){const cell=document.createElement('td');cell.className=cl;cell.textContent=money(r[key]);tr.append(cell);}
  const actions=document.createElement('td');const btn=document.createElement('button');btn.className='secondary edit-btn';btn.textContent='Bearbeiten';btn.setAttribute('aria-label',monthName(r.month)+' bearbeiten');btn.onclick=()=>openEdit(r);actions.append(btn);tr.append(actions);tbody.append(tr);
 }
 if(!filtered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.style.textAlign='center';td.textContent='Keine Abrechnungen vorhanden.';tr.append(td);tbody.append(tr);}
}
function selectMonthWindow(list,year,period){
 if(!list.length)return {rows:[],start:0,end:-1};
 const latest=monthIndex(list.at(-1).month),earliest=monthIndex(list[0].month);
 const start=year==='all'?(period==='all'?earliest:Math.max(earliest,latest-Number(period)+1)):Number(year)*12;
 const end=year==='all'?latest:Number(year)*12+11;
 return {rows:list.filter(r=>monthIndex(r.month)>=start&&monthIndex(r.month)<=end),start,end};
}
function monthChartData(){
 const {rows,start,end}=selectMonthWindow(records,$('monthChartYear').value,range);
 const lookup=new Map(rows.map(r=>[r.month,r]));
 return Array.from({length:Math.max(0,end-start+1)},(_,i)=>{const month=monthString(start+i);return {month,label:monthName(month),...(lookup.get(month)||{missing:true})};});
}
function annualGroups(list,from='all',to='all'){
 if(!list.length)return [];
 const first=Number(list[0].month.slice(0,4)),last=Number(list.at(-1).month.slice(0,4));
 const start=from==='all'?first:Number(from),end=to==='all'?last:Number(to);
 const groups=new Map();
 for(const r of list){const y=Number(r.month.slice(0,4));if(y<start||y>end)continue;
  if(!groups.has(y))groups.set(y,[]);groups.get(y).push(r);
 }
 return Array.from({length:Math.max(0,end-start+1)},(_,i)=>{
  const y=start+i,rows=groups.get(y)||[],totals=calculateTotals(rows);
  return {...totals,year:y,month:y+'-01',label:y+' · '+rows.length+'/12 Monate',count:rows.length,missing:rows.length===0,source:totals.estimated?'estimate':'original'};
 });
}
function selectedAnnual(){return annualGroups(records,$('annualFrom').value,$('annualTo').value);}
function annualChartData(){
 const average=$('annualInterval').value==='average';
 return selectedAnnual().map(r=>average&&!r.missing?{...r,gross:Math.round(r.gross/r.count),net:Math.round(r.net/r.count),deductions:Math.round(r.deductions/r.count)}:r);
}
function setPeriodSummary(prefix,totals,countText){
 for(const [suffix,key] of [['Gross','gross'],['Net','net'],['Ded','deductions']])$(prefix+suffix).textContent=money(totals[key]);
 $(prefix+'Count').textContent=countText;
}
function renderMonth(){
 const {rows}=selectMonthWindow(records,$('monthChartYear').value,range);
 const totals=calculateTotals(rows);
 setPeriodSummary('month',totals,rows.length+' '+(rows.length===1?'Monat':'Monate')+(totals.estimated?' · '+totals.estimated+' geschätzt':''));
 drawChart('month');
}
function renderAnnual(){
 const groups=selectedAnnual(),total={gross:0,net:0,deductions:0,estimated:0,count:0};
 for(const g of groups)for(const key of Object.keys(total))total[key]+=g[key];
 setPeriodSummary('annual',total,total.count+' Monate'+(total.estimated?' · '+total.estimated+' geschätzt':''));
 const tbody=$('annualRecords');tbody.replaceChildren();
 for(const r of groups.filter(r=>!r.missing).reverse()){
  const tr=document.createElement('tr');const td=document.createElement('td');
  const year=document.createElement('span');year.className='annual-year';year.textContent=r.year;td.append(year);
  const count=document.createElement('span');count.className='small';count.textContent=r.count+'/12 Monate';td.append(count);
  if(r.estimated){const tag=document.createElement('span');tag.className='tag';tag.textContent=r.estimated+' geschätzt';td.append(tag);}
  tr.append(td);for(const [key,cl] of [['gross',''],['deductions','ded-cell'],['net','net-cell']]){const cell=document.createElement('td');cell.className=cl;cell.textContent=money(r[key]);tr.append(cell);}
  const actions=document.createElement('td');const btn=document.createElement('button');btn.className='secondary edit-btn';btn.textContent='Monate';btn.setAttribute('aria-label','Monatsverlauf '+r.year);btn.onclick=()=>{setMonthYear(String(r.year));switchTab('month');$('monthlyPanel').scrollIntoView({block:'start',behavior:'smooth'});};actions.append(btn);tr.append(actions);tbody.append(tr);
 }
 if(!total.count){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.style.textAlign='center';td.textContent='Keine Daten in diesem Zeitraum.';tr.append(td);tbody.append(tr);}
 drawChart('year');
}
function chartConfig(mode){
 return mode==='year'?{canvas:'annualChart',tip:'annualTip',subtitle:'annualSubtitle',seriesAttr:'data-annual-series',data:annualChartData(),monthly:false}:{canvas:'chart',tip:'chartTip',subtitle:'chartSubtitle',seriesAttr:'data-series',data:monthChartData(),monthly:true};
}
function drawChart(mode='month'){
 const isYear=mode==='year',state=chartStates[mode],config=chartConfig(mode);
 const canvas=$(config.canvas),rect=canvas.getBoundingClientRect();const W=rect.width,H=rect.height;if(W<1||H<1)return;
 const dpr=window.devicePixelRatio||1;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 const ctx=canvas.getContext('2d');ctx.scale(canvas.width/W,canvas.height/H);
 const data=config.data,active=series.filter(s=>document.querySelector('['+config.seriesAttr+'="'+s.key+'"]').checked);
 const available=data.filter(r=>!r.missing),monthly=config.monthly;
 $(config.subtitle).textContent=(monthly?'Monatliche Werte':$('annualInterval').value==='sum'?'Jahressummen':'Durchschnitt je erfasstem Monat')+' in Euro'+(available.length?' · '+(monthly?shortDate.format(date(available[0].month))+' – '+shortDate.format(date(available.at(-1).month)):available[0].year+' – '+available.at(-1).year):'');
 ctx.font='14px sans-serif';ctx.textBaseline='middle';
 if(!available.length||!active.length){ctx.fillStyle='#64736c';ctx.textAlign='center';ctx.fillText(available.length?'Wähle mindestens eine Datenreihe aus.':'Keine Daten für diesen Zeitraum.',W/2,H/2);state.geometry=null;$(config.tip).hidden=true;return;}
 const vals=available.flatMap(r=>active.map(s=>r[s.key]/100));const max=Math.max(0,...vals),min=Math.min(0,...vals);
 const raw=(max-min||1000)/5;const pow=10**Math.floor(Math.log10(raw));const step=([1,2,2.5,5,10].find(v=>v*pow>=raw)||10)*pow;const top=Math.max(step,Math.ceil(max/step)*step),bottom=Math.floor(min/step)*step;
 const pad={l:isYear?(W<480?62:79):(W<480?51:69),r:15,t:13,b:35};const plotW=W-pad.l-pad.r,plotH=H-pad.t-pad.b;
 const x=i=>pad.l+(data.length===1?plotW/2:plotW*i/(data.length-1));const y=v=>pad.t+plotH*(top-v/100)/(top-bottom);
 ctx.font=(W<480?'11':'12')+'px sans-serif';ctx.lineWidth=1;ctx.textBaseline='middle';
 for(let v=bottom;v<=top+step/10;v+=step){const Y=y(v*100);ctx.strokeStyle='#e2e9e3';ctx.beginPath();ctx.moveTo(pad.l,Y);ctx.lineTo(W-pad.r,Y);ctx.stroke();ctx.fillStyle='#728077';ctx.textAlign='right';let tick=isYear&&Math.abs(v)>=10000?new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(v/1000)+' Tsd.':new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}).format(v)+' €';ctx.fillText(tick,pad.l-7,Y);}
 const maxTicks=W<480?4:9;const positions=[...new Set(Array.from({length:Math.min(data.length,maxTicks)},(_,i)=>Math.round(i*(data.length-1)/Math.max(1,Math.min(data.length,maxTicks)-1))))];
 ctx.textBaseline='top';ctx.textAlign='center';ctx.fillStyle='#728077';for(const i of positions){const r=data[i];let txt=monthly&&data.length<=36?shortDate.format(date(r.month)):String(r.year||r.month.slice(0,4));let X=Math.max(pad.l+15,Math.min(W-pad.r-17,x(i)));ctx.fillText(txt,X,H-pad.b+10);}
 for(const s of active){ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=W<480?1.8:2.2;ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=1;i<data.length;i++){const a=data[i-1],b=data[i];if(a.missing||b.missing)continue;ctx.setLineDash([a,b].some(r=>r.source==='estimate'||r.source==='training')?[4,4]:[]);ctx.beginPath();ctx.moveTo(x(i-1),y(a[s.key]));ctx.lineTo(x(i),y(b[s.key]));ctx.stroke();}
  ctx.setLineDash([]);if(isYear||data.length<=36){for(let i=0;i<data.length;i++){if(data[i].missing)continue;ctx.beginPath();ctx.arc(x(i),y(data[i][s.key]),isYear?3:2.4,0,Math.PI*2);ctx.fill();}}
 }
 state.geometry={data,active,x,y,pad,plotW,plotH,W,H};
 const tip=$(config.tip);
 if(state.hover!==null&&data[state.hover]&&!data[state.hover].missing){
  const r=data[state.hover],X=x(state.hover);
  ctx.strokeStyle='#90a49a';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(X,pad.t);ctx.lineTo(X,pad.t+plotH);ctx.stroke();ctx.setLineDash([]);
  tip.replaceChildren();const strong=document.createElement('strong');strong.textContent=r.label;tip.append(strong);
  for(const s of active){ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(X,y(r[s.key]),4.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke();
   const line=document.createElement('div');line.className='tip-line '+s.key;const key=document.createElement('span');key.textContent=s.label;const value=document.createElement('b');value.textContent=money(r[s.key]);line.append(key,value);tip.append(line);}
  if(r.source==='estimate'||r.source==='training'){const small=document.createElement('div');small.className='small';small.textContent=isYear?r.estimated+' Monate geschätzt':'Teilweise geschätzt';tip.append(small);}
  tip.hidden=false;tip.style.top='12px';tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth-1,X+12+(X>W/2?-tip.offsetWidth-24:0)))+'px';
 }else tip.hidden=true;
}
function switchTab(tab){
 activeTab=tab;
 document.querySelectorAll('[data-tab]').forEach(btn=>{const selected=btn.dataset.tab===tab;btn.setAttribute('aria-selected',selected?'true':'false');btn.tabIndex=selected?0:-1;});
 document.querySelectorAll('[data-view]').forEach(panel=>panel.hidden=panel.dataset.view!==tab);
 if(tab==='month'||tab==='year')requestAnimationFrame(()=>drawChart(tab));
}
const tabs=[...document.querySelectorAll('[data-tab]')];
tabs.forEach((btn,i)=>{btn.addEventListener('click',()=>switchTab(btn.dataset.tab));btn.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;else if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();switchTab(tabs[next].dataset.tab);tabs[next].focus();});});
for(const [mode,canvasId,wrapperId] of [['month','chart','chartWrapper'],['year','annualChart','annualWrapper']]){
 const canvas=$(canvasId),state=chartStates[mode];const pointer=e=>{const g=state.geometry;if(!g)return;const rect=canvas.getBoundingClientRect(),px=e.clientX-rect.left;state.hover=Math.min(g.data.length-1,Math.max(0,Math.round((px-g.pad.l)/g.plotW*(g.data.length-1))));drawChart(mode);};
 canvas.addEventListener('pointermove',pointer);canvas.addEventListener('pointerdown',pointer);canvas.addEventListener('pointerleave',()=>{state.hover=null;drawChart(mode);});
 new ResizeObserver(()=>drawChart(mode)).observe($(wrapperId));
}
function setMonthYear(y){$('monthChartYear').value=y;range='all';chartStates.month.hover=null;document.querySelectorAll('[data-range]').forEach(b=>b.classList.toggle('active',b.dataset.range==='all'&&y==='all'));renderMonth();}
$('monthChartYear').addEventListener('change',()=>setMonthYear($('monthChartYear').value));
$('ranges').addEventListener('click',e=>{const btn=e.target.closest('button[data-range]');if(!btn)return;range=btn.dataset.range;$('monthChartYear').value='all';chartStates.month.hover=null;document.querySelectorAll('[data-range]').forEach(b=>b.classList.toggle('active',b===btn));renderMonth();});
document.querySelectorAll('[data-series]').forEach(input=>input.addEventListener('change',()=>drawChart('month')));
document.querySelectorAll('[data-annual-series]').forEach(input=>input.addEventListener('change',()=>drawChart('year')));
$('annualInterval').addEventListener('change',()=>{chartStates.year.hover=null;drawChart('year');});
for(const id of ['annualFrom','annualTo'])$(id).addEventListener('change',()=>{const from=$('annualFrom'),to=$('annualTo');if(from.value!=='all'&&to.value!=='all'&&from.value>to.value){if(id==='annualFrom')to.value=from.value;else from.value=to.value;}chartStates.year.hover=null;renderAnnual();});
$('showMonthRecords').onclick=()=>{$('yearFilter').value=$('monthChartYear').value;page=1;renderTable();switchTab('records');$('recordsPanel').scrollIntoView({block:'start',behavior:'smooth'});};
$('yearFilter').onchange=()=>{page=1;renderTable();};$('prevPage').onclick=()=>{page--;renderTable();};$('nextPage').onclick=()=>{page++;renderTable();};
function parseAmount(value){const s=value.trim().replace(/\s|€/g,'');if(!s)return null;let n=s;if(n.includes(',')){n=n.replace(/\./g,'').replace(',','.');}if(!/^-?\d+(\.\d{1,2})?$/.test(n))return null;const v=Math.round(Number(n)*100);return Number.isSafeInteger(v)&&Math.abs(v)<=10000000000?v:null;}
function writeAmount(id,cents){$(id).value=number.format(cents/100);}
function autoNet(){const g=parseAmount($('grossInput').value),d=parseAmount($('dedInput').value);if(g!==null&&d!==null)writeAmount('netInput',g-d);}
function autoDed(){const g=parseAmount($('grossInput').value),n=parseAmount($('netInput').value);if(g!==null&&n!==null)writeAmount('dedInput',g-n);}
$('grossInput').addEventListener('input',autoNet);$('dedInput').addEventListener('input',autoNet);$('netInput').addEventListener('input',autoDed);
function updateTaxHint(){const month=$('monthInput').value;const value=$('taxClassInput').value;$('taxHint').textContent=value==='auto'&&month?'Aus Zeitleiste: '+historicalTax(month):'';$('childAllowanceHint').textContent=$('childAllowanceInput').value==='auto'&&month?'Aus Zeitleiste: '+historicalAllowance(month):'';}
$('monthInput').addEventListener('change',updateTaxHint);$('taxClassInput').addEventListener('change',updateTaxHint);$('childAllowanceInput').addEventListener('change',updateTaxHint);
function openEdit(row=null){
 editing=row;const current=new Date();const latest=records.at(-1);$('editTitle').textContent=row?'Monat bearbeiten':'Monat hinzufügen';$('monthInput').value=row?row.month:(latest?monthString(monthIndex(latest.month)+1):current.getFullYear()+'-'+String(current.getMonth()+1).padStart(2,'0'));$('monthInput').min='1900-01';$('monthInput').max='9999-12';
 for(const [id,key] of [['grossInput','gross'],['dedInput','deductions'],['netInput','net']])$(id).value=row?number.format(row[key]/100):'';
 $('taxClassInput').value=row?.taxClass||'auto';$('childAllowanceInput').value=row?.childAllowance||'auto';updateTaxHint();$('noteInput').value=row?row.note:'';$('formError').textContent='';$('deleteBtn').hidden=!row;$('editDialog').showModal();
}
document.querySelectorAll('[data-add]').forEach(btn=>btn.onclick=()=>openEdit());document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>$('editDialog').close());
$('editForm').onsubmit=e=>{
 e.preventDefault();const month=$('monthInput').value,gross=parseAmount($('grossInput').value),deductions=parseAmount($('dedInput').value),net=parseAmount($('netInput').value);
 const err=$('formError');if([gross,deductions,net].some(v=>v===null)){err.textContent='Bitte gültige Eurobeträge mit maximal zwei Nachkommastellen eingeben.';return;}
 if(gross-deductions!==net){err.textContent='Brutto minus Abzüge muss dem Zahlbetrag entsprechen.';return;}
 if(records.some(r=>r.month===month&&r.month!==editing?.month)){err.textContent='Es gibt bereits einen Eintrag für diesen Monat. Bitte bearbeite diesen.';return;}
 const next={month,gross,deductions,net,source:'manual',note:$('noteInput').value.trim()};
 if($('taxClassInput').value!=='auto')next.taxClass=$('taxClassInput').value;
 if($('childAllowanceInput').value!=='auto')next.childAllowance=$('childAllowanceInput').value;
 if(!validRecord(next)){err.textContent='Bitte Monat und Beträge überprüfen.';return;}
 if(editing&&editing.gross===gross&&editing.net===net&&editing.deductions===deductions&&editing.month===month)next.source=editing.source;
 if(persist([...records.filter(r=>r.month!==editing?.month),next])){$('editDialog').close();page=1;$('yearFilter').value='all';render();toast('Abrechnung gespeichert.');}
};
$('deleteBtn').onclick=()=>{if(editing&&confirm(monthName(editing.month)+' wirklich löschen?')&&persist(records.filter(r=>r.month!==editing.month))){$('editDialog').close();render();toast('Abrechnung gelöscht.');}};
function downloadJSON(obj,name){
 const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function currentBackup(){return {format:'mein-gehalt-v2',records,profile};}
$('exportBtn').onclick=async()=>{
 const btn=$('exportBtn');btn.disabled=true;btn.textContent='Datei wird erstellt …';
 try{
  const response=await fetch('./'+PROJECT_SOURCE);
  if(!response.ok)throw Error('Quelle nicht verfügbar');
  const appDefinition=await response.json();
  if(appDefinition.format!=='mein-gehalt-source-v2'||appDefinition.appVersion!==APP_VERSION||!Array.isArray(appDefinition.files))throw Error('Falsche App-Version');
  downloadJSON({format:'mein-gehalt-complete-v2',exportedAt:new Date().toISOString(),personalData:currentBackup(),appDefinition},'Mein Gehalt.json');
  toast('Datei mit Daten und App-Stand exportiert.');
 }catch(e){toast('Datei konnte nicht vollständig erstellt werden. Öffne die App einmal online und versuche es erneut.');}finally{btn.disabled=false;btn.textContent='Datei exportieren';}
};
document.querySelectorAll('[data-import]').forEach(btn=>btn.onclick=()=>$('importFile').click());
$('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const obj=JSON.parse(await file.text()),decoded=decodeBackup(obj);if(!decoded)throw Error('Ungültige Datei');if(!records.length||confirm('Die Sicherung enthält '+decoded.records.length+' Monate. Alle lokalen Abrechnungen und die persönliche Historie durch die Sicherung ersetzen? Die App-Version bleibt unverändert.')){if(persist(decoded.records,decoded.profile)){page=1;$('yearFilter').value='all';$('monthChartYear').value='all';$('annualFrom').value='all';$('annualTo').value='all';range='all';render();switchTab('month');toast('Persönliche Daten importiert. App-Version unverändert.');}}}catch(error){toast('Diese Datei ist keine gültige Mein-Gehalt-Sicherung.');}finally{e.target.value='';}};
$('forwardBtn').onclick=FuchsFenster.teilen;$('newsBtn').onclick=FuchsFenster.neuigkeiten;
document.querySelectorAll('[data-legal]').forEach(btn=>btn.onclick=()=>$(btn.dataset.legal).showModal());
document.querySelectorAll('[data-close-legal]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;$('installBtn').hidden=true;toast('App installiert.');});
$('installBtn').onclick=async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;}catch{$('installDialog').showModal();}}else $('installDialog').showModal();};
document.querySelectorAll('[data-close-install]').forEach(btn=>btn.onclick=()=>$('installDialog').close());
if(matchMedia('(display-mode: standalone)').matches||window.navigator.standalone)$('installBtn').hidden=true;
function ready(){$('installBtn').disabled=false;const offline=!navigator.onLine;$('offlineStatus').className='status ready';$('offlineStatus').replaceChildren(document.createElement('i'),document.createTextNode(offline?'Offline':'Offline bereit'));}
let swRegistration=null,installRequested=false,reloadDone=false,checkingUpdate=false;
const updateButtons=[...document.querySelectorAll('[data-update]')];
function updateStatus(message,action='check',busy=false){
 $('updateStatus').textContent=message;
 updateButtons.forEach(btn=>{btn.disabled=busy;btn.dataset.action=action;btn.classList.toggle('update-available',action==='install');const label=btn.querySelector('[data-update-label]');if(label)label.textContent=action==='install'?'Update installieren':busy?'Wird geprüft …':btn.classList.contains('update-top')?'Update':'Update prüfen';btn.setAttribute('aria-label',action==='install'?'Verfügbares App-Update installieren':'App-Update prüfen');});
}
function noticeWaiting(reg){if(reg.waiting){updateStatus('Ein Update ist verfügbar. Installiere es, um die neue Version zu nutzen. Deine Daten bleiben erhalten.','install');FuchsFenster.angebot();return true;}return false;}
function watchInstalling(reg){
 const worker=reg.installing;if(!worker)return;
 worker.addEventListener('statechange',()=>{if(worker.state==='installed'){checkingUpdate=false;if(!noticeWaiting(reg))updateStatus('App ist aktuell.');}else if(worker.state==='redundant'){checkingUpdate=false;updateStatus('Update konnte nicht geladen werden. Bitte erneut prüfen.');}});
}
function installUpdate(){
 installRequested=true;updateStatus('Update wird installiert. Deine Daten bleiben gespeichert.','install',true);
 swRegistration.waiting.postMessage({type:'SKIP_WAITING'});
 setTimeout(()=>{if(!reloadDone){updateStatus('Falls die neue Version noch nicht sichtbar ist, schließe die App und öffne sie erneut.');}},15000);
}
// Update-Fenster des Fuchses und „Weiterleiten“ (fuchsfenster.js). Verschickt wird nur der Link, nie Gehaltsdaten.
FuchsFenster.start({version:APP_VERSION,prefix:'mein-gehalt-public-v2-',url:'https://gehalt.fuchs-boule.de/',betreff:'Mein Gehalt',
 text:'Schau dir mal „Mein Gehalt“ an: Damit behältst du dein Gehalt Monat für Monat im Blick. Kostenlos, ohne Konto und auch ohne Internet:',
 sicher:'Deine Abrechnungen bleiben erhalten.',hinweis:'Verschickt wird nur der Link zur App. Deine Gehaltsdaten bleiben auf deinem Gerät.',
 wartet:()=>!!swRegistration?.waiting,installieren:installUpdate});
async function checkOrInstallUpdate(){
 if(!('serviceWorker' in navigator)){toast('Dieser Browser unterstützt keine App-Updates.');return;}
 if(!swRegistration){toast('Die App wird noch vorbereitet. Versuche es gleich erneut.');return;}
 if(swRegistration.waiting){FuchsFenster.angebot(true);return;}
 if(!navigator.onLine){toast('Für eine Update-Prüfung brauchst du kurz eine Internetverbindung.');return;}
 if(checkingUpdate)return;
 checkingUpdate=true;updateStatus('Suche nach neuer Version …','check',true);
 try{
  await swRegistration.update();
  if(noticeWaiting(swRegistration)){checkingUpdate=false;return;}
  if(swRegistration.installing){watchInstalling(swRegistration);updateStatus('Update wird geladen …','check',true);return;}
  checkingUpdate=false;updateStatus('Du verwendest die aktuelle Version '+APP_VERSION+'.');toast('Keine neuere Version gefunden.');
 }catch(e){checkingUpdate=false;updateStatus('Update-Prüfung nicht möglich. Bitte mit Internetverbindung erneut versuchen.');toast('Update-Prüfung fehlgeschlagen.');}
}
updateButtons.forEach(btn=>btn.onclick=checkOrInstallUpdate);
$('appVersion').textContent=APP_VERSION;
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(installRequested&&!reloadDone){reloadDone=true;location.reload();}});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  swRegistration=reg;noticeWaiting(reg);watchInstalling(reg);reg.addEventListener('updatefound',()=>watchInstalling(reg));
  return navigator.serviceWorker.ready;
 }).then(()=>{ready();window.addEventListener('online',ready);window.addEventListener('offline',ready);}).catch(()=>{$('offlineStatus').textContent='Offline nicht verfügbar';updateStatus('App-Updates sind in diesem Browser nicht verfügbar.');});
}else{$('offlineStatus').textContent='Offline nicht verfügbar';updateStatus('App-Updates sind in diesem Browser nicht verfügbar.');}
render();
