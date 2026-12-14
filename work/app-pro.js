/* ---------- Profi vrstva: menej šumu, jasná hierarchia, rovnaké správanie na počítači aj mobile ---------- */
(() => {
  const cz = () => state.locale === "CZ";
  const tx = (sk, cs) => (cz() ? cs : sk);
  const isLate = i=>invoiceStatus(i)==="late";
  const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
  const invoicesWord = (n) => cz() ? plural(n, "faktura", "faktury", "faktur") : plural(n, "faktúra", "faktúry", "faktúr");

  /* Rovnaký avatar v hornej lište aj v bočnom paneli (iniciály firmy). */
  function syncAvatar() {
    const p = profileData(), email = state.session?.user?.email || p.email || "";
    const name = p.company_name || email.split("@")[0] || "Načas";
    const ini = name.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();
    $$(".app .avatar").forEach((a) => { if (a.textContent !== ini) a.textContent = ini; });
  }

  /* Jazyk sa mení v menu profilu. */
  function injectPrefs(menu) {
    if (!menu || menu.querySelector(".pm-prefs")) return;
    const seg = (label, attr, opts, cur) => `<div class="pm-row"><span>${label}</span><div class="pm-seg">${opts.map(([v, t]) => `<button type="button" data-pm-${attr}="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</div></div>`;
    const box = document.createElement("div");
    box.setAttribute("role","group");
    box.setAttribute("aria-label","Jazyk");
    box.className = "pm-prefs";
    box.innerHTML = seg(tx("Jazyk", "Jazyk"), "lang", [["SK", "Slovenčina"], ["CZ", "Čeština"]], state.locale);
    (menu.querySelector(".profile-menu-head") || menu.firstElementChild)?.after(box);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      e.stopPropagation();
      const target = $(`.prefs [data-language="${b.dataset.pmLang}"]`);
      target?.click();
      setTimeout(() => {
        box.querySelectorAll("[data-pm-lang]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.pmLang === state.locale)));
        syncAvatar();
      }, 60);
    });
  }
  const actionsBar = $(".app .top-actions");
  if (actionsBar) new MutationObserver(() => injectPrefs($("[data-profile-menu]"))).observe(actionsBar, { childList: true });

  /* Faktúra po splatnosti sa ukáže ako po splatnosti, aj keď ju nikto ručne neprepol. */
  const baseRows = invoiceRows;
  invoiceRows = function (list) {
    return baseRows.call(this, (list || []).map((i) => ({ ...i, status: invoiceStatus(i) })));
  };

  /* Celý riadok faktúry otvára detail (ako v bežných appkách), akcie zostávajú na svojich tlačidlách. */
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.(".app .invoice-table tbody tr");
    if (!row || e.target.closest("button, a, input, select, label")) return;
    row.querySelector("[data-open-invoice]")?.click();
  });

  /* Export: jedno tlačidlo s ponukou namiesto dvoch vedľa seba. */
  function exportMenu(page) {
    const tools = $(".panel-head .table-tools", page);
    if (!tools || $(".export-menu", tools)) return;
    const btns = [...tools.querySelectorAll("button")].filter((b) => /^(CSV|Excel)$/i.test(b.textContent.trim()));
    if (btns.length < 2) return;
    const wrap = document.createElement("div");
    wrap.className = "export-menu";
    const label=tx("Exportovať","Exportovat");
    wrap.innerHTML=`<button type="button" class="btn btn-light btn-small export-toggle" aria-label="${label}" aria-haspopup="menu" aria-expanded="false">${vIcon("download")}<span>${label}</span></button><div class="export-pop" role="menu" aria-label="${label}" hidden></div>`;
    btns[0].before(wrap);
    const pop=$(".export-pop",wrap),toggle=$(".export-toggle",wrap);
    btns.forEach(b=>{
      b.className="export-item";b.setAttribute("role","menuitem");
      b.textContent=b.dataset.export==="csv"?"CSV":"Excel (.xlsx)";
      pop.append(b);
    });
    let outside;
    const close=(restore=false)=>{
      pop.hidden=true;toggle.setAttribute("aria-expanded","false");
      if(outside)document.removeEventListener("pointerdown",outside);
      if(restore)toggle.focus({preventScroll:true});
    };
    const open=()=>{
      pop.hidden=false;toggle.setAttribute("aria-expanded","true");
      outside=e=>{if(!wrap.contains(e.target))close()};
      document.addEventListener("pointerdown",outside);
      btns[0].focus({preventScroll:true});
    };
    toggle.onclick=e=>{e.stopPropagation();pop.hidden?open():close(true)};
    pop.onclick=()=>close(true);
    wrap.onfocusout=e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))close()};
    wrap.onkeydown=e=>{
      if(e.key==="Escape"){e.preventDefault();close(true)}
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();
        if(pop.hidden)open();else btns[(btns.indexOf(document.activeElement)+1)%2].focus();
      }
    };
  }

  /* Prehľad: jedno hlavné číslo (koľko ti dlhujú), vedľa po splatnosti a uhradené tento mesiac. */
  function firstInvoice(page) {
    const ready=invoiceLogoUI.profileReady();
    const title=ready?tx("Vystav prvú faktúru","Vystav první fakturu"):tx("Najprv doplň svoju firmu","Nejdřív doplň svou firmu");
    const copy=ready
      ?tx("Vyber klienta a pridaj položky. Po uložení tu uvidíš, kto už zaplatil.","Vyber odběratele a přidej položky. Po uložení tu uvidíš, kdo už zaplatil.")
      :tx("Údaje stačí zadať raz. Načas ich doplní do každej faktúry.","Údaje stačí zadat jednou. Načas je doplní do každé faktury.");
    const label=ready?tx("Nová faktúra","Nová faktura"):tx("Doplniť údaje firmy","Doplnit údaje firmy");
    const intro=$(".page-intro",page);
    if(!intro)return;
    const heading=$("h1",intro);
    if(heading)intro.replaceChildren(heading.parentElement===intro?heading:heading.parentElement);
    $("p",intro)?.remove();
    $$("#newInvoice,[data-create=invoice]",intro).forEach(b=>b.remove());
    page.replaceChildren(intro);
    page.insertAdjacentHTML("beforeend",`<section class="panel first-invoice">
      <div class="first-page" aria-hidden="true"><svg viewBox="0 0 116 132" fill="none">
        <path d="M22 18L77 8Q85 6 86 14L103 101Q104 108 97 109L41 120Q34 121 32 114L15 27Q13 20 22 18Z" fill="#dbe8fc"/>
        <rect x="17" y="12" width="79" height="106" rx="7" fill="#fff" stroke="#1460cc" stroke-width="2"/>
        <path d="M29 40L34 28L39 40M30 37H38M67 30H83M67 36H79" stroke="#1460cc" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M30 58H53M30 68H43M30 78H52M69 58H83M69 68H83M69 78H83" stroke="#a2b3c9" stroke-width="3" stroke-linecap="round"/>
        <path d="M29 88H84" stroke="#d0dbeb"/><path d="M60 99H83" stroke="#1460cc" stroke-width="4" stroke-linecap="round"/>
      </svg></div>
      <div><h2>${title}</h2><p>${copy}</p><button class="btn btn-primary" type="button" data-start-invoice>${label}</button></div>
    </section>`);
    $("[data-start-invoice]",page).onclick=()=>openDialog();
  }
  function dashboardSummary(page) {
    const old = $(".overview-summary", page);
    $(".overview-finance-link", page)?.remove();
    $(".overview-details", page)?.remove();
    $(".invoice-panel .panel-head p", page)?.remove();
    const all = (state.invoices || []).filter(i => i.status !== "draft");
    if (!all.length) { old?.remove(); $(".pro-summary", page)?.remove(); return; }
    const open = all.filter((i) => i.status !== "paid"), late = open.filter(isLate);
    const month = today().slice(0, 7);
    const paid = all.filter((i) => i.status === "paid" && paymentDay(i).slice(0,7)===month);
    const html = `<section class="pro-summary" aria-label="${tx("Stav platieb", "Stav plateb")}">
      <button type="button" class="pro-hero" data-pro-filter="waiting">
        <span class="pro-label">${tx("Neuhradené spolu", "Neuhrazeno celkem")}</span>
        <strong class="pro-big">${totalsMarkup(open)}</strong>
        <span class="pro-sub">${open.length ? invoicesWord(open.length) : tx("Všetko je uhradené", "Vše je uhrazeno")}</span>
      </button>
      <div class="pro-side">
        <button type="button" class="pro-stat${late.length ? " is-late" : ""}" data-pro-filter="late"><span>${tx("Po splatnosti", "Po splatnosti")}</span><strong>${totalsMarkup(late)}</strong><small>${late.length ? invoicesWord(late.length) : tx("Nič po splatnosti", "Nic po splatnosti")}</small></button>
        <button type="button" class="pro-stat" data-pro-filter="paid"><span>${tx("Uhradené tento mesiac", "Uhrazeno tento měsíc")}</span><strong>${totalsMarkup(paid)}</strong><small>${paid.length ? invoicesWord(paid.length) : tx("Zatiaľ nič", "Zatím nic")}</small></button>
      </div>
    </section>`;
    $(".pro-summary", page)?.remove();
    if (old) { old.insertAdjacentHTML("afterend", html); old.remove(); }
    else $(".page-intro", page)?.insertAdjacentHTML("afterend", html);
    $$("[data-pro-filter]", page).forEach((b) => b.addEventListener("click", () => {
      const key = b.dataset.proFilter;
      showInvoiceList(key,key==="paid"?{month}:null);
    }));
  }

  /* Faktúry: bez zdvojeného nadpisu, počet faktúr pod hlavným nadpisom. */
  function invoicesPage(page) {
    const head = $(".app-data-panel .panel-head", page);
    const intro = $(".page-intro p", page);
    const count = $("div > p", head)?.textContent?.trim();
    if (intro && count) intro.textContent = count;
    head?.querySelector(":scope > div:first-child")?.classList.add("pro-hidden");
    head?.classList.add("pro-tools-only");
    exportMenu(page);
    if(state.invoices.length)applyInvoiceFilters(page);
  }

  /* Stará lokalizácia prepisovala nadpis detailu faktúry na „Prehľad“ a počet faktúr na výplňový text. */
  const baseSync = syncRuntimeCopyV4;
  syncRuntimeCopyV4 = function () {
    const page = $(".page"), intro = page && $(".page-intro", page);
    const keep = intro?.classList.contains("detail-intro") ? [$("h1", intro)?.innerHTML, $("p", intro)?.innerHTML] : null;
    const out = baseSync.apply(this, arguments);
    if (keep) { const h = $("h1", intro), p = $("p", intro); if (h && keep[0] != null) h.innerHTML = keep[0]; if (p && keep[1] != null) p.innerHTML = keep[1]; }
    else if (page && $(".app-data-panel .invoice-table", page) && $(".status-filter", page)) { const n = $(".app-data-panel .panel-head > div:first-child p", page)?.textContent?.trim(); const ip = $(".page-intro p", page); if (n && ip) ip.textContent=invoiceListCount($$(".invoice-table tbody tr:not([hidden])",page).length); }
    return out;
  };

  /* Klienti, Položky, Financie: počet v úvode, tichšie mazanie, vecné prázdne stavy. */
  function listPages(page) {
    const cz = state.locale === "CZ";
    const dir = $(".client-directory", page);
    if (dir) {
      const n = dir.querySelectorAll(".client-row").length, ip = $(".page-intro p", page);
      if (n && ip) ip.textContent = cz ? plural(n, "odběratel", "odběratelé", "odběratelů") : plural(n, "klient", "klienti", "klientov");
      dir.querySelectorAll(".client-row-actions [data-delete]").forEach((b) => {
        if (b.dataset.pro||b.classList.contains("record-icon")) return;
        b.dataset.pro = "1";
        const label = b.textContent.trim();
        b.setAttribute("aria-label", label); b.title = label;
        b.classList.add("pro-icon-btn");
        [...b.childNodes].forEach((node) => { if (node.nodeType === 3) node.textContent = ""; });
      });
    }
    page.querySelectorAll(".data-empty").forEach((el) => {
      if (el.dataset.pro || el.closest("table") || el.querySelector(".invoice-empty")) return;
      const items = page.dataset.kind==="items"||(!dir && /polo/i.test(el.textContent));
      const clients = Boolean(dir) || /klient|odb/i.test(el.textContent);
      if (!items && !clients) return;
      el.dataset.pro = "1";
      el.classList.add("pro-empty");
      el.innerHTML = items
        ? (cz ? "<strong>Ulož si služby, které fakturuješ často</strong><span>Při nové faktuře je vybereš ze seznamu a cena se doplní sama.</span>" : "<strong>Ulož si služby, ktoré fakturuješ často</strong><span>Pri novej faktúre ich vyberieš zo zoznamu a cena sa doplní sama.</span>")
        : (cz ? "<strong>Odběratele zadáš jen jednou</strong><span>Napíšeš IČO, údaje se doplní z ARES a u další faktury je jen vybereš.</span>" : "<strong>Odberateľov zadáš len raz</strong><span>Napíšeš IČO, údaje sa doplnia z registra a pri ďalšej faktúre ich už len vyberieš.</span>");
    });
  }
  const proSync = syncRuntimeCopyV4;
  syncRuntimeCopyV4 = function () { const out = proSync.apply(this, arguments); const page = $(".page"); if (page) listPages(page); return out; };

  async function ensureClient(inv) {
    const name=inv.customer.trim();
    if(!name)return null;
    const matches=state.clients.filter(c=>c.name.trim().toLowerCase()===name.toLowerCase());
    if(matches.length)return matches.length===1?matches[0]:null;
    const owner=localKey("clients");
    let item={id:uuid(),name,email:inv.customer_email||null,created_at:new Date().toISOString()};
    if(state.session&&supabaseClient){
      try{
        if(!navigator.onLine)throw new Error("offline");
        const {data,error}=await supabaseClient.from("clients").upsert({...item,user_id:state.session.user.id},{onConflict:"id"}).select().single();
        if(error)throw error;
        item={...item,...data};
      }catch(error){
        if(owner!==localKey("clients"))return null;
        if(!isRetryableSyncError(error))throw error;
        if(!queueMutation({table:"clients",id:item.id,kind:"upsert",mode:"upsert",payload:{name,email:item.email}}))throw new Error("Storage unavailable");
      }
    }
    if(owner!==localKey("clients"))return null;
    upsertLocal("clients",item);
    state.clients=[item,...state.clients.filter(c=>String(c.id)!==String(item.id))];
    return item;
  }
  const baseSaveInvoice = saveInvoice;
  saveInvoice = async function (inv, id = null) {
    const owner=localKey("invoices"),form=$("#invoiceForm");
    const duplicate=state.invoices.some(x=>x.number.trim()===inv.number&&String(x.id)!==String(id));
    if(!duplicate&&!inv.client_id){
      const client=await ensureClient(inv);
      if(owner!==localKey("invoices")||!form?.isConnected)return;
      if(!client){
        notify(tx("Vyber odberateľa zo zoznamu podľa e-mailu alebo IČO.","Vyber odběratele ze seznamu podle e-mailu nebo IČO."));
        form.elements.customer.focus();return;
      }
      inv.client_id=client.id;
    }
    const result=await baseSaveInvoice(inv,id);
    if(!result||owner!==localKey("invoices"))return;
    const saved=result.item;
    if(!result.showDetail){
      if(!dialog.classList.contains("open"))refreshPaymentView(saved.id);
      return saved;
    }
    const original=location.hash;
    await waitForDialogBack();
    if(original!==location.hash||owner!==localKey("invoices")||dialog.classList.contains("open")||app.classList.contains("hidden"))return;
    await openInvoiceDetail(saved.id);
    if(location.hash!=="#faktura/"+saved.id)return;
    notify(result.pending?networkText("pending"):tx(`Faktúra ${saved.number} je uložená.`,`Faktura ${saved.number} je uložená.`));
    return saved;
  };

  function recordsDirectory(page,kind){
    const clients=kind==="clients";
    const panel=$(".app-data-panel",page);
    const entries=$$(clients?".client-row":".data-card",page);
    if(!panel||!entries.length)return;
    const records=state[kind],keys=clients?["name","email","phone","contact_person","address","city","ico","dic","ic_dph"]:["name","unit","price"];
    const search=entries.map(row=>{
      const id=row.querySelector("[data-delete]")?.dataset.id;
      const record=records.find(item=>String(item.id)===id)||{};
      if(clients){
        const stats=$(".client-stats",row);
        if(stats)row.insertBefore(stats,$(".client-row-actions",row));
        for(const node of $$(".client-row-main>span,.client-row-main>small",row))if(!node.textContent.trim())node.remove();
      }
      const buttons=clients?["[data-edit-client]","[data-delete]"]:["[data-edit-item]","[data-delete]"];
      buttons.forEach((selector,i)=>{
        const button=$(selector,row);if(!button)return;
        const label=i?tx("Odstrániť","Odstranit"):tx("Upraviť","Upravit");
        button.title=label;
        button.setAttribute("aria-label",label+" "+(record.name||""));
        button.className="record-icon"+(i?" danger":"");
        button.innerHTML=vIcon(i?"trash":"edit");
      });
      return {row,value:normalizeQuery(keys.map(k=>record[k]||"").join(" "))};
    });
    const lead=$(".page-intro p",page);
    if(!clients&&lead)lead.textContent=plural(entries.length,"položka","položky",tx("položiek","položek"));
    panel.classList.add("records-directory");
    if(entries.length<2)return;
    const label=clients?tx("Meno, IČO alebo e-mail","Jméno, IČO nebo e-mail"):tx("Hľadať položku","Hledat položku");
    panel.insertAdjacentHTML("afterbegin",`<div class="record-tools"><input type="search" class="record-search" aria-label="${label}" placeholder="${label}" autocomplete="off"></div>`);
    panel.insertAdjacentHTML("beforeend",`<div class="filter-empty" hidden><p role="status">${tx("Nenašli sa žiadne výsledky.","Nenašli jsme žádné výsledky.")}</p><button type="button" class="text-button">${tx("Zrušiť hľadanie","Zrušit hledání")}</button></div>`);
    const input=$(".record-search",panel),empty=$(".filter-empty",panel);
    input.oninput=()=>{
      const q=normalizeQuery(input.value);
      let count=0;
      for(const {row,value} of search){
        row.hidden=!!q&&!value.includes(q);
        if(!row.hidden)count++;
      }
      empty.hidden=count!==0;
    };
    $("button",empty).onclick=()=>{input.value="";input.oninput();input.focus()};
  }
  const proRender = renderView;
  renderView = function (kind) {
    ++detailRevision;
    state.activeInvoice=null;
    $(".page")?.removeAttribute("aria-busy");
    const out = proRender.apply(this, arguments);
    const page = $(".page");
    if (page) {
      if(!state.invoices.length && (kind==="invoices"||kind==="dashboard")){
        firstInvoice(page);
        if(kind==="dashboard"&&state.contributions.length)renderInsights(page);
      }else if(kind==="dashboard"){dashboardSummary(page);renderInsights(page)}
      else if(kind==="invoices")invoicesPage(page);
      listPages(page);
      if(kind==="clients"||kind==="items")recordsDirectory(page,kind);
      if (["dashboard","reports","clients"].includes(kind)) connectRate(page);
    }
    syncAvatar();
    return out;
  };

  /* Odberateľ: výber zo zoznamu klientov s hľadaním namiesto holého poľa. */
  function enhanceCustomer(form) {
    const {customer:input,customer_email:email,client_id:id}=form.elements;
    if(!input||input.dataset.pro)return;
    input.dataset.pro="1";
    input.removeAttribute("list");
    const pop=document.createElement("div");
    pop.id="customerResults";
    pop.className="cust-pop";
    pop.setAttribute("role","listbox");
    pop.hidden=true;
    input.parentElement.classList.add("cust-field");
    input.parentElement.after(pop);
    pop.parentElement.classList.add("cust-field");
    input.setAttribute("role","combobox");
    input.setAttribute("aria-autocomplete","list");
    input.setAttribute("aria-expanded","false");
    input.setAttribute("aria-controls",pop.id);
    let active=-1, emailFromClient=!!id.value, list=[];
    const norm=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
    const hide=()=>{
      pop.hidden=true;active=-1;
      input.setAttribute("aria-expanded","false");
      input.removeAttribute("aria-activedescendant");
    };
    const fill=client=>{
      id.value=client?.id||"";
      if(client){email.value=client.email||"";emailFromClient=true}
      else if(emailFromClient){email.value="";emailFromClient=false}
    };
    const render=()=>{
      const q=norm(input.value), exact=state.clients.filter(c=>c.name.trim().toLowerCase()===input.value.trim().toLowerCase());
      if(exact.length===1&&String(exact[0].id)===id.value)return hide();
      list=state.clients.filter(c=>!q||[c.name,c.ico,c.email].some(v=>norm(v).includes(q))).slice(0,8);
      active=-1;
      input.removeAttribute("aria-activedescendant");
      pop.innerHTML=list.map((c,i)=>`<button type="button" role="option" tabindex="-1" aria-selected="false" id="customerResult${i}" data-pick="${i}"><strong>${esc(c.name)}</strong><small>${esc([c.ico&&"IČO "+c.ico,c.email].filter(Boolean).join(" · "))}</small></button>`).join("");
      pop.hidden=!list.length;
      input.setAttribute("aria-expanded",String(!pop.hidden));
    };
    const select=client=>{
      if(!client)return;
      input.value=client.name;
      fill(client);hide();
      input.setCustomValidity("");
      form.dispatchEvent(new Event("input",{bubbles:true}));
      (email.value?form.elements.due:email).focus();
    };
    form.selectClient=select;
    form.addEventListener("draft-restored",()=>{
      hide();
      emailFromClient=!!id.value;
    });
    email.addEventListener("input",()=>{emailFromClient=false});
    input.addEventListener("focus",render);
    input.addEventListener("input",()=>{
      const match=state.clients.filter(c=>c.name.trim().toLowerCase()===input.value.trim().toLowerCase());
      if(!match.some(c=>String(c.id)===id.value)){
        if(match.length===1){
          if(!id.value&&!emailFromClient&&email.value)id.value=match[0].id;
          else fill(match[0]);
        }else fill(null);
      }
      render();
    });
    input.addEventListener("blur",()=>{setTimeout(hide,160)});
    input.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&!pop.hidden){event.preventDefault();event.stopPropagation();hide();return}
      if(event.key==="Enter"&&!pop.hidden&&active>=0){
        event.preventDefault();select(list[active]);return;
      }
      if(!["ArrowUp","ArrowDown"].includes(event.key))return;
      if(pop.hidden)render();
      if(pop.hidden)return;
      event.preventDefault();
      active=event.key==="ArrowDown"?(active+1)%list.length:active<=0?list.length-1:active-1;
      const options=$$("[data-pick]",pop);
      options.forEach((item,i)=>item.setAttribute("aria-selected",String(i===active)));
      input.setAttribute("aria-activedescendant",options[active].id);
      options[active].scrollIntoView({block:"nearest"});
    });
    pop.addEventListener("mousedown",e=>e.preventDefault());
    pop.addEventListener("click",e=>{
      const item=e.target.closest("[data-pick]");
      if(item)select(list[Number(item.dataset.pick)]);
    });
  }
  if(dialog)new MutationObserver(()=>{
    const form=$("#invoiceForm",dialog);if(form)enhanceCustomer(form);
  }).observe(dialog,{childList:true});

  // Sidebar account and sign-out are separate targets.
  const sidebarProfile=$(".app .user-row strong")?.parentElement;
  if(sidebarProfile){
    sidebarProfile.tabIndex=0;
    sidebarProfile.setAttribute("role","button");
    sidebarProfile.setAttribute("aria-haspopup","dialog");
    sidebarProfile.onkeydown=e=>{
      if([" ","Enter"].includes(e.key)){e.preventDefault();sidebarProfile.click()}
    };
  }
  const sidebarExit=$("[data-logout]");
  if(sidebarExit){
    sidebarExit.title=tx("Odhlásiť sa","Odhlásit se");
    sidebarExit.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6m-2-8h12m-5-5 5 5-5 5"/></svg>';
  }
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.(".app .user-row");
    if (!row || e.target.closest("button, a")) return;
    e.stopPropagation();
    $("[data-profile]")?.click();
  });

  /* IČO → doplnenie firmy z ARES (CZ) / registra právnických osôb (SK) cez /api/firma. */
  function icoLookup(input) {
    if (input.dataset.lookup) return;
    const form = input.form;
    if (!form || !(form.elements.company_name || form.elements.name)) return;
    input.dataset.lookup = "1";
    const cz = () => state.locale === "CZ";
    const label = input.closest("label") || input.parentElement;
    input.autocomplete="off";
    // V karte klienta ide IČO ako prvé: zadáš ho a zvyšok sa doplní.
    if (!form.elements.company_name) { const first = form.elements.name?.closest("label"); if (first && first !== label) first.before(label); }
    const row = document.createElement("span");
    row.className = "ico-row";
    input.replaceWith(row);
    row.append(input);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ico-fetch";
    btn.textContent = cz() ? "Načíst z ARES" : "Načítať z registra";
    row.append(btn);
    const note = document.createElement("small");
    note.className = "ico-note";
    note.setAttribute("aria-live", "polite");
    label.append(note);
    let revision=0,controller;
    const clean=()=>input.value.replace(/\s/g,"");
    const reset=()=>{
      revision++;
      controller?.abort();controller=null;
      note.className="ico-note";note.textContent="";
      btn.disabled=false;
    };
    input.addEventListener("input",reset);
    form.elements.country?.addEventListener("input",e=>{if(e.isTrusted)reset()});
    const run=async auto=>{
      const ico=clean();
      if(!/^\d{6,8}$/.test(ico)){
        if(!auto){note.classList.add("is-error");note.textContent="IČO má 6–8 číslic."}
        return;
      }
      if(btn.disabled)return;
      const nameKey=form.elements.company_name?"company_name":"name";
      const fields=[nameKey,"address","city","zip","dic","country"];
      const before=Object.fromEntries(fields.map(k=>[k,form.elements[k]?.value||""]));
      const country=countryCode(before.country,state.locale);
      const seq=++revision;
      const current=()=>seq===revision&&form.isConnected&&clean()===ico&&form.dataset.submitting!=="true";
      const request=controller=new AbortController();
      const timeout=setTimeout(()=>request.abort(),10000);
      btn.disabled=true;note.className="ico-note";note.textContent=tx("Hľadám v registri…","Hledám v registru…");
      try{
        const res=await fetch(`/api/firma?ico=${ico}&country=${country}`,{headers:{Accept:"application/json"},signal:request.signal});
        const d=await res.json().catch(()=>null);
        if(!current())return;
        if(!res.ok||!d?.name||!["CZ","SK"].includes(d.country)||d.ico&&String(d.ico).padStart(8,"0")!==ico.padStart(8,"0")){
          note.classList.add("is-error");
          note.textContent=res.status===404?tx("Firmu s týmto IČO sme nenašli.","Firmu s tímto IČO jsme nenašli."):tx("Register neodpovedá. Vyplň údaje ručne.","Registr neodpovídá. Vyplň údaje ručně.");
          return;
        }
        const values={[nameKey]:d.name,address:d.street,city:d.city,zip:d.zip,dic:d.dic,country:d.country==="CZ"?"Česko":"Slovensko"};
        let updated=0;
        for(const [key,value] of Object.entries(values)){
          const el=form.elements[key];
          // A registry response must not overwrite edits made while it was loading.
          if(!el||!value||el.value!==before[key]||value===el.value||auto&&key!=="country"&&el.value.trim())continue;
          el.value=value;updated++;
          el.dispatchEvent(new Event("input",{bubbles:true}));
          el.dispatchEvent(new Event("change",{bubbles:true}));
        }
        note.textContent=d.dissolved?tx("Register eviduje zánik firmy. Skontroluj údaje.","Registr eviduje zánik firmy. Zkontroluj údaje.")
          :updated?tx("Doplnené z ","Doplněno z ")+(d.source==="ARES"?"ARES":"RPO")+"."
          :tx("Údaje ostali bez zmeny.","Údaje zůstaly beze změny.");
        if(d.dissolved)note.classList.add("is-error");
      }catch(error){
        if(!current())return;
        note.classList.add("is-error");
        note.textContent=tx("Nepodarilo sa spojiť s registrom. Údaje môžeš vyplniť ručne.","Nepodařilo se spojit s registrem. Údaje můžeš vyplnit ručně.");
      }finally{
        clearTimeout(timeout);
        if(seq===revision){controller=null;btn.disabled=false}
      }
    };

    btn.addEventListener("click", () => run(false));
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); run(false); } });
    input.addEventListener("change", () => {
      const nameEl = form.elements.company_name || form.elements.name;
      if (nameEl && !nameEl.value.trim()) run(true);
    });
  }
  const scanIco = () => document.querySelectorAll('input[name="ico"]:not([data-lookup])').forEach(icoLookup);
  new MutationObserver(scanIco).observe(document.body, { childList: true, subtree: true });
  scanIco();

  syncAvatar();
})();
