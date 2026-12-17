/* Shared business workspace for /app and the iPhone. */
const desk=(()=>{
 const tx=financeText,F=window.VystavFinance,ios=document.documentElement.classList.contains('ios');
 const S=(s,c)=>tx(s,c||s),moneyOf=r=>money(r.amount,r.currency);
 const plusDays=(day,n)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return dateInput(d)};
 const svg={
  folder:'M3 19V5h6l2 3h10v11H3Z M3 10h18',doc:'M6 3h8l5 5v13H6z M14 3v6h5 M9 13h7m-7 4h5',
  offer:'M3 5v7l9 9 9-9-9-9H5a2 2 0 0 0-2 2ZM8 8h.1',bill:'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2Z M9 9h6m-6 4h6',
  chart:'M4 20V4m0 16h17M9 16v-4m5 4V5m5 11V9',bank:'M2 9l10-6 10 6H2Zm4 3v6m6-6v6m6-6v6M3 21h18',
  box:'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4m-9 4v10M7 5l9 4',
  repeat:'M18 3l3 3-3 3M3 12V9a3 3 0 0 1 3-3h15M6 21l-3-3 3-3m15-3v3a3 3 0 0 1-3 3H3',
  inbox:'M3 13 6 4h12l3 9v7H3z M3 13h5l2 3h4l2-3h5',wallet:'M20 9V6H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h14v-5M4 7l12-4v3M21 11h-5a2 2 0 0 0 0 4h5z',
  in:'M18 6 6 18M6 7v11h11',out:'M6 18 18 6M7 6h11v11',back:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v2',plus:'M5 12h14M12 5v14',cross:'m6 6 12 12M6 18 18 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  tune:'M3 7h3m4 0h11M3 17h11m4 0h3M8 4v6m8 4v6',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 20a8 7 0 0 1 16 0',
  copy:'M8 8h12v13H8zM15 5V3H4v13h1',pen:'M4 16 16 4l4 4L8 20l-5 1zM14 6l4 4',sync:'M5 8a8 8 0 0 1 14 0l1 2m0-5v5h-5M4 14l1 2a8 8 0 0 0 14 0M4 19v-5h5',
  filter:'M3 5h18l-7 8v6l-4 2v-8Z',calendar:'M4 6h16v15H4z M8 3v5m8-5v5M4 11h16',check:'m4 12 5 5L20 6'
 };
 const icon=(id,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${svg[id]||svg.doc}"/></svg>`;
 const types=()=>({
  home:['Doklady','folder'],out:[S('Vystavené faktúry','Vydané faktury'),'doc'],
  offer:[S('Cenové ponuky','Cenové nabídky'),'offer',S('Cenová ponuka','Cenová nabídka'),'CP'],
  advance:[S('Zálohové faktúry','Zálohové faktury'),'doc',S('Zálohová faktúra','Zálohová faktura'),'ZF'],
  tax:[S('Daňové doklady k platbe','Daňové doklady k platbě'),'bill',S('Daňový doklad k platbe','Daňový doklad k platbě'),'DD'],
  credit:['Dobropisy','repeat','Dobropis','DB'],sale:[S('Predajky','Prodejky'),'wallet',S('Predajka','Prodejka'),'PR'],
  template:[S('Šablóny','Šablony'),'copy',S('Šablóna','Šablona'),'T'],
  purchase:[S('Prijaté faktúry','Přijaté faktury'),'in',S('Prijatá faktúra','Přijatá faktura'),'PF'],
  receipt:[S('Účtenky','Účtenky'),'bill',S('Účtenka'),'U'],
  cashin:[S('Príjmové doklady','Příjmové doklady'),'in',S('Príjmový pokladničný doklad','Příjmový pokladní doklad'),'PP'],
  cashout:[S('Výdavkové doklady','Výdajové doklady'),'out',S('Výdavkový pokladničný doklad','Výdajový pokladní doklad'),'VP'],
  stock:[S('Cenník a sklad','Ceník a sklad'),'box'],inbox:[S('Schránka','Schránka'),'inbox'],bank:[S('Bankové pohyby','Bankovní pohyby'),'bank'],
  payments:[S('Úhrady'),'wallet'],auto:[S('Pravidelné faktúry','Pravidelné faktury'),'repeat'],
  reminders:[S('Upomienky','Upomínky'),'calendar'],settings:[S('Vzhľad a zabezpečenie','Vzhled a zabezpečení'),'tune'],
  charts:[S('Výsledky podnikania','Výsledky podnikání'),'chart'],clients:[S('Adresár','Adresář'),'user'],sync:[S('Synchronizácia','Synchronizace'),'sync']
 });
 const label=k=>types()[k]?.[0]||k;
 const btn=(action,text,kind='',symbol='')=>`<button type="button" class="nc-btn ${kind}" data-nc="${esc(action)}">${symbol?icon(symbol,19):''}${esc(text)}</button>`;
 const mini=(a,ic,title)=>`<button type="button" class="nc-mini" data-nc="${esc(a)}" aria-label="${esc(title)}" title="${esc(title)}">${icon(ic)}</button>`;
 const row=(action,name,sub='',right='',ic='',color='')=>`<button type="button" class="nc-row" data-nc="${esc(action)}">${ic?icon(ic):''}<span>${esc(name)}${sub?`<small>${esc(sub)}</small>`:''}</span><b class="${color}">${esc(right)}</b>${icon('right',16)}</button>`;
 const group=(title,body)=>`<section class="nc-group">${title?`<h3>${esc(title)}</h3>`:''}<div class="nc-list">${body}</div></section>`;
 const empty=(text,action='')=>`<div class="nc-empty">${esc(text)}${action}</div>`;
 const field=(title,name,value='',more='',type='text')=>`<label class="nc-field">${esc(title)}<input name="${name}" type="${type}" value="${esc(value)}" ${more}></label>`;
 const pick=(title,name,options,current)=>`<label class="nc-field">${esc(title)}<select name="${name}">${options.map(([k,t])=>`<option value="${esc(k)}" ${String(current)===String(k)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 const pair=(a,b)=>'<div class="nc-pair">'+a+b+'</div>';
 const check=(name,title,yes)=>`<label class="nc-check"><input type="checkbox" name="${name}" ${yes?'checked':''}>${esc(title)}</label>`;
 const segment=(name,opts,key)=>`<div class="nc-segment" data-segment="${name}">${opts.map(([id,text])=>`<button type="button" data-nc="${name}:${id}" aria-pressed="${key===id}">${esc(text)}</button>`).join('')}</div>`;
 const units=[['EUR','EUR (€)'],['CZK','CZK (Kč)']];
 const owner=()=>state.session?.user?.id;
 const who=()=>localKey('books');
 const main=$('.main',app),root=document.createElement('section');
 root.id='ncDesk';root.className='nc';root.hidden=true;main.append(root);
 let route='',focusId='',stack=[],startY=0,currentUser='',search='',filter='all',dir=1;
 const pop=document.createElement('dialog');pop.className='nc nc-window';document.body.append(pop);
 const cancel=()=>{if(pop.open)pop.close();pop.replaceChildren()};
 const warn=e=>S('Zmenu sa nepodarilo uložiť. Skontroluj údaje a voľné miesto.','Změnu se nepodařilo uložit. Zkontroluj údaje a volné místo.');
 const failure=e=>{const el=$('[role=alert]',pop);if(pop.open&&el){el.textContent=typeof e==='string'?e:warn(e);el.scrollIntoView({block:'nearest'})}else notify(typeof e==='string'?e:warn(e))};
 const motion=(el,x=24)=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&el?.animate)el.animate([{opacity:.22,translate:x+'px 0'},{opacity:1,translate:'0 0'}],{duration:280,easing:'cubic-bezier(.2,.8,.25,1)'})};
 function backPop(){
   if(checking||$("form[inert]",pop))return;
   if($('form[data-changed]',pop)&&!confirm(S('Zahodiť neuložené zmeny?','Zahodit neuložené změny?')))return;
   cancel();
 }
 pop.oncancel=e=>{e.preventDefault();backPop()};
 function panel(title,body,save,submit=S('Uložiť','Uložit')){
   const session=who();
   pop.innerHTML=`<form class="nc-form"><header>${mini('cancel','cross',S('Zavrieť','Zavřít'))}<h2 id="ncTitle">${esc(title)}</h2>${save?`<button type="submit" class="nc-done">${esc(submit)}</button>`:'<span></span>'}</header><div class="nc-scroll">${body}<p role="alert"></p></div></form>`;
   pop.setAttribute('aria-labelledby','ncTitle');const form=$('form',pop);
   form.oninput=()=>{if(save)form.dataset.changed='1'};
   form.onsubmit=async e=>{
     e.preventDefault();if(!save||form.inert||session!==who())return;
     form.inert=true;
     try{if(await save(Object.fromEntries(new FormData(form)),form)!==false&&form.isConnected&&session===who()){cancel();draw()}}
     catch(e){failure(e)}
     finally{form.inert=false}
   };
   if(!pop.open){pop.showModal();if(matchMedia('(pointer:coarse)').matches)$('header button',form)?.blur()}else motion(form);
   return form;
 }
 const safeName=s=>String(s||'nacas').replace(/[^\w.-]/g,'-').slice(0,100);
 async function send(blob,name){
   if(ios&&typeof phoneExport==='function')return phoneExport(blob,name);
   downloadBlob(blob,name);
 }
 const getDoc=id=>books.get(id);
 const records=k=>books.all(k).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.number).localeCompare(String(a.number)));
 const moneySum=list=>{
   const sums={EUR:0,CZK:0};for(const r of list)sums[invoiceCurrency(r)]+=F.toMinor(r.amount);
   return Object.entries(sums).filter(([,n])=>n).map(([k,n])=>minorText(n,k)).join(' + ')||money(0);
 };
 function directory(){
   const list=keys=>keys.map(k=>{
     const count=k==='out'?state.invoices.length:k==='clients'?state.clients.length:k==='payments'?payments().length:k==='stock'?inventory().length:records(k).length;
     return row('go:'+k,label(k),'',count||'',types()[k][1]);
   }).join('');
   return `<div class="nc-columns"><div>${group(S('Predaj','Prodej'),list(['out','offer','advance','tax','credit','sale','template','auto']))}${group(S('Kontakty a tovar','Kontakty a zboží'),list(['clients','stock']))}</div><div>${group(S('Nákup'),list(['inbox','purchase','receipt']))}${group(S('Peniaze','Peníze'),list(['bank','payments','cashin','cashout','reminders']))}${group('',list(['charts','settings']))}</div></div>`;
 }
 function renderBody(){
   if(focusId&&getDoc(focusId))return docDetail(getDoc(focusId));
   const page={home:directory,charts:chartView,settings:preferences,stock:stockList,inbox:inboxList,bank:bankList,payments:paymentList,auto:automations,reminders:automations,sync:syncView}[route];
   return page?page():docList(route);
 }
 const syncLabel=()=>({storage:S('Úložisko nedostupné','Úložiště nedostupné'),local:S('Len v zariadení','Jen v zařízení'),offline:'Offline',sync:S('Synchronizujem…','Synchronizuji…'),conflict:S('Skontroluj zmeny','Zkontroluj změny'),cloud:books.pending()?S('Čaká na uloženie','Čeká na uložení'):S('Synchronizované','Synchronizováno')})[books.status()]||S('Načítavam…','Načítám…');
 function draw(enter=false){
   if(!route||!owner()||currentUser!==who())return;
   const d=getDoc(focusId);
   const name=d?d.number||d.name||label(route):label(route);
   const current=['inbox','bank','stock','charts','settings'].includes(route)?route:'home';
   for(const a of $$('.nc-nav button',app))a.setAttribute('aria-current',a.dataset.nc==='go:'+current?'page':'false');
   const create=types()[route]?.[3]||['stock','inbox','bank'].includes(route);
   root.innerHTML=`<header class="nc-head">${mini('back','back',S('Späť','Zpět'))}<h1>${esc(name)}</h1><div>${d?(d.provider||d.link||d.invoiceId||d.type==='purchase'&&records('bank').some(x=>x.link===d.id)?'':mini('edit:'+d.id,'pen',S('Upraviť','Upravit'))):create?mini('new:'+route,'plus',S('Pridať','Přidat')):route==='home'?mini('create','plus',S('Nový doklad')):route==='charts'?mini('cards','tune',S('Upraviť prehľad','Upravit přehled')):''}</div></header>
   <div class="nc-content">${renderBody()}<button type="button" class="nc-sync" data-nc="go:sync">${icon('sync',15)}<span>${syncLabel()}</span></button></div>`;
   if(enter){window.scrollTo(0,0);motion($('.nc-content',root),dir*46)}
   if(route==='charts')loadChartRate();
   if(route==='bank')markRead();
   updateList();
 }
 function go(k='home',id='',replace=false){
   if(!owner()||checking)return;
   if(k==='out'||k==='clients'){leave(false);if(k==='clients')renderView('clients');else showInvoiceList();return}
   if(!types()[k])return;
   closeActionMenus();closeProfileMenu();closeNotificationMenuV5();
   if(!route){
     ++detailRevision;startY=window.scrollY;currentUser=who();stack=[];
     if(k!=='home')stack.push({route:'home',y:0,search:'',filter:'all',focusId:''});
   }else if(!replace&&(route!==k||id!==focusId))stack.push({route,focusId,y:window.scrollY,filter,search});
   route=k;focusId=id;dir=1;filter='all';search='';
   root.hidden=false;main.dataset.desk='open';document.documentElement.classList.add('nc-open');
   draw(true);
 }
 function leave(restore=true){
   if(!route)return;
   root.hidden=true;root.replaceChildren();route=focusId='';stack=[];
   for(const a of $$('.nc-nav button',app))a.removeAttribute('aria-current');
   delete main.dataset.desk;document.documentElement.classList.remove('nc-open');
   if(restore)window.scrollTo(0,startY);
 }
 function back(){
   if(pop.open)return backPop();
   if(!route)return;
   const old=stack.pop();if(!old)return leave();
   ({route,focusId,filter,search}=old);dir=-1;draw(true);window.scrollTo(0,old.y);
 }
 function create(){
   panel(S('Nový doklad'),group('',row('invoice',S('Faktúra','Faktura'),'','','doc')+['offer','advance','purchase','receipt','sale','credit','tax','cashin','cashout','template'].map(k=>row('new:'+k,types()[k][2],'','',types()[k][1])).join('')));
 }
 /* DESK_MODULES */
})();
