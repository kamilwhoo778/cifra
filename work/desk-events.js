 const saveButtons=()=>S('Uložiť ako šablónu','Uložit jako šablonu');
 function flight(r){return {...r,id:undefined,invoiceId:null,number:nextDocNumber(r.type),date:today(),due:plusDays(today(),14),paid:false,paidOn:'',accepted:false,signature:null}}
 function editor(k,r){
   if(k==='bank'){
     if(r?.link||r?.provider)return failure(S('Bankový záznam je uzamknutý.','Bankovní záznam je uzamčený.'));
     return bankForm(r)
   }
   if(k==='inbox')return inboxForm(r);
   if(k==='stock')return stockForm(r);
   return docEditor(k,r);
 }
 async function dispatch(action){
   if(!owner())return;
   const [key,id]=action.split(':'),r=getDoc(focusId),d=getDoc(id);
   if(checking&&key!=='signout')return;
   switch(key){
     case 'go':return go(id);
     case 'unpaid':leave(false);return showInvoiceList('waiting');
     case 'open':if(d)return go(d.type,d.id);break;
     case 'create':return create();
     case 'back':return back();
     case 'cancel':return backPop();
     case 'detail':return go(route,id);
     case 'new':return editor(id);
     case 'edit':if(d?.invoiceId||d?.type==='purchase'&&records('bank').some(x=>x.link===d.id))throw S('Doklad je prepojený s úhradou.','Doklad je propojený s úhradou.');return editor(d.type,d);
     case 'copy':return docEditor(r.type,flight(r));
     case 'convert':return convertDoc(r);
     case 'accept':await books.save({...r,accepted:!r.accepted});break;
     case 'pdf':return pdfDoc(r);
     case 'process':return docEditor(id,{},r);
     case 'file':return send(dataBlob(r.file),safeName(r.file.name));
     case 'taxdoc':return docEditor('tax',{...flight(r),type:'tax',number:nextDocNumber('tax'),reference:r.number,date:r.paidOn||today()});
     case 'settle':{
       if(r.invoiceId||records('bank').some(b=>b.link===r.id))throw S('Najprv zruš párovanie v banke.','Nejdřív zruš párování v bance.');
       if(r.paid){await books.save({...r,paid:false,paidOn:''});break}
       return panel(S('Úhrada'),field(S('Dátum platby','Datum platby'),'paidOn',today(),'required max="'+today()+'"','date'),async data=>books.save({...r,paid:true,paidOn:data.paidOn}));
     }
     case 'remove':if(r?.provider||r?.invoiceId||r?.link||records('bank').some(x=>x.link===r.id))throw S('Najprv zruš párovanie.','Nejdřív zruš párování.');
       if(confirm(S('Odstrániť tento záznam?','Odstranit tento záznam?'))){await books.remove(r);back()}return;
     case 'match':return matchBank(r,id);
     case 'payPurchase':return matchBank(r,id,true);
     case 'unlink':if(confirm(S('Zrušiť väzbu? Doklad zostane uhradený.','Zrušit vazbu? Doklad zůstane uhrazený.'))){await books.save({...r,link:null})}break;
     case 'sample':return csvFile([['ID','Datum','Suma','Mena','VS','Protistrana']],'vypis');
     case 'import':return importBank();
     case 'bankSetup':return bankSetup();
     case 'stock':{const it=inventory().find(v=>v.id===id);if(!d)return stockForm(it);return go('stock',id)}
     case 'movement':return movement(r,id==='in');
     case 'move':return movement(r,d.qty>0,d);
     case 'export':return exportList();
     case 'filter':search='';filter=id;break;
     case 'period':point=-1;chartPeriod=id;break;
     case 'point':point=point===Number(id)?-1:Number(id);break;
     case 'currency':chartCurrency=id;break;
     case 'year':chartYear=Math.min(9999,Math.max(1905,chartYear+(id==='prev'?-1:1)*(chartPeriod==='years'?5:1)));point=-1;break;
     case 'cards':return cardsForm();
     case 'rule':return ruleForm(d);
     case 'deleteRule':if(books.status()!=='cloud'||!navigator.onLine)throw S('Najprv pripoj synchronizáciu.','Nejdřív připoj synchronizaci.');if(confirm(S('Odstrániť pravidlo?','Odstranit pravidlo?'))){await books.remove(d);await books.sync();if(books.status()!=='cloud'||books.pending())throw S('Server odstránenie nepotvrdil. Skontroluj synchronizáciu.','Server odstranění nepotvrdil. Zkontroluj synchronizaci.');cancel()}break;
     case 'signout':checking=false;cancel();return signOutAccount(false);
     case 'mfa':return mfa();
     case 'theme':localStorage.setItem('nacas-style',id);theme(id);break;
     case 'refresh':await books.sync();break;
     case 'local':case 'remote':await books.resolve(id,key==='local');break;
     case 'backup':return backup();
     case 'restore':return restore();
     case 'catalog':leave(false);return renderView('items');
     case 'company':leave(false);return renderView('settings');
     case 'fees':leave(false);return renderView('reports');
     case 'invoice':cancel();return openDialog();
     case 'bill':leave(false);return openInvoiceDetail(id);
     case 'remind':return openInvoiceEmailDialog(state.invoices.find(i=>i.id===id),'reminder');
     case 'duplicate':return duplicateInvoiceV3(id);
     case 'asTemplate':case 'asCredit':{
       const inv=state.activeInvoice;
       const lines=await invoiceLines(inv.id);if(inv!==state.activeInvoice)return;
       const data=fromInvoice(inv,lines);
       closeActionMenus();
       if(key==='asCredit')return docEditor('credit',{...data,type:'credit',number:nextDocNumber('credit'),due:plusDays(today(),14)});
       return docEditor('template',data);
     }
     case 'invoiceFilter':return invoiceFilters();
     default:return;
   }
   draw();if(['period','filter','year','currency'].includes(key))motion($('.nc-graph,.nc-list',root));
 }
 function handle(e){
   const el=e.target.closest('[data-nc]');if(!el||el.disabled||el.dataset.pending)return;
   e.preventDefault();
   el.dataset.pending='1';
   dispatch(el.dataset.nc).catch(failure).finally(()=>delete el.dataset.pending);
 }
 document.addEventListener('click',handle);
 root.addEventListener('input',e=>{if(e.target.matches('.nc-find')){search=e.target.value;updateList()}});
 function invoiceFilters(){
   const current=invoiceScope?.extra||{};
   const form=panel(S('Filter faktúr','Filtr faktur'),pair(field('Od','from',current.from,'','date'),field('Do','to',current.to,'','date'))+
     pair(field(S('Suma od','Částka od'),'min',current.min,'inputmode="decimal"'),field(S('Suma do','Částka do'),'max',current.max,'inputmode="decimal"'))+
     pick(S('Mena dokladu','Měna dokladu'),'currency',[['',S('Všetky','Všechny')],...units],current.currency)+
     pick(S('Klient'),'client',[['',S('Všetci','Všichni')],...state.clients.map(c=>[c.id,c.name])],current.client)+btn('clearFilters',S('Vymazať filter','Zrušit filtr')),async d=>{
       if(d.from&&d.to&&d.from>d.to||d.min&&d.max&&num(d.min)>num(d.max)||[d.min,d.max].some(s=>s&&!F.validLineNumber(s)))throw S('Skontroluj rozsah.','Zkontroluj rozsah.');
       invoiceScope={extra:d};applyInvoiceFilters($('.page',app));filterActive();return true;
     },S('Použiť','Použít'));
   $('[data-nc=clearFilters]',form).onclick=()=>{invoiceScope=null;applyInvoiceFilters($('.page',app));filterActive();cancel()};
 }
 function filterActive(){
   const el=$('[data-nc=invoiceFilter]',app);if(el)el.setAttribute('aria-pressed',String(!!invoiceScope?.extra&&Object.values(invoiceScope.extra).some(Boolean)));
 }
 const priorScope=scopedInvoices;
 scopedInvoices=function(){
   const rows=priorScope(),f=invoiceScope?.extra;
   return f?rows.filter(i=>(!f.from||i.issued_on>=f.from)&&(!f.to||i.issued_on<=f.to)&&(!f.client||String(i.client_id)===f.client)&&(!f.currency||invoiceCurrency(i)===f.currency)&&(!f.min||num(i.amount)>=num(f.min))&&(!f.max||num(i.amount)<=num(f.max))):rows;
 };
 function shortcuts(kind,page){
   if(!page)return;
   if(kind==='invoices'){
     const target=$('#invoiceSearch',page);
     if(target&&!$('[data-nc=invoiceFilter]',page)){
       const holder=target.closest('.table-tools')||target.closest('.panel-head');if(holder)holder.insertAdjacentHTML('beforeend',mini('invoiceFilter','filter',S('Filter faktúr','Filtr faktur')));
       filterActive();
     }
   }
   if(kind==='dashboard'&&!ios&&!$('.nc-shortcuts',page)){
     const intro=$('.page-intro',page);if(intro)intro.insertAdjacentHTML('afterend',
       `<div class="nc-shortcuts nc">${[['home','folder'],['inbox','inbox'],['bank','bank'],['charts','chart']].map(([k,i])=>btn('go:'+k,k==='charts'?S('Štatistiky','Statistiky'):label(k),'',i)).join('')}</div>`);
   }
   if(!ios&&['invoices','reports','settings','items'].includes(kind)){
     const k=({invoices:'home',reports:'charts',settings:'settings',items:'stock'})[kind];
     const intro=$('.page-intro',page);
     if(intro&&!$('.nc-quick',page))intro.insertAdjacentHTML('afterend',`<div class="nc nc-quick">${btn('go:'+k,label(k),'',types()[k][1])}</div>`);
   }
   if(!ios){
     const sheet=$('#mobileNavSheet',app);
     if(sheet&&!$('[data-nc]',sheet)){
       sheet.insertAdjacentHTML('afterbegin','<button type="button" data-nc="go:home">'+icon('folder')+' Doklady</button>');
       $('[data-nc]',sheet).onclick=()=>{sheet.classList.remove('open');sheet.setAttribute('aria-hidden','true');$('.mobile-nav-more',app)?.setAttribute('aria-expanded','false')};
     }
     const bar=$('.sidebar',app);
     if(bar&&!$('.nc-nav',bar)){
       $('.side-nav',bar)?.insertAdjacentHTML('afterend',`<div class="nc nc-nav" role="navigation" aria-label="Doklady">${['home','inbox','bank','stock','charts','settings'].map(k=>btn('go:'+k,label(k),'',types()[k][1])).join('')}</div>`);
     }
   }
 }
 const baseDetail=openInvoiceDetail;
 openInvoiceDetail=async function(id){
   leave(false);const result=await baseDetail.apply(this,arguments);
   const actions=$('.detail-intro .action-menu',app);
   if(actions&&!$('[data-nc=asTemplate]',actions)){
     const content=btn('asTemplate',saveButtons(),'action-item','copy')+btn('asCredit',types().credit[2],'action-item','doc');
     const del=$('[data-delete-detail]',actions);if(del)del.insertAdjacentHTML('beforebegin',content);else actions.insertAdjacentHTML('beforeend',content);
   }
   return result;
 };
 const previousRender=renderView;
 renderView=function(kind){
   leave(false);
   const result=previousRender.apply(this,arguments);shortcuts(kind,$('.page',app));return result;
 };
 const oldLoad=loadData;
 loadData=async function(){
   if(checking||!owner())return;
   if(!await guard())return;
   const data=books.init();
   const out=await oldLoad.apply(this,arguments);
   await data;return out;
 };
 const updateCatalog=setCatalogPrice;
 setCatalogPrice=function(form,line,item){
   const price=priced(inventory().find(it=>(it.catalogId||it.id)===item.id)||{...item,currency:domesticCurrency()},form.elements.currency.value);
   if(price==null)return updateCatalog(form,line,item);
   $('.catalog-quote',line)?.remove();$('[name=unit_price]',line).value=price;
 };
 let lastReceived='';
 window.addEventListener('nacas-books',()=>{
   const el=$('.nc-sync span',root);if(el)el.textContent=syncLabel();
   if(books.status()==='cloud'&&route&&!pop.open&&!root.querySelector('input:focus'))draw();
   if(books.status()!=='cloud'||!owner()||books.get('bankprefs')?.notify===false)return;
   const seen=bankSeen(),unread=records('bank').filter(r=>r.provider&&!seen.has(r.id));
   if(unread.length&&lastReceived!==unread[0].id){lastReceived=unread[0].id;notify(S('Nové bankové pohyby','Nové bankovní pohyby')+' · '+unread.length)}
 });
 window.addEventListener('nacas-session-end',()=>{cancel();leave(false);checking=false;lastReceived='';point=-1;chartCurrency=null;chartYear=Number(today().slice(0,4))});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&route&&!pop.open&&!dialog.classList.contains('open')&&!$('dialog[open],.cmdk:not([hidden])'))back()});
 let swipe;
 root.addEventListener('touchstart',e=>{
   swipe=null;if(e.touches.length!==1||e.target.closest('input,textarea,select,canvas'))return;
   const t=e.touches[0];if(ios&&t.clientX<24)return;
   swipe={x:t.clientX,y:t.clientY};
 },{passive:true});
 root.addEventListener('touchend',e=>{
   if(!swipe||!e.changedTouches.length)return;
   const x=e.changedTouches[0].clientX-swipe.x,y=e.changedTouches[0].clientY-swipe.y,edge=swipe.x<30;swipe=null;
   if(Math.abs(x)<66||Math.abs(x)<1.5*Math.abs(y))return;
   if(x>0&&edge)return back();
   const tabs=$$('.nc-segment:first-child button',root).filter(t=>t.closest('.nc-segment').dataset.segment!=='theme');
   const tab=tabs[tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true')+(x<0?1:-1)];
   if(tab)tab.click();else if(x>0&&!tabs.length)back();
 },{passive:true});
 root.addEventListener('touchcancel',()=>swipe=null,{passive:true});
 const catalog=()=>inventory().map(it=>({...it,id:it.catalogId||it.id}));
 new MutationObserver(()=>{
   const list=$('#itemOptions',dialog);if(!list)return;
   for(const it of catalog())if(![...list.options].some(o=>o.value===it.name)){
     const option=document.createElement('option');option.value=it.name;list.append(option);
   }
 }).observe(dialog,{childList:true});
 return {go,leave,back,theme,guard,catalog,active:()=>!!route,open:()=>pop.open,checking:()=>checking};
