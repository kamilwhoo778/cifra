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
  if(detail) {openInvoiceDetail(detail[1]);return;}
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
let insightSelection={};
function renderInsights(page) {
  const tx=financeText;
  const owner=localKey("insights");
  if(owner!==insightSelection.owner || insightSelection.active!==state.currency)
    insightSelection={owner,active:state.currency,currency:state.currency};
  const prefs=insightSelection;
  const panel=document.createElement("section");
  panel.className="dashboard-insights";
  panel.setAttribute("aria-label",tx("Štatistiky","Statistiky"));
  const anchor=$(".pro-summary",page)||$(".page-intro",page);
  if(anchor)anchor.after(panel);else page.prepend(panel);
  const now=today(), current=Number(now.slice(0,4));
  const months=tx("Jan Feb Mar Apr Máj Jún Júl Aug Sep Okt Nov Dec","Led Úno Bře Dub Kvě Čvn Čvc Srp Zář Říj Lis Pro").split(" ");
  const unavailable=!!state.contributionsError;
  function draw(){
    const series=paymentSeries(state.invoices,unavailable?[]:state.contributions,prefs.currency,now);
    if(!series.has(prefs.year))prefs.year=current;
    const data=series.get(prefs.year), clients=[...data.clients.values()].sort((a,b)=>b.amount-a.amount).slice(0,3);
    const fmt=n=>money(window.VystavFinance.fromMinor(n),prefs.currency);
    const peak=Math.max(1,...data.months.flatMap(m=>[m.income,m.fees]));
    const bar=n=>`style="height:${n>0?Math.max(1,n/peak*100):0}%"`;
    const options=(values,current)=>values.map(v=>`<option ${v===current?"selected":""}>${v}</option>`).join("");
    const title=tx("Príjmy a odvody","Příjmy a odvody");
    const income=tx("Príjmy","Příjmy");
    panel.innerHTML=`<div class="insight-head"><h2>${title}</h2><div>
      <select aria-label="${tx("Mena grafov","Měna grafů")}" data-chart-currency>${options(["EUR","CZK"],prefs.currency)}</select>
      <select aria-label="Rok" data-chart-year>${options([...series.keys()].sort((a,b)=>b-a),prefs.year)}</select>
    </div></div>
    <div class="insight-body"><div class="month-chart">
      <div class="chart-values" aria-live="polite">
        <div><span>${income}</span><strong data-income>${fmt(data.income)}</strong></div>
        <div><span>Odvody</span><strong data-fees>${unavailable?"—":fmt(data.fees)}</strong></div>
        <button type="button" data-reset-month hidden></button>
      </div>
      ${peak>1||data.income||data.fees ? `<div class="monthly-bars">${data.months.map((m,i)=>{
        const description=`${months[i]} ${prefs.year}, ${income} ${fmt(m.income)}, odvody ${unavailable?"—":fmt(m.fees)}`;
        return `<button type="button" aria-label="${description}" aria-pressed="false" data-month="${i}" ${prefs.year===current && i+1>Number(now.slice(5,7))?"disabled":""}><span><i ${bar(m.income)}></i><i ${bar(m.fees)}></i></span><b>${months[i]}</b></button>`;
      }).join("")}</div>` : `<p class="insight-empty">${tx("Za tento rok zatiaľ neeviduješ žiadne platby v","Za tento rok zatím neeviduješ žádné platby v")} ${prefs.currency}.</p>`}
    </div><div class="client-chart">
      <h3>${tx("Najväčší klienti podľa úhrad","Největší klienti podle úhrad")}</h3>
      ${clients.length ? clients.map(c=>`<div class="client-track"><span title="${esc(c.name)}">${esc(c.name)}</span><strong>${fmt(c.amount)}</strong><div><i style="width:${Math.max(0,c.amount/Math.max(1,clients[0].amount)*100)}%"></i></div></div>`).join("") : `<p class="insight-empty">${tx("Zatiaľ bez uhradených faktúr.","Zatím bez uhrazených faktur.")}</p>`}
    </div></div>
    <div class="insight-actions">${unavailable?tx("Odvody sa nepodarilo načítať.","Odvody se nepodařilo načíst."):`<button type="button" data-new-fee>+ ${tx("Zapísať odvody","Zapsat odvody")}</button>`}
    <button type="button" data-go-finance>${tx("Financie","Finance")} →</button></div>`;
    $("[data-chart-year]",panel).onchange=e=>{prefs.year=Number(e.target.value);draw();$("[data-chart-year]",panel).focus({preventScroll:true});};
    $("[data-chart-currency]",panel).onchange=e=>{prefs.currency=e.target.value;draw();$("[data-chart-currency]",panel).focus({preventScroll:true});};
    $("[data-go-finance]",panel).onclick=()=>{renderView("reports");setCurrency(prefs.currency);};
    if(!unavailable)$("[data-new-fee]",panel).onclick=()=>openContribution(null,prefs.currency);
    let pinned=-1;
    const reset=$("[data-reset-month]",panel);
    const buttons=$$("[data-month]",panel);
    function highlight(i){
      const m=data.months[i]||data;
      $("[data-income]",panel).textContent=fmt(m.income);
      if(!unavailable)$("[data-fees]",panel).textContent=fmt(m.fees);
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
  draw();
}
