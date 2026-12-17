 let chartPeriod='months',chartYear=Number(today().slice(0,4)),point=-1,chartCurrency=null;
 const chartPrefs=()=>books.get('cards')||{income:true,cost:true,debt:true,bank:true,stock:false};
 const periods=()=>[['months',S('Mesiace','Měsíce')],['quarters',S('Štvrťroky','Čtvrtletí')],['years',S('Roky','Roky')]];
 function chartData(){
   const year=chartYear,annual=chartPeriod==='years',q=chartPeriod==='quarters';
   const list=payments().filter(r=>annual?Number(r.date.slice(0,4))>=year-4&&Number(r.date.slice(0,4))<=year:r.date.startsWith(String(year)+'-'));
   const labels=annual?Array.from({length:5},(_,i)=>String(year-4+i)):q?['Q1','Q2','Q3','Q4']:S('Jan Feb Mar Apr Máj Jún Júl Aug Sep Okt Nov Dec','Led Úno Bře Dub Kvě Čvn Čvc Srp Zář Říj Lis Pro').split(' ');
   const groups=labels.map((name,i)=>({name,i,income:0,cost:0,entries:[]}));
   const currencies=[...new Set(list.map(invoiceCurrency))];
   const rate=validEuroRate(latestRate)?latestRate:null;
   const mix=currencies.length>1,split=mix&&!rate;
   const base=split?(chartCurrency||domesticCurrency()):mix?domesticCurrency():currencies[0]||domesticCurrency();
   for(const r of list){
     if(split&&r.currency!==base)continue;
     const month=Number(r.date.slice(5,7))-1;
     const g=groups[annual?Number(r.date.slice(0,4))-year+4:q?Math.floor(month/3):month];
     if(!g)continue;
     const n=Math.abs(F.toMinor(r.amount));
     const value=r.currency===base?n:convertedMinor(r.currency==='EUR'?n:0,r.currency==='CZK'?n:0,base,rate.czk);
     g[r.amount>=0?'income':'cost']+=value;g.entries.push(r);
   }
   const selected=groups[point];
   const income=selected?selected.income:groups.reduce((s,g)=>s+g.income,0);
   const cost=selected?selected.cost:groups.reduce((s,g)=>s+g.cost,0);
   const fmt=n=>(mix&&!split?'≈ ':'')+minorText(n,base);
   return {groups,income,cost,selected,mix,split,base,rate,fmt,span:annual?(year-4)+' – '+year:String(year)};
 }
 function chartView(){
   const {groups,income,cost,selected,mix,split,base,rate,fmt,span}=chartData(),prefs=chartPrefs();
   const title=S('Rozdiel príjmov a výdavkov','Rozdíl příjmů a výdajů');
   const max=Math.max(1,...groups.flatMap(g=>[prefs.income?g.income:0,prefs.cost?g.cost:0]));
   function line(key,color){
     const path=groups.map((g,i)=>(i?'L':'M')+((i+.5)*100/groups.length)+','+(98-g[key]*96/max)).join(' ');
     return '<path d="'+path+'" stroke="'+color+'" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
   }
   const trend=prefs.trend?'<svg class="nc-trend" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+(prefs.income?line('income','#396af3'):'')+(prefs.cost?line('cost','#0bab91'):'')+'</svg>':'';
   const h=v=>v?Math.max(1,v/max*100):0;
   const cards=[
     [prefs.income,S('Príjmy','Příjmy'),fmt(income),'revenue'],
     [prefs.cost,S('Výdavky','Výdaje'),fmt(cost),'expense']
   ].filter(r=>r[0]);
   const rows=selected?.entries||groups.flatMap(g=>g.entries).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
   return segment('period',periods(),chartPeriod)+`<section class="nc-graph">
     <div class="nc-between">${mini('year:prev','back',S('Predchádzajúce obdobie','Předchozí období'))}<b>${esc(selected?selected.name+' · '+span:span)}</b>${mini('year:next','right',S('Nasledujúce obdobie','Další období'))}</div>
     <div class="nc-balance"><span>${title}</span><strong>${fmt(income-cost)}</strong></div>
     ${split?segment('currency',units,base):''}
     <div class="nc-bars">${trend}${groups.map(g=>`<button data-nc="point:${g.i}" aria-pressed="${point===g.i}" aria-label="${esc(g.name+' · '+S('Príjmy','Příjmy')+' '+fmt(g.income)+' · '+S('Výdavky','Výdaje')+' '+fmt(g.cost))}"><span><i style="height:${prefs.income&&!prefs.trend?h(g.income):0}%"></i><i style="height:${prefs.cost&&!prefs.trend?h(g.cost):0}%"></i></span><small>${esc(g.name)}</small></button>`).join('')}</div>
     <div class="nc-summary">${cards.map(([,title,sum,color])=>`<div><span class="${color}">${title}</span><b>${sum}</b></div>`).join('')}</div>
     ${mix?`<p>${esc(rateNote(rate))}</p>`:''}</section>
     ${group('',(prefs.debt?row('unpaid',pendingText(),'',moneySum(pendingInvoices()),'doc'):'')+(prefs.bank?row('go:bank',label('bank'),'',moneySum(records('bank')),'bank'):'')+(prefs.stock?row('go:stock',S('Pod minimom','Pod minimem'),'',inventory().filter(i=>quantity(i)<=i.min).length,'box'):'') )}
     ${group(selected?label('payments'):S('Posledné úhrady','Poslední úhrady'),rows.map(r=>row(r.action,r.name,r.number+' · '+displayDate(r.date),moneyOf(r),'',r.amount<0?'negative':'settled')).join('')||empty(S('V tomto období nie sú úhrady.','V tomto období nejsou úhrady.')))}`;
 }
 let chartFetching=false;
 function loadChartRate(){
   if(chartFetching||validEuroRate(latestRate))return;
   chartFetching=true;
   loadEuroRate().then(r=>{chartFetching=false;if(r&&route==='charts')draw()});
 }
 function cardsForm(){
   const prefs=chartPrefs(),options={trend:S('Čiarový graf','Čárový graf'),income:S('Príjmy','Příjmy'),cost:S('Výdavky','Výdaje'),debt:pendingText(),bank:label('bank'),stock:label('stock')};
   panel(S('Karty prehľadu','Karty přehledu'),Object.entries(options).map(([k,t])=>check(k,t,prefs[k])).join(''),async d=>{
     if(!d.income&&!d.cost)throw S('Vyber príjmy alebo výdavky.','Vyber příjmy nebo výdaje.');
     await books.save({id:'cards',type:'preference',...Object.fromEntries(Object.keys(options).map(k=>[k,!!d[k]]))});
   });
 }
 function preferences(){
   const mode=readPreference('nacas-style')||'system';
   return group(S('Vzhľad','Vzhled'),segment('theme',[['system',S('Systém')],['light',S('Svetlý','Světlý')],['dark',S('Tmavý')]],mode))+
     group(S('Prehľad','Přehled'),row('cards',S('Prispôsobiť karty','Přizpůsobit karty'),'','','chart')+row('go:sync',label('sync'),syncLabel(),'','sync'))+
     group(S('Účet'),row('mfa',S('Dvojfázové overenie','Dvoufázové ověření'),S('Overovacia aplikácia','Ověřovací aplikace'),'','lock')+row('company',S('Firma a fakturácia','Firma a fakturace'),'','','user'));
 }
 const systemDark=matchMedia('(prefers-color-scheme: dark)');
 function theme(value=readPreference('nacas-style')||'system'){
   const dark=value==='dark'||value==='system'&&systemDark.matches;
   document.documentElement.dataset.ncTheme=dark?'dark':'light';
   if(ios&&typeof phoneBridge==='function')phoneBridge('appearance',{value}).catch(()=>{});
 }
 systemDark.addEventListener('change',()=>theme());theme();
 function syncView(){
   const st=books.status(),p=books.pending();
   const hint=st==='cloud'&&!p?S('Doklady sú synchronizované s účtom.','Doklady jsou synchronizované s účtem.'):
    st==='storage'?S('Zariadenie nepovolilo ukladanie údajov.','Zařízení nepovolilo ukládání dat.'):
    S('Nové záznamy zostávajú v tomto zariadení až do synchronizácie. Nevymazávaj dáta aplikácie.','Nové záznamy zůstávají na tomto zařízení do synchronizace. Nemaž data aplikace.');
   return `<section class="nc-detail"><h2>${syncLabel()}</h2><p>${hint}</p><p>${S('Neodoslané záznamy','Neodeslané záznamy')} · ${p}</p>
   <div class="nc-actions">${btn('refresh',S('Synchronizovať','Synchronizovat'),'primary','sync')}${btn('backup',S('Záloha'),'','download')}${btn('restore',S('Obnoviť','Obnovit'))}</div></section>`+
   books.conflicts().map(r=>group(r.payload.name||r.payload.number||label(r.kind),
      `<div class="nc-detail"><p>${S('Zmenené na dvoch zariadeniach. Vyber verziu, ktorá zostane uložená.','Změněno na dvou zařízeních. Vyber verzi, která zůstane uložená.')}</p>`+
      [r,r.conflict].map((version,i)=>btn((i?'remote:':'local:')+r.id,(i?S('Server'):S('Zariadenie','Zařízení'))+' · '+(version.removed?S('Vymazané','Smazáno'):version.payload.party||version.payload.name||version.kind)+' '+(version.payload.amount!=null?moneyOf(version.payload):''))).join('')+'</div>')).join('');
 }
 async function backup(){
   const raw=JSON.stringify({version:1,owner:owner(),docs:books.all()});
   return send(new Blob([raw],{type:'application/json'}),'nacas-'+today()+'.json');
 }
 function restore(){
   const whoId=owner();
   panel(S('Obnoviť doklady','Obnovit doklady'),`<p>${S('Doplnia sa len chýbajúce záznamy rovnakého účtu.','Doplní se jen chybějící záznamy stejného účtu.')}</p><input type="file" name="file" accept=".json" required>`,async data=>{
     const copy=JSON.parse(await data.file.text());
     if(copy.version!==1||copy.owner!==whoId||!Array.isArray(copy.docs))throw S('Neplatná záloha');
     const rows=copy.docs.filter(d=>!getDoc(d.id)&&['offer','advance','tax','credit','sale','template','purchase','receipt','cashin','cashout','inbox','bank','movement','stock'].includes(d.type)&&!d.provider);
     if(rows.some(r=>!/^[\w-]{1,120}$/.test(r.id)||!Object.hasOwn(types(),r.type)&&r.type!=='movement'||types()[r.type]?.[3]&&(!Array.isArray(r.lines)||!r.lines.length||r.lines.some(l=>!l||typeof l.description!=='string'||!Number.isFinite(+l.quantity)||!Number.isFinite(+l.unit_price))||typeof r.number!=='string'||!Number.isFinite(+r.amount))||r.currency&&!['EUR','CZK'].includes(r.currency)||r.file&&!/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(r.file.data)||r.signature&&!/^data:image\/png;base64,/.test(r.signature)||r.removed))throw S('Neplatná záloha');
     await books.write(rows,whoId);notify(S('Obnovené','Obnoveno')+' · '+rows.length);
   });
 }
