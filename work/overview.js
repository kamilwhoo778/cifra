/* Ručné dátumy aj na mobilnej číselnej klávesnici. */
function parseContributionDate(value, limit) {
  const text = value.replace(/\s+/g,"");
  const parts = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/) || text.match(/^(\d{2})(\d{2})(\d{4})$/);
  const iso = parts ? [parts[3],parts[2].padStart(2,"0"),parts[1].padStart(2,"0")].join("-") : text;
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(iso) || iso > limit) return "";
  const d = new Date(iso+"T12:00:00Z");
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0,10) === iso ? iso : "";
}
function contributionShortcut(key, now) {
  const [year,month,day] = now.split("-").map(Number);
  if (key === "previous") {
    const last = new Date(year,month-1,0,12);
    last.setDate(Math.min(day,last.getDate()));
    return dateInput(last);
  }
  return dateInput(new Date(year,month-1,day-(key==="yesterday"?1:0),12));
}
function bindContributionDate(form) {
  const {manual_date:input, paid_on:calendar} = form.elements;
  const error=$("#dateError",form);
  function clear(){
    input.removeAttribute("aria-invalid");
    error.textContent="";
  }
  function show(iso) {
    calendar.value=iso;
    input.value=iso.split("-").reverse().join(".");
    clear();
  }
  show(calendar.value);
  calendar.onchange=()=>show(calendar.value);
  input.onfocus=()=>input.select();
  input.oninput=()=>{
    clear();
    const parsed=parseContributionDate(input.value,today());
    if(parsed)calendar.value=parsed;
  };
  input.onblur=()=>{
    const parsed=parseContributionDate(input.value,today());
    if(parsed)show(parsed);
  };
  $$("[data-day]",form).forEach(b=>b.onclick=()=>show(contributionShortcut(b.dataset.day,today())));
  return ()=>{
    const parsed=parseContributionDate(input.value,today());
    if (parsed) {show(parsed);return true;}
    input.setAttribute("aria-invalid","true");
    error.textContent=financeText("Zadaj platný dátum do dnešného dňa vo formáte DD.MM.RRRR.","Zadej platné datum do dnešního dne ve formátu DD.MM.RRRR.");
    input.focus();
    return false;
  };
}

function quickPaymentButton(invoice) {
  if(!["waiting","late"].includes(invoice.status))return "";
  const label=esc(financeText(`Označiť faktúru ${invoice.number} ako uhradenú`,`Označit fakturu ${invoice.number} jako uhrazenou`));
  return `<button type="button" class="quick-pay" data-quick-pay="${esc(invoice.id)}" aria-label="${label}" title="${label}"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l4 4 8-9"/></svg></button>`;
}
async function quickPayment(event) {
  event.stopPropagation();
  const button=event.currentTarget, id=button.dataset.quickPay;
  if (button.disabled) return;
  button.disabled=true;
  try {
    if(await updateInvoiceStatus(id,"paid",true) && button.isConnected) refreshPaymentView(id);
  } finally {button.disabled=false;}
}
function refreshPaymentView(id) {
  const detail=location.hash.match(/^#faktura\/(.+)$/);
  if(detail) {if(detail[1]===String(id))openInvoiceDetail(detail[1]);return;}
  const page=$(".app .page"), query=$("#invoiceSearch",page)?.value;
  const kind=$("[data-nav].active")?.dataset.nav || "dashboard";
  if(!["dashboard","invoices","reports"].includes(kind))return;
  const findRow=()=>$$("[data-open-invoice]",page).find(el=>el.dataset.openInvoice===String(id));
  const top=findRow()?.getBoundingClientRect().top, y=window.scrollY;
  renderView(kind);
  const search=$("#invoiceSearch",page);
  if(query && search){search.value=query;applyInvoiceFilters(page);}
  const refreshed=findRow();
  const delta=refreshed?.getClientRects().length && top!=null ? refreshed.getBoundingClientRect().top-top : 0;
  window.scrollTo({top:delta?window.scrollY+delta:y,behavior:"instant"});
  if (refreshed && document.activeElement===document.body)refreshed.focus({preventScroll:true});
}

/* Sumy v centoch alebo halieroch, podľa dňa skutočnej úhrady. */
function paymentSeries(invoices,contributions,currency,cutoff) {
  const years=new Map(), first=Number(cutoff.slice(0,4));
  const init=()=>({months:Array.from({length:12},()=>({income:0,fees:0})),clients:new Map(),income:0,fees:0});
  years.set(first,init());
  function add(row,key,date) {
    const day=String(date||"").slice(0,10);
    if(!parseContributionDate(day,cutoff))return;
    const [year,month]=day.split("-").map(Number);
    if(!years.has(year))years.set(year,init());
    const series=years.get(year), amount=window.VystavFinance.toMinor(row.amount);
    series.months[month-1][key]+=amount;
    series[key]+=amount;
    if(key==="income"){
      const name=String(row.customer||"").trim()||"—";
      const id=row.client_id || name.toLocaleLowerCase();
      const entry=series.clients.get(id)||{name,amount:0};
      entry.amount+=amount;
      series.clients.set(id,entry);
    }
  }
  invoices.forEach(i=>{
    if(i.status==="paid" && invoiceCurrency(i)===currency)add(i,"income",i.paid_on||i.paid_at||i.issued_on||i.issued);
  });
  contributions.forEach(c=>{if(contributionCurrency(c)===currency)add(c,"fees",c.paid_on);});
  return years;
}
/* Každý doklad si ponechá pôvodnú menu. Prepočet je iba orientačný. */
function currencyBuckets(rows,currencyOf) {
  const sums={EUR:0,CZK:0};
  for(const row of rows)sums[currencyOf(row)]+=window.VystavFinance.toMinor(row.amount);
  return sums;
}
function minorText(n,code){return money(window.VystavFinance.fromMinor(n),code);}
function originalSums(rows,currencyOf) {
  const sums=currencyBuckets(rows,currencyOf);
  const values=["EUR","CZK"].filter(c=>sums[c]).map(c=>minorText(sums[c],c));
  return values.join(" · ") || money(0,rows.length?currencyOf(rows[0]):domesticCurrency());
}
function totalsMarkup(rows,currencyOf=invoiceCurrency){
  const sums=currencyBuckets(rows,currencyOf);
  if(!sums.EUR||!sums.CZK)return esc(originalSums(rows,currencyOf));
  return `<span class="mixed-total" data-eur="${sums.EUR}" data-czk="${sums.CZK}"><span>${esc(minorText(sums.EUR,"EUR"))}</span> <span>${esc(minorText(sums.CZK,"CZK"))}</span></span>`;
}
function convertedMinor(eur,czk,base,rate){
  // Kurz ECB je vyjadrený v korunách za 1 euro. Zaokrúhli až výsledný súčet.
  const scale=1000000n, k=BigInt(Math.round(rate*Number(scale)));
  if(k<=0n || !["EUR","CZK"].includes(base))throw new RangeError("Invalid exchange rate");
  const value=BigInt(eur)*k + BigInt(czk)*scale;
  const divisor=base==="EUR"?k:scale;
  return Number((value+(value<0n?-1n:1n)*(divisor/2n))/divisor);
}
function mergePaymentSeries(eur,czk,base,rate) {
  const mix=(a,b)=>convertedMinor(a,b,base,rate);
  function merge(a,b){
    return {income:mix(a.income,b.income),fees:mix(a.fees,b.fees),original:[a,b]};
  }
  const combined=merge(eur,czk);
  combined.months=eur.months.map((m,i)=>merge(m,czk.months[i]));
  combined.clients=new Map();
  for(const id of new Set([...eur.clients.keys(),...czk.clients.keys()])){
    const a=eur.clients.get(id), b=czk.clients.get(id);
    combined.clients.set(id,{name:(a||b).name,amount:mix(a?.amount||0,b?.amount||0),converted:base==="EUR"?!!b:!!a});
  }
  return combined;
}
let rateRequest=null, lastRateCheck=0, latestRate=null;
function validEuroRate(rate) {
  const age=Date.now()-Date.parse(rate?.date);
  return age>=0 && age<7*86400000 && /^\d{4}-\d\d-\d\d$/.test(rate?.date) &&
    Number.isFinite(rate.czk) && rate.czk>=.000001 && rate.czk<1000;
}
function loadEuroRate(){
  if(rateRequest)return rateRequest;
  if(Date.now()-lastRateCheck < (latestRate?3600000:30000))return Promise.resolve(latestRate);
  lastRateCheck=Date.now();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
  rateRequest=fetch("/api/eur-czk",{credentials:"omit",signal:controller.signal})
    .then(r=>r.ok?r.json():null).then(rate=>{
      if(!validEuroRate(rate))throw Error("Unavailable");
      latestRate=rate;
      try{localStorage.setItem("nacas-ecb",JSON.stringify(rate));}catch{}
      return rate;
    }).catch(()=>{
      try{latestRate=JSON.parse(localStorage.getItem("nacas-ecb"));}catch{}
      return latestRate=validEuroRate(latestRate)?latestRate:null;
    }).finally(()=>{rateRequest=null;clearTimeout(timer);});
  return rateRequest;
}
function rateNote(rate){
  if(!rate)return financeText("Kurz ECB nie je dostupný. Sumy sú uvedené v pôvodných menách.","Kurz ECB není dostupný. Částky jsou uvedeny v původních měnách.");
  return "ECB "+displayDate(rate.date)+" · 1 € = "+String(rate.czk).replace(".",",")+" Kč";
}
function connectRate(page){
  const currencies=new Set([...state.invoices.map(invoiceCurrency),...state.contributions.map(contributionCurrency)]);
  if(currencies.size<2)return;
  const anchor=$(".dashboard-insights,.finance-summary,.client-directory",page);
  if(!anchor)return;
  loadEuroRate().then(rate=>{
    if(!anchor.isConnected)return;
    const mixed=$$(".mixed-total",page);
    if(rate)for (const el of mixed){
      const base=domesticCurrency();
      const approximate=minorText(convertedMinor(+el.dataset.eur,+el.dataset.czk,base,rate.czk),base);
      const total=document.createElement("b");
      total.textContent="≈ "+approximate;
      el.prepend(total);
    }
    if(anchor.updateRate)anchor.updateRate(rate);
    else if(mixed.length){
      let note=$("[data-rate-note]",page);
      if(!note){note=document.createElement("div");note.dataset.rateNote="";anchor.before(note);}
      note.textContent=rateNote(rate);
    }
  });
}

let insightSelection={};
function renderInsights(page) {
  const tx=financeText;
  const owner=localKey("insights");
  if(owner!==insightSelection.owner)insightSelection={owner};
  const prefs=insightSelection;
  const panel=document.createElement("section");
  panel.className="dashboard-insights";
  panel.setAttribute("aria-label",tx("Štatistiky","Statistiky"));
  const anchor=$(".pro-summary",page)||$(".page-intro",page);
  if(anchor)anchor.after(panel);else page.prepend(panel);
  const now=today(), current=Number(now.slice(0,4));
  const months=tx("Jan Feb Mar Apr Máj Jún Júl Aug Sep Okt Nov Dec","Led Úno Bře Dub Kvě Čvn Čvc Srp Zář Říj Lis Pro").split(" ");
  const unavailable=!!state.contributionsError;
  const fees=unavailable?[]:state.contributions;
  const eur=paymentSeries(state.invoices,fees,"EUR",now);
  const czk=paymentSeries(state.invoices,fees,"CZK",now);
  const years=[...new Set([...eur.keys(),...czk.keys()])].sort((a,b)=>b-a);
  let rate=validEuroRate(latestRate)?latestRate:null;
  let settled=!!rate;
  const base=domesticCurrency();
  const options=()=>years.map(v=>`<option ${v===prefs.year?"selected":""}>${v}</option>`).join("");
  const income=tx("Príjmy","Příjmy");
  function chart(data,code){
    const clients=[...data.clients.values()].sort((a,b)=>b.amount-a.amount).slice(0,3);
    const fmt=(n,converted=false)=>(converted?"≈ ":"")+minorText(n,code);
    const label=(m,key)=>fmt(m[key],!!m.original?.[base==="EUR"?1:0][key]);
    const split=(m,key)=>m.original?.[base==="EUR"?1:0][key]?m.original.map((v,i)=>v[key]?minorText(v[key],i?"CZK":"EUR"):"").filter(Boolean).join(" + "):"";
    const peak=Math.max(1,...data.months.flatMap(m=>[m.income,m.fees]));
    const bar=n=>`style="height:${n>0?Math.max(1,n/peak*100):0}%"`;
    const block=document.createElement("div");
    block.innerHTML=`
    <div class="insight-body"><div class="month-chart">
      <div class="chart-values" aria-live="polite">
        <div><span>${income}</span><strong data-income>${label(data,"income")}</strong><small data-income-raw>${split(data,"income")}</small></div>
        <div><span>Odvody</span><strong data-fees>${unavailable?"—":label(data,"fees")}</strong><small data-fees-raw>${split(data,"fees")}</small></div>
        <button type="button" data-reset-month hidden></button>
      </div>
      ${peak>1||data.income||data.fees ? `<div class="monthly-bars">${data.months.map((m,i)=>{
        const description=`${months[i]} ${prefs.year}, ${income} ${label(m,"income")}, odvody ${unavailable?"—":label(m,"fees")}`;
        return `<button type="button" aria-label="${description}" aria-pressed="false" data-month="${i}" ${prefs.year===current && i+1>Number(now.slice(5,7))?"disabled":""}><span><i ${bar(m.income)}></i><i ${bar(m.fees)}></i></span><b>${months[i]}</b></button>`;
      }).join("")}</div>` : `<p class="insight-empty">${tx("Za tento rok zatiaľ neeviduješ žiadne platby v","Za tento rok zatím neeviduješ žádné platby v")} ${code}.</p>`}
    </div><div class="client-chart" ${clients.length?"":"hidden"}>
      <h3>${tx("Najväčší klienti podľa úhrad","Největší klienti podle úhrad")}</h3>
      ${clients.length ? clients.map(c=>`<div class="client-track"><span title="${esc(c.name)}">${esc(c.name)}</span><strong>${fmt(c.amount,c.converted)}</strong><div><i style="width:${Math.max(0,c.amount/Math.max(1,clients[0].amount)*100)}%"></i></div></div>`).join("") : `<p class="insight-empty">${tx("Zatiaľ bez uhradených faktúr.","Zatím bez uhrazených faktur.")}</p>`}
    </div></div>
    `;
    panel.querySelector("[data-charts]").append(block);
    let pinned=-1;
    const reset=$("[data-reset-month]",block);
    const buttons=$$("[data-month]",block);
    function highlight(i){
      const values=$(".chart-values",block);
      if(i>=0 && !values.style.minHeight)values.style.minHeight=values.offsetHeight+"px";
      if(i<0)values.style.minHeight="";
      const m=data.months[i]||data;
      $("[data-income]",block).textContent=label(m,"income");
      if(!unavailable)$("[data-fees]",block).textContent=label(m,"fees");
      $("[data-income-raw]",block).textContent=split(m,"income");
      $("[data-fees-raw]",block).textContent=split(m,"fees");
      reset.hidden=i<0;
      reset.textContent=i<0?"":months[i]+" ×";
      reset.setAttribute("aria-label",tx("Zobraziť celý rok","Zobrazit celý rok"));
      buttons.forEach((b,index)=>{
        b.classList.toggle("highlight",index===i);
        b.setAttribute("aria-pressed",String(index===pinned));
      });
    }
    reset.onclick=()=>highlight(pinned=-1);
    buttons.forEach((b,i)=>{
      b.onpointermove=e=>{if(e.pointerType==="mouse"&&!b.disabled&&!b.classList.contains("highlight"))highlight(i);};
      b.onpointerleave=e=>{if(e.pointerType==="mouse")highlight(pinned);};
      b.onclick=()=>{pinned=pinned===i?-1:i;highlight(pinned);};
      b.onkeydown=e=>{if(e.key==="Escape")highlight(pinned=-1);};
    });
  }
  function draw(){
    if(!years.includes(prefs.year))prefs.year=current;
    const a=eur.get(prefs.year),b=czk.get(prefs.year);
    const hasEuro=!!(a?.income||a?.fees),hasKoruna=!!(b?.income||b?.fees);
    const both=hasEuro && hasKoruna;
    const mixed=both || !!$(".pro-summary .mixed-total",page);
    panel.innerHTML=`<div class="insight-head"><h2>${tx("Príjmy a odvody","Příjmy a odvody")}</h2>
      <select aria-label="Rok" data-chart-year>${options()}</select>
    </div><div data-charts></div><div data-rate-note>${mixed && settled?esc(rateNote(rate)):""}</div>
    <div class="insight-actions">${unavailable?tx("Odvody sa nepodarilo načítať.","Odvody se nepodařilo načíst."):`<button type="button" data-new-fee>+ ${tx("Zapísať odvody","Zapsat odvody")}</button>`}
    <button type="button" data-go-finance>${tx("Financie","Finance")} →</button></div>`;
    $("[data-chart-year]",panel).onchange=e=>{prefs.year=Number(e.target.value);draw();$("[data-chart-year]",panel).focus({preventScroll:true});};
    $("[data-go-finance]",panel).onclick=()=>renderView("reports");
    if(!unavailable)$("[data-new-fee]",panel).onclick=()=>openContribution();
    if(both && rate)chart(mergePaymentSeries(a,b,base,rate.czk),base);
    else {
      if(hasEuro)chart(a,"EUR");
      if(hasKoruna)chart(b,"CZK");
      if(!hasEuro&&!hasKoruna)chart(a||b,base);
    }
  }
  panel.updateRate=value=>{
    const changed=!settled||value?.date!==rate?.date||value?.czk!==rate?.czk;
    settled=true;rate=value;
    if(changed)draw();
  };
  draw();
}
