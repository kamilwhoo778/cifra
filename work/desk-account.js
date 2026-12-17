 let checking=false;
 const codeInput=()=>field(S('Šesťmiestny kód','Šestimístný kód'),'code','','inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required');
 const verifyCode=async(factorId,code)=>{
   const {error}=await supabaseClient.auth.mfa.challengeAndVerify({factorId,code});
   if(error)throw S('Neplatný alebo neaktuálny kód. Skús nový.','Neplatný nebo neaktuální kód. Zkus nový.');
 };
 async function guard(){
   const api=supabaseClient?.auth?.mfa,account=owner();
   if(!api)return true;
   const {data,error}=await api.getAuthenticatorAssuranceLevel();
   if(account!==owner())return false;
   if(error)throw error;
   if(data.nextLevel!=='aal2'||data.currentLevel==='aal2')return true;
   if(checking)return false;
   checking=true;show(auth);
   const result=await api.listFactors();
   if(account!==owner())return false;
   const factors=result.data?.totp||[];
   const form=panel(S('Overenie prihlásenia','Ověření přihlášení'),
    (factors.length?pick(S('Overovacia aplikácia','Ověřovací aplikace'),'factor',factors.map(f=>[f.id,f.friendly_name||'Načas']),factors[0].id)+codeInput():S('Overenie nie je dostupné. Skús sa prihlásiť znova.','Ověření není dostupné. Zkus se přihlásit znovu.'))+btn('signout',S('Odhlásiť sa','Odhlásit se')),async d=>{
      if(!d.factor)return false;
      await verifyCode(d.factor,d.code);
      if(owner()!==account)return false;
      checking=false;cancel();show(app);await loadData();return false;
    },S('Overiť','Ověřit'));
   $('[data-nc=cancel]',form).hidden=true;
   return false;
 }
 async function mfa(){
   const api=supabaseClient?.auth?.mfa;
   if(!api||books.status()!=='cloud')return failure(S('Najprv pripoj synchronizáciu a zabezpečenie na serveri.','Nejdřív připoj synchronizaci a zabezpečení na serveru.'));
   const account=owner();
   const {data,error}=await api.listFactors();if(account!==owner())return;
   if(error)throw error;
   const f=data.totp.find(v=>v.status==='verified');
   if(f){
     panel(label('settings'),`<p>${S('Dvojfázové overenie je zapnuté. Na vypnutie zadaj kód z aplikácie.','Dvoufázové ověření je zapnuté. Pro vypnutí zadej kód z aplikace.')}</p>`+codeInput(),async d=>{
       await verifyCode(f.id,d.code);
       const {error}=await api.unenroll({factorId:f.id});if(error)throw error;
       notify(S('Overenie je vypnuté.','Ověření je vypnuté.'));
     },S('Vypnúť','Vypnout'));return;
   }
   for(const old of data.all||[])if(old.status==='unverified'&&old.friendly_name==='Načas')await api.unenroll({factorId:old.id});
   const enrolled=await api.enroll({factorType:'totp',friendlyName:'Načas',issuer:'Načas'});
   if(owner()!==account)return;
   if(enrolled.error)throw enrolled.error;
   const {id,totp}=enrolled.data;
   const model=window.qrcode(0,'M');model.addData(totp.uri);model.make();
   const form=panel(S('Dvojfázové overenie','Dvoufázové ověření'),`<p>${S('Naskenuj kód v overovacej aplikácii a zadaj aktuálny kód.','Naskenuj kód v ověřovací aplikaci a zadej aktuální kód.')}</p><div class="nc-totp">${model.createSvgTag(5,20)}</div><details><summary>${S('Ručné zadanie','Ruční zadání')}</summary><code>${esc(totp.secret)}</code></details>`+codeInput(),async d=>{
     await verifyCode(id,d.code);notify(S('Overenie je zapnuté.','Ověření je zapnuté.'));
   },S('Overiť','Ověřit'));
   form.elements.code.autocapitalize='off';
 }
 const autoRules=()=>records('rule').filter(r=>r.job===route);
 function automations(){
   const remind=route==='reminders',jobs=autoRules();
   const open=remind?pendingInvoices().filter(i=>invoiceStatus(i)==='late'):state.invoices.filter(i=>i.is_recurring);
   const desc=remind?S('Jedna upomienka na neuhradenú faktúru po zvolenom počte dní.','Jedna upomínka na neuhrazenou fakturu po zvoleném počtu dnů.'):S('Vystaviť kópiu faktúry v pravidelnom intervale.','Vystavit kopii faktury v pravidelném intervalu.');
   return `<section class="nc-detail"><p>${desc}</p>${btn('rule',S('Nové pravidlo'),'primary','plus')}</section>`+
    (jobs.length?group(S('Pravidlá','Pravidla'),jobs.map(r=>row('rule:'+r.id,r.name,r.enabled?displayDate(r.next):S('Pozastavené','Pozastaveno'),r.result||'',types()[route][1])).join('')):'')+
    group(remind?'Po splatnosti':S('Označené na opakovanie','Označené k opakování'),open.map(i=>row((remind?'remind:':'duplicate:')+i.id,i.customer,i.number+' · '+displayDate(i.due_on),moneyOf(i),remind?'out':'copy')).join('')||empty(S('Žiadne faktúry','Žádné faktury')));
 }
 async function ruleForm(r={}){
   const job=route,account=owner(),reminder=job==='reminders',ruleId=r.id||uuid();
   if(!r.id){
     let available=false;
     try{const response=await supabaseClient.rpc('nacas_jobs_ready',{p_job:route});available=response.data===true}catch{}
     if(route!==job||account!==owner())return;
     if(!available||books.status()!=='cloud')return failure(S('Automatizácia potrebuje aktívny plánovač na serveri.','Automatizace potřebuje aktivní plánovač na serveru.'));
   }
   const invoices=state.invoices.filter(i=>i.id===r.invoice||i.status!=='draft'&&(!reminder||i.customer_email&&i.status!=='paid')&&!autoRules().some(v=>v.invoice===i.id));
   if(!invoices.length)return failure(S('Chýba vhodná faktúra. Pre upomienku je potrebný aj e-mail.','Chybí vhodná faktura. Pro upomínku je potřeba i e-mail.'));
   const form=panel(label(route),pick(S('Vzorová faktúra','Vzorová faktura'),'invoice',invoices.map(i=>[i.id,i.number+' · '+i.customer+' · '+moneyOf(i)]),r.invoice)+
     (reminder?pick(S('Dni po splatnosti','Dny po splatnosti'),'days',[1,3,7,14,30].map(n=>[n,n]),r.days||7)+'<p class="nc-address"></p>':
       pair(pick(S('Opakovať','Opakovat'),'interval',[[1,S('Mesačne','Měsíčně')],[3,S('Štvrťročne','Čtvrtletně')],[12,S('Ročne','Ročně')]],r.interval||1),field(S('Ďalší doklad','Další doklad'),'next',r.next||F.nextInvoiceDate(today()),'min="'+today()+'" required','date')))+
     check('enabled',reminder?S('Automaticky odoslať e-mail klientovi','Automaticky odeslat e-mail klientovi'):S('Automaticky vystavovať faktúry','Automaticky vystavovat faktury'),r.enabled||false)+
     (r.id?btn('deleteRule:'+r.id,S('Odstrániť pravidlo','Odstranit pravidlo'),'danger'):''),async d=>{
       const inv=invoices.find(i=>i.id===d.invoice);
       if(books.status()!=='cloud'||!navigator.onLine)throw S('Potrebné je pripojenie k serveru.','Je nutné připojení k serveru.');
       if(reminder&&(!inv.due_on||!inv.customer_email||inv.status==='paid')&&d.enabled)throw S('Skontroluj faktúru.','Zkontroluj fakturu.');
       await books.save({id:ruleId,type:'rule',job,invoice:inv.id,name:inv.number+' · '+inv.customer,
         enabled:!!d.enabled,days:Number(d.days||0),interval:Number(d.interval||1),recipient:inv.customer_email||'',
         next:reminder?plusDays(inv.due_on||today(),Number(d.days)):d.next,anchor:Number((d.next||today()).slice(-2))});
       await books.sync();
       if(books.status()!=='cloud'||books.pending())throw S('Server zmenu zatiaľ nepotvrdil. Skontroluj synchronizáciu.','Server změnu zatím nepotvrdil. Zkontroluj synchronizaci.');
     });
   if(reminder){
     const paint=()=>{$('.nc-address',form).textContent=invoices.find(i=>i.id===form.elements.invoice.value)?.customer_email||''};
     form.elements.invoice.onchange=paint;paint();
   }
 }
 function bankSetup(){
   const form=panel(S('Prepojenie s bankou','Propojení s bankou'),`<p>${S('Automatické sťahovanie pohybov z Fio banky potrebuje prepojenie účtu na serveri. Kým nie je zapnuté, použi výpis CSV alebo XLSX.','Automatické načítání pohybů z Fio banky vyžaduje propojení účtu na serveru. Dokud není zapnuté, použij výpis CSV nebo XLSX.')}</p>`+
     check('notify',S('Upozorniť na nové pohyby v aplikácii','Upozornit na nové pohyby v aplikaci'),books.get('bankprefs')?.notify??true),async d=>books.save({id:'bankprefs',type:'preference',notify:!!d.notify}));
   if(books.status()==='cloud'){
     const key=owner();
     Promise.resolve(supabaseClient.rpc('nacas_bank_status')).then(({data})=>{
       if(!data||key!==owner()||!form.isConnected)return;
       const fresh=Date.now()-Date.parse(data.updated_at)<7200000;
       $('.nc-scroll p',form).textContent=data.result==='ok'&&fresh?
         'Fio · '+S('Posledná synchronizácia','Poslední synchronizace')+' '+new Date(data.updated_at).toLocaleString(state.locale==='CZ'?'cs-CZ':'sk-SK'):
         S('Fio · Skontroluj platnosť prístupu a plánovač na serveri.','Fio · Zkontroluj platnost přístupu a plánovač na serveru.');
     }).catch(()=>{});
   }
 }
