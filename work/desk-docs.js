 const paidText=()=>S('Uhradené','Uhrazeno'),pendingText=()=>S('Neuhradené','Neuhrazeno');
 const closedTypes=['sale','cashin','cashout','receipt','tax'];
 const docState=r=>r.type==='offer'?r.accepted?S('Prijatá','Přijatá'):S('Ponuka','Nabídka'):r.type==='template'?label('template'):r.paid?paidText():r.due<today()?'Po splatnosti':pendingText();
 const textSearch=()=>`<input class="nc-find" type="search" value="${esc(search)}" placeholder="${S('Hľadať','Hledat')}" aria-label="${S('Hľadať','Hledat')}">`;
 const searchRow=(text,contents)=>`<div class="nc-result" data-search="${esc(normalizeQuery(text))}">${contents}</div>`;
 function updateList(){
   const list=$$('.nc-result',root);if(!list.length)return;
   for(const node of list)node.hidden=!node.dataset.search.includes(normalizeQuery(search));
   const no=$('.nc-not-found',root);if(no)no.hidden=list.some(el=>!el.hidden);
 }
 const listing=(items,html,query)=>textSearch()+group('',items.map(r=>searchRow(query(r),html(r))).join(''))+'<div class="nc-not-found" hidden>'+S('Bez výsledkov','Žádné výsledky')+'</div>';
 function docList(k){
   const all=records(k),showPaid=['purchase','credit','advance'].includes(k);
   const rows=all.filter(r=>!showPaid||filter==='all'||(filter==='paid'?r.paid:!r.paid));
   const tools=all.length?`<div class="nc-actions">${btn('export',S('Exportovať','Exportovat'),'','download')}${btn('new:'+k,S('Pridať','Přidat'),'primary','plus')}</div>`:'';
   return tools+(showPaid&&all.length?segment('filter',[['all',S('Všetky','Všechny')],['due',pendingText()],['paid',paidText()]],filter):'')+
     (rows.length?listing(rows,r=>row('detail:'+r.id,r.party||r.number,[r.number,displayDate(r.date),docState(r)].join(' · '),moneyOf(r),'',r.paid?'settled':''),r=>[r.number,r.party,r.amount,r.note,r.reference,r.currency,...r.lines.map(l=>l.description)].join(' ')):empty(S('Zatiaľ tu nie sú žiadne doklady.','Zatím tu nejsou žádné doklady.'),btn('new:'+k,types()[k][2],'primary','plus')));
 }
 function lineMarkup(l={}){
   return `<fieldset class="nc-line"><div>${field('Popis','description',l.description,'required maxlength="250" list="ncCatalog"')}${mini('removeLine','cross',S('Odstrániť položku','Odebrat položku'))}</div>
   <div>${field(S('Množstvo','Množství'),'quantity',l.quantity??1,'required inputmode="decimal"')}${field(S('Jednotka'),'unit',l.unit||'ks','required maxlength="12"')}${field(S('Cena bez DPH'),'price',l.unit_price??'','required inputmode="decimal"')}</div></fieldset>`;
 }
 const calc=(form,strict=false)=>{
   const lines=$$('.nc-line',form).map(el=>{
     const v=k=>$('[name='+k+']',el).value.trim();
     const description=v('description'),quantity=v('quantity'),unit_price=v('price'),unit=v('unit');
     if(strict&&(!description||!unit||!F.validLineNumber(quantity,true)||!F.validLineNumber(unit_price)))throw S('Skontroluj položky, množstvo a cenu.','Zkontroluj položky, množství a cenu.');
     return {description,quantity:num(quantity),unit,unit_price:num(unit_price)};
   });
   const result=F.calculateInvoice(lines,form.elements.vat.value);
   if(strict&&(!Number.isSafeInteger(result.totalMinor)||result.totalMinor<0||result.totalMinor>999999999999))throw S('Neplatná suma','Neplatná částka');
   return result;
 };
 const nextDocNumber=k=>{
   const prefix=types()[k][3]+today().slice(0,4);
   const last=Math.max(0,...records(k).map(d=>d.number?.startsWith(prefix)?Number(d.number.slice(prefix.length))||0:0));
   return prefix+String(last+1).padStart(4,'0');
 };
 async function docEditor(k,r={},sourceFile=null){
   const account=owner(),isTemplate=k==='template',due=['offer','advance','purchase','credit'].includes(k);
   const ref=['tax','credit'].includes(k),type=types()[k],docId=r.id||uuid();
   const form=panel(type[2],`<div class="nc-block">${field(isTemplate?S('Názov šablóny','Název šablony'):['purchase','receipt'].includes(k)?S('Dodávateľ','Dodavatel'):S('Odberateľ alebo partner','Odběratel nebo partner'), 'party',r.party,'required maxlength="140" list="ncClients"')}
    <datalist id="ncClients">${state.clients.map(c=>`<option value="${esc(c.name)}"></option>`).join('')}</datalist>
    ${pair(field(S('Číslo dokladu'),'number',r.number||nextDocNumber(k),'required maxlength="45"'),field(S('Dátum','Datum'),'date',r.date||today(),'required','date'))}
    ${due?field(k==='offer'?S('Platnosť do','Platnost do'):S('Splatnosť','Splatnost'),'due',r.due||plusDays(today(),14),'required','date'):''}
    ${ref?field(S('Číslo pôvodného dokladu','Číslo původního dokladu'),'reference',r.reference,'required maxlength="60"'):''}
    ${pair(pick(S('Mena','Měna'),'currency',units,r.currency||domesticCurrency()),pick('DPH','vat',[0,5,12,19,21,23].map(n=>[n,n+' %']),r.vat??0))}
    ${['advance','purchase'].includes(k)?field(S('Variabilný symbol','Variabilní symbol'),'vs',r.vs||String(r.number||nextDocNumber(k)).replace(/\D/g,'').slice(-10),'pattern="[0-9]{0,10}" inputmode="numeric"'):''}
    ${['advance','purchase','credit'].includes(k)?check('paid',paidText(),r.paid):''}
    </div><datalist id="ncCatalog">${inventory().map(d=>`<option value="${esc(d.name)}"></option>`).join('')}</datalist>
    <div class="nc-lines">${(r.lines||[{}]).map(lineMarkup).join('')}</div>
    <div class="nc-between">${btn('line',S('Položka'),'','plus')}<strong data-total></strong></div>
    <label class="nc-field">${S('Poznámka')}<textarea name="note" rows="2" maxlength="1600">${esc(r.note)}</textarea></label>
    ${fileFields()}${k==='advance'?check('qr',S('Pridať QR kód','Přidat QR kód'),r.qr??Boolean(profileData().iban)):''}${signatureFields()}`,async data=>{
      const c=calc(form,true),number=data.number.trim(),party=data.party.trim();
      if(!party||!number||!data.date||closedTypes.includes(k)&&data.date>today()||data.due&&data.due<data.date||ref&&!data.reference.trim())throw S('Skontroluj názov, číslo a dátumy.','Zkontroluj název, číslo a data.');
      if(records(k).some(d=>d.id!==docId&&d.number===number&&(!['purchase','receipt'].includes(k)||d.party===party)))throw S('Číslo dokladu už existuje.','Číslo dokladu již existuje.');
      const paid=closedTypes.includes(k)||!!data.paid;
      if(paid&&data.date>today())throw S('Dátum platby nesmie byť v budúcnosti.','Datum platby nesmí být v budoucnosti.');
      const doc={...r,id:docId,type:k,number,date:data.date,due:data.due||data.date,reference:data.reference?.trim()||'',party,vs:data.vs||'',qr:!!data.qr,iban:k==='advance'?r.iban||profileData().iban||'':'',
        currency:data.currency,vat:Number(data.vat),amount:c.total,subtotal:c.subtotal,vatAmount:c.vat,lines:c.lines,paid,paidOn:paid?(closedTypes.includes(k)?data.date:r.paidOn||today()):'',note:data.note.trim(),file:form.documentFile||null,signature:form.signature?.()||null};
      if(doc.qr){const meta=paymentMeta({...doc,variable_symbol:doc.vs});if(!meta.ok)throw qrIssueText(meta.code)}
      const changes=[doc];
      if(sourceFile)changes.push({...sourceFile,removed:true});
      await books.write(changes,account);
      if(!form.isConnected)return false;
      cancel();go(k,doc.id,!!r.id);return false;
   });
   wireFile(form,r.file||sourceFile?.file);wireSign(form,r.signature);
   const total=()=>{$('[data-total]',form).textContent=money(calc(form).total,form.elements.currency.value)};
   form.addEventListener('input',total);
   form.addEventListener('change',e=>{
     if(e.target.name==='currency'){
       for(const el of $$('.nc-line',form)){
         const item=inventory().find(x=>x.name===$('[name=description]',el).value);
         if(item)$('[name=price]',el).value=priced(item,form.elements.currency.value)??'';
       }
     }
     if(e.target.name==='description'){
       const it=inventory().find(x=>x.name===e.target.value);
       if(it){const line=e.target.closest('fieldset');$('[name=unit]',line).value=it.unit;
         $('[name=price]',line).value=priced(it,form.elements.currency.value)??''}
     }total();
   });
   form.addEventListener('click',e=>{
     const a=e.target.closest('[data-nc]')?.dataset.nc;
     if(a==='line'){$('.nc-lines',form).insertAdjacentHTML('beforeend',lineMarkup());$('.nc-line:last-child input',form).focus()}
     else if(a==='removeLine'&&$$('.nc-line',form).length>1)e.target.closest('.nc-line').remove();
     else return;
     form.dataset.changed='1';total();
   });total();
 }
 function docDetail(r){
   if(r.type==='inbox')return inboxDetail(r);
   if(r.type==='stock')return stockDetail(r);
   if(r.type==='bank')return bankDetail(r);
   const k=r.type;
   const facts=`<div class="nc-detail"><span>${esc(types()[k][2])} · ${displayDate(r.date)}</span><h2>${esc(r.party)}</h2>
      <strong>${esc(moneyOf(r))}</strong><p>${esc(docState(r))}${r.due!==r.date?' · '+displayDate(r.due):''}</p></div>`;
   return facts+`<div class="nc-actions">${['template','offer','advance'].includes(k)?btn('convert',r.invoiceId?S('Otvoriť faktúru','Otevřít fakturu'):S('Vystaviť faktúru','Vystavit fakturu'),'primary','doc'):''}
   ${k==='offer'?btn('accept',r.accepted?S('Zrušiť prijatie','Zrušit přijetí'):S('Prijať ponuku','Přijmout nabídku')):''}
   ${!r.invoiceId&&['purchase','advance','credit'].includes(k)?btn('settle',r.paid?S('Zrušiť úhradu','Zrušit úhradu'):S('Zapísať úhradu','Zapsat úhradu'),'','check'):''}
   ${k==='advance'&&r.paid?btn('taxdoc',S('Daňový doklad')):''}${btn('pdf','PDF','','download')}${btn('copy',S('Duplikovať','Duplikovat'),'','copy')}</div>`+
   group('Položky',r.lines.map(l=>`<div class="nc-line-info"><span>${esc(l.description)}<small>${esc(l.quantity)} ${esc(l.unit)} × ${money(l.unit_price,r.currency)}</small></span><b>${money(l.total,r.currency)}</b></div>`).join('')+`<div class="nc-line-info"><span>DPH ${esc(r.vat)} %</span><b>${money(r.vatAmount,r.currency)}</b></div>`)+
   (r.reference?`<p>${esc(r.reference)}</p>`:'')+(r.note?`<p class="nc-note">${esc(r.note)}</p>`:'')+filePreview(r.file)+(r.signature?`<img class="nc-signature" alt="Podpis" src="${esc(r.signature)}">`:'')+(r.invoiceId?'':removeButton());
 }
 function fromInvoice(inv,lines){
   return {type:'template',party:inv.customer,number:nextDocNumber('template'),date:today(),due:today(),currency:invoiceCurrency(inv),vat:inv.vat_rate||0,amount:inv.amount,subtotal:inv.subtotal??inv.amount,vatAmount:inv.vat_amount||0,lines,note:inv.note,reference:inv.number};
 }
 async function convertDoc(r){
   if(r.invoiceId&&state.invoices.some(i=>i.id===r.invoiceId))return openInvoiceDetail(r.invoiceId);
   if(r.type==='advance'&&r.invoiceId&&!state.invoices.some(i=>i.id===r.invoiceId))return failure(S('Prepojenú faktúru sa nepodarilo nájsť.','Propojenou fakturu se nepodařilo najít.'));
   const p=profileData();
   if(!invoiceLogoUI.profileReady())return failure(S('Najprv doplň údaje firmy v nastaveniach.','Nejdřív doplň údaje firmy v nastavení.'));
   if(readPreference(localKey('invoice-draft'))&&!confirm(S('Otvoriť nový doklad?','Otevřít nový doklad?')))return;
   const num=nextNumber(),client=state.clients.find(c=>c.name===r.party);
   const data={customer:r.type==='template'&&!client?'':r.party,customer_email:client?.email||'',client_id:client?.id,vat_rate:r.vat,currency:r.currency,
    issued_on:today(),delivered_on:today(),due_on:plusDays(today(),14),number:num,variable_symbol:num,note:r.note||'',iban:p.iban||'',status:'waiting',qr_enabled:!!p.iban&&paymentMeta({amount:r.amount,iban:p.iban,currency:r.currency}).ok};
   if(r.type==='advance'&&r.paid){
     data.note=[data.note,S('Uhradená záloha','Uhrazená záloha')+' '+r.number+' · '+moneyOf(r)].filter(Boolean).join('\n');
     data.qr_enabled=false;
   }
   dialog.innerHTML=invoiceFormMarkup(data,r.lines);
   const form=$('#invoiceForm',dialog);form.dataset.copy='true';
   if(r.type==='advance'&&r.paid)form.dataset.prepaid=r.id;
   presentDialog();bindInvoiceForm(form);localizeDom();
 }
 async function pdfDoc(r){
   const cz=r.currency==='CZK',k=r.type;
   const inv={...r,customer:r.party,issued_on:r.date,delivered_on:r.date,due_on:r.due,
     variable_symbol:r.vs||'',vat_rate:r.vat,vat_amount:r.vatAmount,qr_enabled:k==='advance'&&r.qr&&!r.paid,
     status:r.paid?'paid':'waiting',note:[r.reference?S('Pôvodný doklad','Původní doklad')+' '+r.reference:'',r.note].filter(Boolean).join('\n')};
   const title=types()[k][2];
   await downloadInvoicePdf(inv,true,null,{items:r.lines,title,credit:k==='credit',incoming:['purchase','receipt'].includes(k),
     summary:k==='offer'||k==='template'?S('Celkom','Celkem'):k==='credit'?S('Dobropis'):null,
     valid:k==='offer',payment:k==='advance',stamp:r.signature,language:cz});
 }
 function removeButton(){return `<div class="nc-actions">${btn('remove',S('Odstrániť','Odstranit'),'danger')}</div>`}
 const fileFields=()=>`<label class="nc-field">${S('Príloha','Příloha')}<input type="file" name="attachment" accept="image/png,image/jpeg,image/webp,image/heic,application/pdf"></label><div class="nc-file"></div>`;
 function filePreview(file){
   if(!file?.data)return '';
   return (file.data.startsWith('data:image/')?`<img class="nc-photo" alt="" src="${esc(file.data)}">`:'')+btn('file',file.name,'','download');
 }
 function dataBlob(file){
   const [meta,data]=file.data.split(',');
   return new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:meta.slice(5).split(';')[0]});
 }
 function wireFile(form,initial){
   const area=$('.nc-file',form),input=form.elements.attachment;
   let sourceImage,rotation=0;
   function show(file){
     form.documentFile=file;
     area.innerHTML=file?(file.data.startsWith('data:image/')?`<img class="nc-photo" src="${esc(file.data)}" alt=""><div class="nc-actions">${btn('rotate',S('Otočiť','Otočit'))}${btn('crop',S('Orezať okraje','Oříznout okraje'))}</div>`:`<p>${esc(file.name)}</p>`)+btn('clearFile',S('Odobrať prílohu','Odebrat přílohu'),'danger'):'';
   }
   async function process(crop=false){
     const img=new Image();img.src=sourceImage;await img.decode();
     const scale=Math.min(1,1800/Math.max(img.width,img.height)),cut=crop?.05:0;
     const w=Math.round(img.width*scale*(1-2*cut)),h=Math.round(img.height*scale*(1-2*cut)),c=document.createElement('canvas');
     c.width=rotation%2?h:w;c.height=rotation%2?w:h;
     const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.translate(c.width/2,c.height/2);g.rotate(rotation*Math.PI/2);
     g.drawImage(img,img.width*cut,img.height*cut,img.width*(1-2*cut),img.height*(1-2*cut),-w/2,-h/2,w,h);
     const data=c.toDataURL('image/jpeg',.84);
     if(data.length>3600000||data.length<30)throw Error();
     show({name:'doklad.jpg',data});sourceImage=data;rotation=0;
   }
   show(initial);sourceImage=initial?.data;
   input.onchange=async()=>{
     const file=input.files[0];if(!file)return;
     const submit=$('[type=submit]',form);submit.disabled=true;
     try{
       if(file.size>15000000)throw Error();
       if(file.type==='application/pdf'&&file.size<=2500000){
         const data=await readFile(file);if(!data.startsWith('data:application/pdf;base64,JVBER'))throw Error();
         show({name:safeName(file.name),data});
       }else if(/^image\/(png|jpe?g|webp|heic|heif)$/.test(file.type)){sourceImage=await readFile(file);await process()}
       else throw Error();
       $('[role=alert]',form).textContent='';
     }catch{failure(S('Vyber čitateľnú fotku do 15 MB alebo PDF do 2,5 MB.','Vyber čitelnou fotku do 15 MB nebo PDF do 2,5 MB.'))}
     finally{submit.disabled=false;input.value=''}
   };
   area.onclick=async e=>{
     const a=e.target.closest('button')?.dataset.nc;
     if(!a)return;form.dataset.changed='1';
     if(a==='clearFile'){show(null);return}
     if(a==='rotate')rotation++;
     try{await process(a==='crop')}catch{failure(S('Obrázok sa nepodarilo upraviť.','Obrázek se nepodařilo upravit.'))}
   };
 }
 const signatureFields=()=>`<details class="nc-sign"><summary>${S('Podpis na doklade','Podpis na dokladu')}</summary><canvas width="840" height="280"></canvas>${btn('clearSign',S('Vymazať podpis','Smazat podpis'))}</details>`;
 function wireSign(form,existing){
   const c=$('.nc-sign canvas',form),g=c.getContext('2d');let active=false,drawn=false;
   if(existing){$('.nc-sign',form).open=true;const img=new Image();img.onload=()=>{if(existing&&!drawn)g.drawImage(img,0,0,c.width,c.height)};img.src=existing}
   const xy=e=>{const b=c.getBoundingClientRect();return [(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]};
   c.onpointerdown=e=>{active=true;c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...xy(e))};
   c.onpointermove=e=>{if(!active)return;form.dataset.changed='1';drawn=true;g.strokeStyle='#132954';g.lineWidth=4;g.lineCap='round';g.lineTo(...xy(e));g.stroke()};
   c.onpointerup=c.onpointercancel=()=>{active=false};
   $('[data-nc=clearSign]',form).onclick=()=>{drawn=false;existing=null;g.clearRect(0,0,c.width,c.height)};
   form.signature=()=>drawn?c.toDataURL('image/png'):existing;
 }
 function inboxList(){
   const list=records('inbox');
   return `<div class="nc-actions">${btn('new:inbox',S('Pridať prílohu','Přidat přílohu'),'primary','plus')}</div>`+(list.length?listing(list,r=>row('detail:'+r.id,r.name,displayDate(r.date),'','inbox'),r=>r.name):empty(S('Sem si odlož fotky účteniek a prijaté PDF na spracovanie.','Sem si ulož fotky účtenek a přijaté PDF ke zpracování.')));
 }
 function inboxDetail(r){
   return filePreview(r.file)+`<div class="nc-actions">${btn('process:purchase',types().purchase[2],'primary')}${btn('process:receipt',types().receipt[2])}</div>`+(r.invoiceId?'':removeButton());
 }
 function inboxForm(r={}){
   const form=panel(label('inbox'),field(S('Názov','Název'),'title',r.name,'maxlength="140"')+fileFields(),async d=>{
     if(!form.documentFile)throw S('Vyber prílohu.','Vyber přílohu.');
     await books.save({id:r.id||uuid(),type:'inbox',name:d.title.trim()||form.documentFile.name,date:r.date||today(),file:form.documentFile});
     if(!r.id){cancel();go('inbox','',route==='inbox');return false}
   });
   wireFile(form,r.file);
 }
