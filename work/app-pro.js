/* ---------- Profi vrstva: menej šumu, jasná hierarchia, rovnaké správanie na počítači aj mobile ---------- */
(() => {
  const cz = () => state.locale === "CZ";
  const tx = (sk, cs) => (cz() ? cs : sk);
  const dueOf = (i) => String(i.due_on || i.due || "");
  const isLate = (i) => i.status === "late" || (i.status !== "paid" && dueOf(i) && dueOf(i) < today());
  const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
  /* Súčet po menách: len nenulové meny, preferovaná prvá. */
  const sum = (list) => {
    const t = {};
    list.forEach((i) => { const c = i.currency === "CZK" ? "CZK" : "EUR"; t[c] = (t[c] || 0) + Number(i.amount || 0); });
    const order = [state.currency, state.currency === "CZK" ? "EUR" : "CZK"].filter((c) => t[c]);
    return order.length ? order.map((c) => money(t[c], c)).join(" · ") : money(0, state.currency);
  };
  const invoicesWord = (n) => cz() ? plural(n, "faktura", "faktury", "faktur") : plural(n, "faktúra", "faktúry", "faktúr");

  /* Rovnaký avatar v hornej lište aj v bočnom paneli (iniciály firmy). */
  function syncAvatar() {
    const p = profileData(), email = state.session?.user?.email || p.email || "";
    const name = p.company_name || email.split("@")[0] || "Načas";
    const ini = name.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();
    $$(".app .avatar").forEach((a) => { if (a.textContent !== ini) a.textContent = ini; });
  }

  /* Jazyk a mena patria do menu profilu, nie do hlavnej lišty. */
  function injectPrefs(menu) {
    if (!menu || menu.querySelector(".pm-prefs")) return;
    const seg = (label, attr, opts, cur) => `<div class="pm-row"><span>${label}</span><div class="pm-seg">${opts.map(([v, t]) => `<button type="button" data-pm-${attr}="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</div></div>`;
    const box = document.createElement("div");
    box.className = "pm-prefs";
    box.innerHTML = seg(tx("Jazyk", "Jazyk"), "lang", [["SK", "Slovenčina"], ["CZ", "Čeština"]], state.locale) + seg(tx("Mena", "Měna"), "cur", [["EUR", "€ EUR"], ["CZK", "Kč CZK"]], state.currency);
    (menu.querySelector(".profile-menu-head") || menu.firstElementChild)?.after(box);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      e.stopPropagation();
      const target = b.dataset.pmLang ? $(`.prefs [data-language="${b.dataset.pmLang}"]`) : $(`.prefs [data-currency="${b.dataset.pmCur}"]`);
      target?.click();
      setTimeout(() => {
        box.querySelectorAll("[data-pm-lang]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.pmLang === state.locale)));
        box.querySelectorAll("[data-pm-cur]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.pmCur === state.currency)));
        syncAvatar();
      }, 60);
    });
  }
  const actionsBar = $(".app .top-actions");
  if (actionsBar) new MutationObserver(() => injectPrefs($("[data-profile-menu]"))).observe(actionsBar, { childList: true });

  /* Faktúra po splatnosti sa ukáže ako po splatnosti, aj keď ju nikto ručne neprepol. */
  const baseRows = invoiceRows;
  invoiceRows = function (list) {
    return baseRows.call(this, (list || []).map((i) => (i.status !== "paid" && isLate(i) ? { ...i, status: "late" } : i)));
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
    wrap.innerHTML = `<button type="button" class="btn btn-light btn-small export-toggle" aria-haspopup="menu" aria-expanded="false">${tx("Exportovať", "Exportovat")}<svg viewBox="0 0 256 256" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z"/></svg></button><div class="export-pop" role="menu" hidden></div>`;
    btns[0].before(wrap);
    const pop = $(".export-pop", wrap), toggle = $(".export-toggle", wrap);
    btns.forEach((b) => { b.className = "export-item"; b.setAttribute("role", "menuitem"); b.lastChild && (b.lastChild.textContent = b.textContent.trim() === "CSV" ? " CSV" : " Excel (.xlsx)"); pop.append(b); });
    const close = () => { pop.hidden = true; toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; toggle.setAttribute("aria-expanded", String(!pop.hidden)); });
    pop.addEventListener("click", () => setTimeout(close, 0));
    document.addEventListener("click", (e) => { if (!e.target.closest(".export-menu")) close(); });
  }

  /* Prehľad: jedno hlavné číslo (koľko ti dlhujú), vedľa po splatnosti a uhradené tento mesiac. */
  function dashboardSummary(page) {
    const old = $(".overview-summary", page);
    $(".overview-finance-link", page)?.remove();
    $(".overview-details", page)?.remove();
    $(".invoice-panel .panel-head p", page)?.remove();
    const all = state.invoices || [];
    if (!all.length) { old?.remove(); $(".pro-summary", page)?.remove(); return; }
    const open = all.filter((i) => i.status !== "paid"), late = open.filter(isLate);
    const month = today().slice(0, 7);
    const paid = all.filter((i) => i.status === "paid" && String(i.paid_on || i.paid_at || i.issued_on || i.issued || "").slice(0, 7) === month);
    const html = `<section class="pro-summary" aria-label="${tx("Stav platieb", "Stav plateb")}">
      <button type="button" class="pro-hero" data-pro-filter="waiting">
        <span class="pro-label">${tx("Čaká na úhradu", "Čeká na úhradu")}</span>
        <strong class="pro-big">${esc(sum(open))}</strong>
        <span class="pro-sub">${open.length ? invoicesWord(open.length) : tx("Všetko je uhradené", "Vše je uhrazeno")}</span>
      </button>
      <div class="pro-side">
        <button type="button" class="pro-stat${late.length ? " is-late" : ""}" data-pro-filter="late"><span>${tx("Po splatnosti", "Po splatnosti")}</span><strong>${esc(sum(late))}</strong><small>${late.length ? invoicesWord(late.length) : tx("Nič po splatnosti", "Nic po splatnosti")}</small></button>
        <button type="button" class="pro-stat" data-pro-filter="paid"><span>${tx("Uhradené tento mesiac", "Uhrazeno tento měsíc")}</span><strong>${esc(sum(paid))}</strong><small>${paid.length ? invoicesWord(paid.length) : "—"}</small></button>
      </div>
    </section>`;
    $(".pro-summary", page)?.remove();
    if (old) { old.insertAdjacentHTML("afterend", html); old.remove(); }
    else $(".page-intro", page)?.insertAdjacentHTML("afterend", html);
    $$("[data-pro-filter]", page).forEach((b) => b.addEventListener("click", () => {
      const key = b.dataset.proFilter;
      renderView("invoices");
      setTimeout(() => {
        const idx = { waiting: 1, late: 2, paid: 3 }[key];
        $$(".status-filter button")[idx]?.click();
      }, 30);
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
  }

  /* Stará lokalizácia prepisovala nadpis detailu faktúry na „Prehľad“ a počet faktúr na výplňový text. */
  const baseSync = syncRuntimeCopyV4;
  syncRuntimeCopyV4 = function () {
    const page = $(".page"), intro = page && $(".page-intro", page);
    const keep = intro?.classList.contains("detail-intro") ? [$("h1", intro)?.innerHTML, $("p", intro)?.innerHTML] : null;
    const out = baseSync.apply(this, arguments);
    if (keep) { const h = $("h1", intro), p = $("p", intro); if (h && keep[0] != null) h.innerHTML = keep[0]; if (p && keep[1] != null) p.innerHTML = keep[1]; }
    else if (page && $(".app-data-panel .invoice-table", page) && $(".status-filter", page)) { const n = $(".app-data-panel .panel-head > div:first-child p", page)?.textContent?.trim(); const ip = $(".page-intro p", page); if (n && ip) ip.textContent = n; }
    return out;
  };

  const proRender = renderView;
  renderView = function (kind) {
    const out = proRender.apply(this, arguments);
    const page = $(".page");
    if (page) {
      if (kind === "dashboard") dashboardSummary(page);
      if (kind === "invoices") invoicesPage(page);
    }
    syncAvatar();
    return out;
  };

  /* Odberateľ: výber zo zoznamu klientov s hľadaním namiesto holého poľa. */
  function enhanceCustomer(form) {
    const input = form.elements.customer;
    if (!input || input.dataset.pro) return;
    input.dataset.pro = "1";
    input.removeAttribute("list");
    const pop = document.createElement("div");
    pop.className = "cust-pop";
    pop.setAttribute("role", "listbox");
    pop.hidden = true;
    input.parentElement.classList.add("cust-field");
    input.after(pop);
    const clients = () => (state.clients || []).filter((c) => c.name);
    const render = () => {
      const q = input.value.trim().toLowerCase();
      const list = clients().filter((c) => !q || String(c.name).toLowerCase().includes(q) || String(c.ico || "").includes(q)).slice(0, 6);
      const exact = clients().some((c) => String(c.name).toLowerCase() === q);
      pop.innerHTML = list.map((c) => `<button type="button" role="option" data-pick="${esc(c.name)}"><strong>${esc(c.name)}</strong>${c.ico || c.email ? `<small>${esc([c.ico ? (cz() ? "IČO " : "IČO ") + c.ico : "", c.email || ""].filter(Boolean).join(" · "))}</small>` : ""}</button>`).join("")
        + (q && !exact ? `<div class="cust-new">${tx("Nový odberateľ", "Nový odběratel")}: <strong>${esc(input.value.trim())}</strong><small>${tx("Uloží sa so faktúrou", "Uloží se s fakturou")}</small></div>` : "");
      pop.hidden = !pop.innerHTML || exact;
    };
    input.addEventListener("focus", render);
    input.addEventListener("input", render);
    input.addEventListener("blur", () => setTimeout(() => { pop.hidden = true; }, 120));
    input.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { e.stopPropagation(); pop.hidden = true; } });
    pop.addEventListener("mousedown", (e) => e.preventDefault());
    pop.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pick]");
      if (!b) return;
      input.value = b.dataset.pick;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      pop.hidden = true;
      (form.elements.customer_email?.value ? form.elements.due : form.elements.customer_email)?.focus();
    });
  }
  if (typeof dialog !== "undefined" && dialog) {
    new MutationObserver(() => { const f = $("#invoiceForm"); if (f) enhanceCustomer(f); }).observe(dialog, { childList: true, subtree: true });
  }

  /* Riadok s firmou v bočnom paneli otvára to isté menu účtu. */
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.(".app .user-row");
    if (!row || e.target.closest("button, a")) return;
    e.stopPropagation();
    $("[data-profile]")?.click();
  });

  syncAvatar();
})();
