 const amountField=(v='')=>field(S('Suma','Částka'),'amount',v,'required inputmode="decimal"');
 const cleanVs=s=>String(s||'').trim().replace(/^0+(?=\d)/,'');
 const paymentMatch=(r,inv)=>r.amount>0&&r.currency===invoiceCurrency(inv)&&F.toMinor(r.amount)===F.toMinor(inv.amount)&&
    cleanVs(r.vs)&&cleanVs(r.vs)===cleanVs(invoicePaymentSymbol(inv));
 function candidates(r){
   if(r.link)return [];
   return pendingInvoices().filter(inv=>paymentMatch(r,inv)&&!records('bank').some(b=>b.link===inv.id));
 }
 const invoicesPaid=()=>paidInvoices().map(i=>({date:paymentDay(i),amount:Number(i.amount),currency:invoiceCurrency(i),name:i.customer,number:i.number,action:'bill:'+i.id}));
 function payments(){
   const list=invoicesPaid();
   for(const r of books.all()){
     const incoming=['cashin','sale','advance'].includes(r.type);
     if(r.type==='advance'&&r.invoiceId&&state.invoices.some(i=>i.id===r.invoiceId))continue;
     if(!r.paid||!incoming&&!['receipt','cashout','purchase','credit'].includes(r.type))continue;
     list.push({date:r.paidOn||r.date,amount:(incoming?1:-1)*Number(r.amount),currency:r.currency,name:r.party,number:r.number,action:'open:'+r.id});
   }
   for(const c of state.contributions)list.push({date:c.paid_on,amount:-Number(c.amount),currency:contributionCurrency(c),name:S('Odvody'),number:displayDate(c.paid_on),action:'fees'});
   return list.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 }
 function paymentList(){
   const rows=payments().filter(r=>filter==='all'||(filter==='in'?r.amount>=0:r.amount<0));
   return segment('filter',[['all',S('Všetky','Všechny')],['in',S('Príjmy','Příjmy')],['out',S('Výdavky','Výdaje')]],filter)+
     `<div class="nc-between"><strong>${esc(moneySum(rows))}</strong>${btn('export','CSV','','download')}</div>`+
     (rows.length?listing(rows,r=>row(r.action,r.name,r.number+' · '+displayDate(r.date),moneyOf(r),'',r.amount<0?'negative':'settled'),r=>[r.name,r.number,r.amount,r.date].join(' ')):empty(S('Žiadne úhrady','Žádné úhrady')));
 }
 function bankForm(r={}){
   panel(S('Bankový pohyb','Bankovní pohyb'),field(S('Protistrana'),'party',r.party,'required maxlength="160"')+
     pick(S('Smer','Směr'),'sign',[[1,S('Príjem','Příjem')],[-1,S('Výdavok','Výdaj')]],r.amount<0?-1:1)+
     pair(amountField(r.amount?Math.abs(r.amount):''),pick(S('Mena','Měna'),'currency',units,r.currency||domesticCurrency()))+
     pair(field(S('Dátum','Datum'),'date',r.date||today(),'required max="'+today()+'"','date'),field(S('Variabilný symbol','Variabilní symbol'),'vs',r.vs,'maxlength="10" inputmode="numeric" pattern="[0-9]{0,10}"')),async d=>{
       if(!F.validLineNumber(d.amount)||!num(d.amount)||!d.party.trim())throw S('Skontroluj sumu a protistranu.','Zkontroluj částku a protistranu.');
       await books.save({...r,id:r.id||uuid(),type:'bank',date:d.date,party:d.party.trim(),amount:num(d.amount)*Number(d.sign),currency:d.currency,vs:d.vs});
     });
 }
 const bankSeen=()=>new Set(JSON.parse(readPreference(localKey('bank-seen'))||'[]'));
 function markRead(){
   const ids=records('bank').map(r=>r.id);
   try{localStorage.setItem(localKey('bank-seen'),JSON.stringify(ids))}catch{}
 }
 function bankList(){
   const list=records('bank').filter(r=>filter==='all'||(filter==='linked'?r.link:!r.link));
   const hint=records('bank').filter(r=>candidates(r).length===1).length;
   return `<div class="nc-actions">${btn('import','CSV / XLSX','','inbox')}${btn('bankSetup',S('Prepojenie','Propojení'),'','bank')}${btn('export','CSV','','download')}</div>`+
    segment('filter',[['all',S('Všetky','Všechny')],['waiting',S('Bez väzby','Bez vazby')],['linked',S('Spárované')]],filter)+
    (hint?`<p>${S('Na potvrdenie','K potvrzení')} · ${hint}</p>`:'')+
    (list.length?listing(list,r=>row('detail:'+r.id,r.party,displayDate(r.date)+' · '+(r.link?S('Spárované'):candidates(r).length===1?S('Zhoda','Shoda'):r.vs?'VS '+r.vs:'—'),moneyOf(r),'',r.amount>0?'settled':'negative'),r=>[r.party,r.vs,r.date,r.amount].join(' ')):empty(S('Pridaj pohyb alebo načítaj výpis z banky.','Přidej pohyb nebo načti výpis z banky.'),btn('new:bank',S('Pridať pohyb','Přidat pohyb'),'primary','plus')));
 }
 function bankDetail(r){
   const inv=state.invoices.find(i=>i.id===r.link)||getDoc(r.link),list=candidates(r);
   const options=pendingInvoices().filter(i=>Number(r.amount)>0&&F.toMinor(i.amount)===F.toMinor(r.amount)&&invoiceCurrency(i)===r.currency&&!records('bank').some(m=>m.link===i.id));
   return `<div class="nc-detail"><span>${displayDate(r.date)} · VS ${esc(r.vs||'—')}</span><h2>${esc(r.party)}</h2><strong>${esc(moneyOf(r))}</strong></div>`+
     (r.link?group(S('Spárované'),(inv?row((inv.type==='purchase'?'open:':'bill:')+r.link,inv.number,inv.customer,moneyOf(inv)):'')+btn('unlink',S('Zrušiť párovanie','Zrušit párování'))):
      (list.length?group(S('Zhoda sumy, meny a VS','Shoda částky, měny a VS'),list.map(i=>row('match:'+i.id,i.customer,i.number,moneyOf(i),'check')).join('')):'')+
      group(S('Ručné párovanie','Ruční párování'),options.filter(i=>!list.includes(i)).map(i=>row('match:'+i.id,i.customer,i.number,moneyOf(i))).join('')||
      (r.amount<0?records('purchase').filter(i=>!i.paid&&F.toMinor(i.amount)===-F.toMinor(r.amount)&&i.currency===r.currency).map(i=>row('payPurchase:'+i.id,i.party,i.number,moneyOf(i))).join(''):'')||empty(S('Bez ďalšej zhody','Bez další shody')))+(r.provider?'':removeButton()));
 }
 async function matchBank(r,id,purchase=false){
   const inv=purchase?getDoc(id):state.invoices.find(i=>i.id===id);
   if(!inv||r.link||inv.paid||inv.status==='paid'||F.toMinor(inv.amount)!==F.toMinor(purchase?-r.amount:r.amount)||inv.currency!==r.currency||r.date>today()||records('bank').some(b=>b.link===id))return;
   if(!confirm(S('Spárovať a označiť ako uhradené?','Spárovat a označit jako uhrazené?')+'\n'+inv.number+' · '+moneyOf(r)+' · '+displayDate(r.date)))return;
   const key=owner();
   if(!purchase&&!await updateInvoiceStatus(id,'paid',true,r.date))return;
   const rows=[{...r,link:id}];if(purchase)rows.push({...inv,paid:true,paidOn:r.date});
   await books.write(rows,key);draw();
 }
 async function digest(text){
   const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
   return [...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('');
 }
 const normKey=v=>normalizeQuery(v).replace(/[^a-z0-9]/g,'');
 function importBank(){
   const key=owner();
   let batch=[];
   const form=panel(S('Výpis z banky'),`<p>${S('Povinné stĺpce sú dátum, suma a mena. Pre párovanie pridaj variabilný symbol. Výdavky zapíš so znamienkom mínus.','Povinné sloupce jsou datum, částka a měna. Pro párování přidej variabilní symbol. Výdaje zapiš se znaménkem mínus.')}</p>
   <input type="file" accept=".csv,.xlsx" required name="statement">${btn('sample',S('Stiahnuť vzor CSV','Stáhnout vzor CSV'))}<div class="nc-import"></div>`,async()=>{
     if(!batch.length)return false;
     await books.write(batch,key);
   },S('Importovať','Importovat'));
   const ok=$('[type=submit]',form);ok.disabled=true;
   form.elements.statement.onchange=async e=>{
     batch=[];ok.disabled=true;const el=$('.nc-import',form);el.textContent='…';
     try{
       const f=e.target.files[0];if(!f||f.size>3000000)throw Error();
       await window.nacasLoadXlsx();
       const csv=/\.csv$/i.test(f.name);
       const b=XLSX.read(csv?await f.text():await f.arrayBuffer(),{type:csv?'string':'array',raw:true,cellDates:true,cellFormula:false,sheetRows:2002});
       const rows=XLSX.utils.sheet_to_json(b.Sheets[b.SheetNames[0]],{header:1,blankrows:false,raw:true});
       if(rows.length>2001)throw Error();
       const keys=rows.shift().map(normKey);
       const seen=new Set(records('bank').map(r=>r.id));let skipped=0,invalid=0;
       for(const cells of rows){
         const cell=(...names)=>cells[keys.findIndex(k=>names.includes(k))]??'';
         const raw=cell('datum','date','datumzauctovani','datumzauctovania','datumplatby');
         const dt=raw instanceof Date?dateInput(raw):String(raw).trim();
         const parts=dt.match(/^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d{4})$/);
         const date=parts?[parts[3],parts[2].padStart(2,'0'),parts[1].padStart(2,'0')].join('-'):dt;
         const currency=String(cell('mena','currency','ccy')).trim().toUpperCase();
         const vs=String(cell('variabilnysymbol','variabilnisymbol','vs','variablecode')).trim();
         const value=String(cell('castka','suma','objem','amount')).replace(/[\s+]/g,'').replace(',','.');
         const party=String(cell('protistrana','nazov','nazev','nazevprotiuctu','nazovprotiuctu','name','popis','partner')||S('Bankový pohyb','Bankovní pohyb')).slice(0,160);
         if(!/^\d{4}-\d\d-\d\d$/.test(date)||dateInput(new Date(date+'T12:00:00'))!==date||date>today()||!['EUR','CZK'].includes(currency)||!/^[-]?\d{1,10}(\.\d{1,2})?$/.test(value)||!Number(value)||!/^\d{0,10}$/.test(vs)){invalid++;continue}
         const amount=Number(value);
         const id='bank-'+await digest(String(cell('id','idpohybu','idtransakcie','idtransakce'))||JSON.stringify([date,amount,currency,party,vs]));
         if(seen.has(id)){skipped++;continue}
         seen.add(id);batch.push({id,type:'bank',date,amount,party,currency,vs});
       }
       el.innerHTML=`<p>${S('Nové')} · ${batch.length} &nbsp; ${S('Duplicitné','Duplicitní')} · ${skipped} &nbsp; ${S('Neplatné')} · ${invalid}</p>`+batch.slice(0,10).map(r=>`<div class="nc-line-info"><span>${esc(r.party)}<small>${displayDate(r.date)}</small></span><b>${moneyOf(r)}</b></div>`).join('');
       ok.disabled=!batch.length;
     }catch{el.textContent=S('Skontroluj formát výpisu. Limit je 2 000 pohybov a 3 MB.','Zkontroluj formát výpisu. Limit je 2 000 pohybů a 3 MB.')}
   };
 }
 const csvFile=(rows,name)=>{
   const str=rows.map(row=>row.map(v=>{
     let s=String(v??'');if(typeof v==='string'&&/^[\s]*[=@+\-]/.test(s))s="'"+s;
     return '"'+s.replaceAll('"','""')+'"';
   }).join(';')).join('\r\n');
   return send(new Blob(['\ufeff'+str],{type:'text/csv;charset=utf-8'}),name+'.csv');
 };
 function exportList(){
   const list=route==='payments'?payments():records(route);
   const allowed=list.filter(r=>filter==='all'||(route==='bank'?(filter==='linked'?r.link:!r.link):route==='payments'?(filter==='in'?r.amount>=0:r.amount<0):filter==='paid'?r.paid:!r.paid)).filter(r=>!search||normalizeQuery([r.name,r.party,r.number,r.vs,r.amount,r.date,r.note,r.reference,r.currency,...(r.lines||[]).map(l=>l.description)].join(' ')).includes(normalizeQuery(search)));
   return csvFile([['ID','Doklad','Partner','Datum','VS','Suma','Mena','DPH','Poznámka'],...allowed.map(r=>[r.id,r.number,r.party||r.name,r.date,r.vs,r.amount,r.currency,r.vatAmount,r.note])],'nacas-'+route);
 }
 function inventory(){
   const rows=records('stock');
   for(const i of state.items)if(!rows.some(r=>r.catalogId===i.id)){
     rows.push({id:'item-'+i.id,catalogId:i.id,type:'stock',name:i.name,unit:i.unit,currency:domesticCurrency(),price:i.price,start:0,min:0});
   }
   return rows;
 }
 function priced(it,code){return it.currency===code?it.price:it.foreign??null}
 function movements(it){
   return [...records('movement').filter(m=>m.item===it.id),...books.all().filter(d=>['sale','purchase','credit'].includes(d.type)).flatMap(d=>
     d.lines.filter(l=>normKey(l.description)===normKey(it.name)&&l.unit===it.unit).map(l=>({date:d.date,qty:num(l.quantity)*(d.type==='sale'?-1:1),note:d.number,doc:d.id})))].sort((a,b)=>b.date.localeCompare(a.date));
 }
 const quantity=it=>Math.round((num(it.start)+movements(it).reduce((a,r)=>a+Number(r.qty),0))*1000)/1000;
 function stockList(){
   const entries=inventory();
   return `<div class="nc-actions">${btn('catalog',S('Položky faktúr','Položky faktur'),'','doc')}${btn('new:stock',S('Nová karta'),'primary','plus')}</div>`+
    (entries.length?listing(entries,r=>row('stock:'+r.id,r.name,money(r.price,r.currency)+(r.sku?' · '+r.sku:''),quantity(r)+' '+r.unit,'box',quantity(r)<=r.min?'negative':''),r=>r.name+' '+r.sku):empty(S('Pridaj produkt a počiatočný stav skladu.','Přidej produkt a počáteční stav skladu.')));
 }
 function stockForm(r={}){
   const id=r.id||uuid();
   panel(label('stock'),field(S('Názov položky','Název položky'),'name',r.name,'required maxlength="110" '+(r.catalogId||r.id&&movements(r).length?'readonly':''))+
     pair(field('Kód SKU','sku',r.sku,'maxlength="40"'),field('Jednotka','unit',r.unit||'ks','required maxlength="10" '+(r.id&&movements(r).length?'readonly':'')))+
     pair(field('Cena EUR','eur',r.id?priced(r,'EUR')??'':'','inputmode="decimal"'),field('Cena CZK','czk',r.id?priced(r,'CZK')??'':'','inputmode="decimal"'))+
     pair(field(S('Počiatočný stav','Počáteční stav'),'start',r.start??0,'required inputmode="decimal"'),field('Minimum','min',r.min||0,'required inputmode="decimal"')),
     async d=>{
       const name=d.name.trim();
       if(!name||!d.unit.trim()||inventory().some(it=>it.id!==id&&normKey(it.name)===normKey(name)))throw S('Použi jedinečný názov.','Použij jedinečný název.');
       if(!(d.eur||d.czk)||[d.eur,d.czk].some(n=>n&&!F.validLineNumber(n))||![d.start,d.min].every(n=>/^\d{1,9}([,.]\d{1,3})?$/.test(n)))throw S('Skontroluj cenu a množstvo.','Zkontroluj cenu a množství.');
       await books.save({...r,id,type:'stock',name,sku:d.sku,unit:d.unit.trim(),currency:d.eur?'EUR':'CZK',price:num(d.eur||d.czk),foreign:d.eur&&d.czk?num(d.czk):null,min:num(d.min),start:num(d.start)});
       cancel();go('stock',id,!!focusId);return false;
     });
 }
 function stockDetail(r){
   const logs=movements(r);
   return `<div class="nc-detail"><h2>${esc(r.name)}</h2><strong>${quantity(r)} ${esc(r.unit)}</strong><p>${esc(units.map(([u])=>priced(r,u)!=null?money(priced(r,u),u):'').filter(Boolean).join(' · '))}</p></div>
     <div class="nc-actions">${btn('movement:in',S('Príjem','Příjem'),'primary','in')}${btn('movement:out',S('Výdaj'),'','out')}</div>`+
     group(S('Pohyby na sklade','Pohyby na skladě'),logs.map(m=>row(m.doc?'open:'+m.doc:'move:'+m.id,m.note||displayDate(m.date),displayDate(m.date),m.qty+' '+r.unit)).join('')||empty(S('Zatiaľ bez pohybov','Zatím bez pohybů')))+(!logs.length&&!r.catalogId?removeButton():'');
 }
 function movement(r,incoming,m={}){
   panel(incoming?S('Príjem na sklad','Příjem na sklad'):S('Výdaj zo skladu','Výdej ze skladu'),field(S('Množstvo','Množství'),'qty',Math.abs(m.qty)||'','required inputmode="decimal"')+
   field(S('Dátum','Datum'),'date',m.date||today(),'required','date')+field('Poznámka','note',m.note,'maxlength="140"'),async d=>{
     if(!F.validLineNumber(d.qty,true))throw S('Neplatné množstvo','Neplatné množství');
     await books.save({id:m.id||uuid(),type:'movement',item:r.id,date:d.date,qty:num(d.qty)*(incoming?1:-1),note:d.note.trim()});
   });
 }
