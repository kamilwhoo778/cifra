/* Načas · plynulé pracovné toky.
   1. Živý náhľad: pri písaní faktúry vidíš vpravo hotový dokument (na širokej obrazovke).
   2. Späť namiesto potvrdzovacích okien: uhradenie a zmazanie sa dá 6 sekúnd vrátiť.
   3. Rozpísaná nová faktúra sa priebežne ukladá v prehliadači a dá sa obnoviť.
   Beží vnútri uzavretého bloku jadra (build ho vloží). */
(() => {
  if (typeof readInvoiceForm !== "function" || typeof invoiceDocument !== "function") return;
  const tx = (sk, cs) => (state.locale === "CZ" ? cs : sk);
  const dlg = document.getElementById("dialog");
  const wide = () => matchMedia("(min-width: 1180px)").matches;

  /* ---------- Toast so „Späť“ ---------- */
  let undoBox, undoTimer;
  function undoToast(message, onUndo, onCommit) {
    if (!undoBox) {
      undoBox = document.createElement("div");
      undoBox.className = "undo-toast";
      undoBox.setAttribute("role", "status");
      undoBox.innerHTML = `<span></span><button type="button"></button>`;
      document.body.append(undoBox);
    }
    flushUndo();
    undoBox.querySelector("span").textContent = message;
    const btn = undoBox.querySelector("button");
    btn.textContent = tx("Späť", "Zpět");
    let done = false;
    const finish = (undo,leaving=false) => {
      if (done) return; done = true;
      clearTimeout(undoTimer); undoBox.classList.remove("show"); pending = null;
      undoBox.inert=true;
      return undo ? onUndo?.() : onCommit?.(leaving);
    };
    pending = leaving => finish(false,leaving);
    undoBox.inert=false;
    toast?.classList.remove("show");
    btn.onclick = () => finish(true);
    undoBox.classList.add("show");
    undoTimer = setTimeout(() => finish(false), 6000);
  }
  let pending = null;
  const flushUndo = (leaving=false) => pending?.(leaving);
  window.addEventListener("pagehide",()=>flushUndo(true));
  window.addEventListener("nacas-session-end",()=>flushUndo(true));
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && undoBox?.classList.contains("show") && !e.shiftKey && !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      e.preventDefault(); undoBox.querySelector("button").click();
    }
  });
  function refreshRecords(table,id) {
    if(!state.session||app.classList.contains("hidden")||dialog.classList.contains("open"))return;
    if(state.activeInvoice){
      if(table==="invoices"&&String(state.activeInvoice.id)===String(id)&&!state.invoices.some(i=>String(i.id)===String(id))){
        history.replaceState({nacasView:"faktury"},"",location.pathname+location.search+"#faktury");
        renderView("invoices");
      }
      return;
    }
    const kind=$(".page")?.dataset.kind;
    if(table==="invoices"){
      if(["dashboard","invoices","reports"].includes(kind))refreshPaymentView(id);
      if(kind==="clients")renderView("clients");
    }else if(table===kind||table==="contributions"&&["dashboard","reports"].includes(kind))renderView(kind);
  }

  if (typeof updateInvoiceStatus === "function") {
    const baseStatus = updateInvoiceStatus;
    updateInvoiceStatus = async function (id, status) {
      const owner=ownerRecord("invoices",id);
      const prev = state.invoices.find((x) => String(x.id) === String(id))?.status;
      const out = await baseStatus.apply(this, arguments);
      if (out && !arguments[3] && status === "paid" && prev && prev !== "paid" && owner===ownerRecord("invoices",id)) {
        const inv = state.invoices.find((x) => String(x.id) === String(id));
        undoToast(tx(`Faktúra ${inv?.number || ""} je uhradená.`, `Faktura ${inv?.number || ""} je uhrazená.`),
          async () => {
            if (owner!==ownerRecord("invoices",id)||state.invoices.find(x => x.id === inv?.id)?.status !== "paid") return;
            if (await baseStatus(id, prev, true)) refreshPaymentView(id);
          });
      }
      return out;
    };
  }

  // Remove from the current view immediately. Defer the actual, scoped
  // request until Undo expires. Nothing else on the page is blocked.
  removeRecord=async function(table,id){
    const key=ownerRecord(table,id);
    if(activePayments.has(key)||activeRemovals.has(key))return;
    const list=state[table],index=list?.findIndex(row=>String(row.id)===String(id));
    if(index==null||index<0)return;
    const [record]=list.splice(index,1);
    const name=record.number||record.name||"";
    activeRemovals.add(key);
    const restore=()=>{
      activeRemovals.delete(key);
      if(key!==ownerRecord(table,id))return;
      if(!state[table].some(row=>String(row.id)===String(id))){
        state[table].splice(Math.min(index,state[table].length),0,record);
        writeLocal(table,state[table]);
      }
      if(table==="invoices")syncNotificationIndicatorV5();
      refreshRecords(table,id);
    };
    if(table==="invoices")syncNotificationIndicatorV5();
    refreshRecords(table,id);
    const message=table==="contributions"?tx("Odvod je odstránený.","Odvod je odstraněn.")
      :table==="invoices"?tx(`Faktúra ${name} je odstránená.`,`Faktura ${name} je odstraněna.`)
      :tx(`Odstránené: ${name}`,`Odstraněno: ${name}`);
    undoToast(message,restore,async leaving=>{
      try{
        if(key!==ownerRecord(table,id))return;
        if(!await commitRemoval(table,id,leaving))restore();
      }finally{activeRemovals.delete(key)}
    });
  };

  /* ---------- Živý náhľad a rozpísaná faktúra ---------- */
  const draftKey = () => localKey("invoice-draft");
  function snapshot(form) {
    const fields = {};
    [...form.elements].forEach((e) => { if (e.name && !e.closest("[data-line]") && e.type !== "file") fields[e.name] = e.type === "checkbox" ? e.checked : e.value; });
    const lines = $$("[data-line]", form).map((row) => Object.fromEntries($$("[name]", row).map((e) => [e.name, e.value])));
    return { at: Date.now(), fields, lines };
  }
  function restore(form, d) {
    const f=form.elements, rows=$("#lineRows",form);
    for(const input of Array.from(f)){
      if(input.closest("[data-line]")||!input.name||input.type==="file")continue;
      if(!Object.hasOwn(d.fields,input.name))continue;
      const value=d.fields[input.name];
      if(input.type==="checkbox")input.checked=Boolean(value);
      else if(typeof value==="string")input.value=value;
      input.setCustomValidity("");
    }
    if(f.client_id?.value&&!state.clients.some(c=>String(c.id)===f.client_id.value&&c.name.trim()===f.customer.value.trim()))f.client_id.value="";
    if(state.invoices.some(i=>String(i.number)===f.number.value)){
      const custom=f.variable_symbol.value!==f.number.value;
      f.number.value=nextNumber();
      if(!custom)f.variable_symbol.value=f.number.value;
      notify(tx("Pôvodné číslo je už obsadené. Doplnili sme nové.","Původní číslo už je obsazené. Doplnili jsme nové."));
    }
    for(const [name,ref] of [["variable_symbol","number"],["delivered","issued"]]){
      if(f[name].value===f[ref].value)delete f[name].dataset.edited;
      else f[name].dataset.edited="1";
    }
    rows.innerHTML=d.lines.map(line=>lineValue(line,f.currency.value)).join("");
    enhanceMobileForms(rows);
    localizeDom();
    form.dispatchEvent(new Event("draft-restored"));
    form.dispatchEvent(new Event("input",{bubbles:true}));
  }

  function enableDraft(form) {
    const key=draftKey();
    let draft, timer, dirty=false, closed=false, saved=false, warned=false, bar;
    let lastStored;
    try{
      lastStored=localStorage.getItem(key);
      draft=JSON.parse(lastStored||"null");
      if(!draft||!Number.isFinite(draft.at)||Date.now()-draft.at>=7*864e5||
        !draft.fields||!Array.isArray(draft.lines)||!draft.lines.length||
        !draft.lines.every(line=>line&&typeof line==="object"))draft=null;
    }catch{draft=null}
    const discard=()=>{
      try{if(localStorage.getItem(key)===lastStored)localStorage.removeItem(key)}catch{}
      lastStored=null;
    };
    const persist=()=>{
      clearTimeout(timer);
      if(!dirty||saved||closed)return;
      const data=snapshot(form);
      if(!data.fields.customer?.trim()&&!data.fields.note?.trim()&&!data.lines.some(line=>line.description?.trim()||num(line.unit_price)>0)){
        if(!bar?.isConnected)discard();
        return;
      }
      try{
        lastStored=JSON.stringify(data);
        localStorage.setItem(key,lastStored);
        dirty=false;
        bar?.remove();
      }catch{
        if(!warned)notify(tx("Rozpísanú faktúru sa nepodarilo uložiť do zariadenia.","Rozepsanou fakturu se nepodařilo uložit do zařízení."),5200);
        warned=true;
      }
    };
    if(draft){
      bar=document.createElement("div");
      bar.className="draft-bar";
      bar.innerHTML=`<span>${tx("Rozpísaná faktúra","Rozepsaná faktura")}${draft.fields.customer?" · "+esc(draft.fields.customer):""}</span><button type="button" class="text-button" data-draft-restore>${tx("Obnoviť","Obnovit")}</button><button type="button" class="text-button" data-draft-drop>${tx("Zahodiť","Zahodit")}</button>`;
      $(".form-body",form)?.prepend(bar);
      $("[data-draft-restore]",bar).onclick=()=>{bar.remove();restore(form,draft)};
      $("[data-draft-drop]",bar).onclick=()=>{discard();bar.remove()};
    }else if(lastStored)discard();
    const schedule=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(persist,350)};
    const visibility=()=>{if(document.visibilityState==="hidden")persist()};
    form.addEventListener("input",schedule);
    form.addEventListener("change",schedule);
    form.addEventListener("submit",persist);
    window.addEventListener("pagehide",persist);
    document.addEventListener("visibilitychange",visibility);
    form.addEventListener("invoice-saved",()=>{saved=true;clearTimeout(timer);discard()},{once:true});
    const cleanup=()=>{
      if(closed)return;
      persist();closed=true;
      observer.disconnect();
      window.removeEventListener("pagehide",persist);
      document.removeEventListener("visibilitychange",visibility);
    };
    const observer=new MutationObserver(()=>{if(!form.isConnected)cleanup()});
    observer.observe(dlg,{childList:true});
    form.addEventListener("invoice-close",cleanup,{once:true});
  }

  function enhanceInvoiceDialog() {
    const form = document.getElementById("invoiceForm");
    if (!form || form.dataset.flow) return;
    form.dataset.flow = "1";
    const isNew = !form.dataset.editId;
    const box = form.closest(".dialog");

    if(isNew&&!form.dataset.copy)enableDraft(form);

    // Keep a single form mounted so switching views preserves input and scroll.
    if (!box) return;
    box.classList.add("has-preview");
    const pane = document.createElement("aside");
    pane.className = "invoice-preview";
    pane.id = "invoicePreview";
    pane.tabIndex = 0;
    pane.setAttribute("aria-label", tx("Náhľad faktúry", "Náhled faktury"));
    pane.innerHTML = `<p class="invoice-preview-label">${tx("Živý náhľad", "Živý náhled")}</p><div class="invoice-preview-doc"></div>`;
    box.append(pane);
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "preview-toggle";
    toggle.setAttribute("aria-controls", pane.id);
    $(".dialog-head", box).insertBefore(toggle, $(".close-button", box));
    const target = $(".invoice-preview-doc", pane);
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "paper-size";
    zoom.setAttribute("aria-label", tx("Zväčšiť náhľad", "Zvětšit náhled"));
    zoom.setAttribute("aria-pressed", "false");
    zoom.textContent = "100 %";
    zoom.onclick = () => {
      const large = pane.classList.toggle("paper-large");
      zoom.textContent = large ? tx("Prispôsobiť", "Přizpůsobit") : "100 %";
      zoom.setAttribute("aria-pressed", String(large));
      if (!large) pane.scrollLeft = 0;
    };
    $(".invoice-preview-label",pane).append(zoom);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer, qrTimer, qrVersion = 0, cachedKey, cachedSrc;
    const draw = () => {
      if (!form.isConnected || (!wide() && !box.classList.contains("show-paper"))) return;
      let data;
      try { data = readInvoiceForm(form); } catch { return; }
      const inv = { ...data, id: "preview", status: data.status || "waiting", currency: data.currency || domesticCurrency() };
      const regions = [".doc-title", ".doc-dates", ".doc-parties", ".doc-items", ".doc-grand", ".doc-pay-info", ".doc-note"];
      const before = regions.map(sel => $(sel,target)?.textContent);
      const oldHeight = $(".doc-items", target)?.offsetHeight;
      target.innerHTML = invoiceDocument(inv, data.items || []).replace(' id="invoiceDocument"', '');
      if (wide() && !reduced.matches && target.animate) {
        const shift = oldHeight - $(".doc-items", target)?.offsetHeight;
        if (shift) {
          $$(".doc-totals, .doc-pay, .doc-note, .doc-foot", target).forEach(node =>
            node.animate([{translate: "0 " + shift + "px"}, {translate:"0 0"}],
              {duration:320, easing:"cubic-bezier(.16,1,.3,1)"}));
        }
        regions.forEach((sel,i) => {
          const node = $(sel,target);
          if (!node || !before[i] || before[i] === node.textContent) return;
          node.animate([{backgroundColor:"#dceaff"}, {backgroundColor:"transparent"}], {duration:520});
          if (sel === ".doc-grand") $("strong",node)?.animate(
            [{transform:"translateY(4px)",color:"#2456ea"},{transform:"translateY(0)",color:"inherit"}],
            {duration:350,easing:"ease-out"});
        });
      }
      clearTimeout(qrTimer);
      const version = ++qrVersion;
      const slot = $("#invoiceQr", target);
      if (!slot) return;
      slot.removeAttribute("id");
      const key = JSON.stringify([inv.iban, inv.amount, inv.variable_symbol, inv.currency, inv.due_on, inv.number, inv.note, inv.customer, inv.account_country, profileData().iban, profileData().company_name]);
      const showQr = src => {
        if (src) {
          const img = new Image();
          img.src = src;
          img.alt = slot.querySelector("span")?.textContent || "QR platba";
          slot.prepend(img);
        } else {
          slot.innerHTML = `<span class="doc-qr-empty">${tx("Skontroluj účet a sumu pre QR platbu", "Zkontroluj účet a částku pro QR platbu")}</span>`;
        }
      };
      if (cachedKey === key && cachedSrc) return showQr(cachedSrc);
      if (!paymentMeta(inv).ok) return showQr("");
      qrTimer = setTimeout(async () => {
        const src = await qrData(inv).catch(() => "");
        if (version !== qrVersion || !slot.isConnected) return;
        cachedKey = key;
        cachedSrc = src;
        showQr(src);
      }, wide() ? 220 : 0);
    };
    const sync = (preview = false) => {
      const active = !wide() && preview;
      box.classList.toggle("show-paper", active);
      toggle.setAttribute("aria-expanded", String(active));
      toggle.textContent = active ? tx("Upraviť", "Upravit") : tx("Náhľad", "Náhled");
      if (active || wide()) draw();
    };
    toggle.onclick = () => sync(!box.classList.contains("show-paper"));
    const schedule = () => {
      clearTimeout(timer);
      if (wide()) timer = setTimeout(draw, 120);
    };
    form.addEventListener("input", schedule);
    form.addEventListener("change", schedule);
    const lines = $("[data-line]",form)?.parentElement;
    if (lines) new MutationObserver(schedule).observe(lines,{childList:true});
    const breakpoint = matchMedia("(min-width: 1180px)");
    const resize = () => sync();
    breakpoint.addEventListener("change", resize);
    const cleanup = new MutationObserver(() => {
      if (box.isConnected) return;
      clearTimeout(timer);
      clearTimeout(qrTimer);
      breakpoint.removeEventListener("change", resize);
      cleanup.disconnect();
    });
    cleanup.observe(dlg, {childList:true});
    sync();
  }
  if (dlg) new MutationObserver(enhanceInvoiceDialog).observe(dlg, { childList: true, subtree: false });
})();
