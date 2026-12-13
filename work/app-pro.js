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
    if (order.length) return order.map((c) => money(t[c], c)).join(" · ");
    const used = (state.invoices || []).map((i) => (i.currency === "CZK" ? "CZK" : "EUR"));
    const main = used.length ? (used.filter((c) => c === "CZK").length > used.length / 2 ? "CZK" : "EUR") : state.currency;
    return money(0, main);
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
    return baseRows.call(this, (list || []).map((i) => (i.status === "waiting" && isLate(i) ? { ...i, status: "late" } : i)));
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
    const all = (state.invoices || []).filter(i => i.status !== "draft");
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
        <button type="button" class="pro-stat" data-pro-filter="paid"><span>${tx("Uhradené tento mesiac", "Uhrazeno tento měsíc")}</span><strong>${esc(sum(paid))}</strong><small>${paid.length ? invoicesWord(paid.length) : tx("Zatiaľ nič", "Zatím nic")}</small></button>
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

  /* Klienti, Položky, Financie: počet v úvode, tichšie mazanie, vecné prázdne stavy. */
  function listPages(page) {
    const cz = state.locale === "CZ";
    const dir = $(".client-directory", page);
    if (dir) {
      const n = dir.querySelectorAll(".client-row").length, ip = $(".page-intro p", page);
      if (n && ip) ip.textContent = cz ? plural(n, "odběratel", "odběratelé", "odběratelů") : plural(n, "klient", "klienti", "klientov");
      dir.querySelectorAll(".client-row-actions [data-delete]").forEach((b) => {
        if (b.dataset.pro) return;
        b.dataset.pro = "1";
        const label = b.textContent.trim();
        b.setAttribute("aria-label", label); b.title = label;
        b.classList.add("pro-icon-btn");
        [...b.childNodes].forEach((node) => { if (node.nodeType === 3) node.textContent = ""; });
      });
    }
    page.querySelectorAll(".data-empty").forEach((el) => {
      if (el.dataset.pro || el.closest("table") || el.querySelector(".invoice-empty")) return;
      const items = !dir && /polo/i.test(el.textContent);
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
    const name = String(inv.customer || "").trim();
    if (!name) return null;
    const key = name.toLocaleLowerCase();
    const hit = (state.clients || []).find((c) => String(c.name || "").trim().toLocaleLowerCase() === key);
    if (hit) return hit;
    const payload = { name, email: inv.customer_email || null };
    let item = { id: uuid(), ...payload, created_at: new Date().toISOString() };
    try {
      if (state.session && supabaseClient && navigator.onLine) { const saved = await saveRemote("clients", payload, null); if (saved) item = { ...item, ...saved }; }
      else if (state.session) queueMutation({ table: "clients", id: item.id, kind: "upsert", mode: "upsert", payload });
    } catch (e) { console.error("auto client", e); return null; }
    upsertLocal("clients", item);
    state.clients = [item, ...(state.clients || []).filter((c) => String(c.id) !== String(item.id))];
    return item;
  }
  const baseSaveInvoice = saveInvoice;
  saveInvoice = async function (inv, id = null) {
    const duplicate = state.invoices.some((x) => String(x.number).trim() === String(inv.number).trim() && String(x.id) !== String(id));
    if (!duplicate && !inv.client_id) { const c = await ensureClient(inv); if (c) inv.client_id = c.id; }
    const out = await baseSaveInvoice.apply(this, [inv, id]);
    if (duplicate || $("#invoiceForm")) return out;
    const saved = id ? state.invoices.find((x) => String(x.id) === String(id)) : state.invoices.find((x) => String(x.number).trim() === String(inv.number).trim());
    // Zatvorenie okna robí history.back(); detail otvoríme až po ňom, inak by ho späť prepísal predchádzajúci pohľad.
    await new Promise((r) => { let done = false; const fin = () => { if (done) return; done = true; removeEventListener("popstate", fin); setTimeout(r, 0); }; addEventListener("popstate", fin); setTimeout(fin, 400); });
    if (saved) {
      await openInvoiceDetail(saved.id);
      notify(cz() ? `Faktura ${saved.number} je uložená.` : `Faktúra ${saved.number} je uložená.`);
    }
    return out;
  };

  const proRender = renderView;
  renderView = function (kind) {
    const out = proRender.apply(this, arguments);
    const page = $(".page");
    if (page) {
      if (kind === "dashboard") { dashboardSummary(page); renderInsights(page); }
      if (kind === "invoices") invoicesPage(page);
      listPages(page);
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

  /* IČO → doplnenie firmy z ARES (CZ) / registra právnických osôb (SK) cez /api/firma. */
  function icoLookup(input) {
    if (input.dataset.lookup) return;
    const form = input.form;
    if (!form || !(form.elements.company_name || form.elements.name)) return;
    input.dataset.lookup = "1";
    const cz = () => state.locale === "CZ";
    const label = input.closest("label") || input.parentElement;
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
    label.after(note);
    const set = (name, value) => {
      const el = form.elements[name];
      if (!el || !value || el.value === value) return;
      el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    let busy = false;
    const run = async (auto) => {
      const ico = input.value.replace(/\s/g, "");
      if (!/^\d{6,8}$/.test(ico)) { if (!auto) note.textContent = cz() ? "IČO má 6–8 číslic." : "IČO má 6–8 číslic."; return; }
      if (busy) return;
      busy = true; btn.disabled = true; note.className = "ico-note"; note.textContent = cz() ? "Hledám v registru…" : "Hľadám v registri…";
      try {
        const country = /^(cz|česk|cesk)/i.test(form.elements.country?.value || "") ? "CZ" : /^(sk|slov)/i.test(form.elements.country?.value || "") ? "SK" : state.locale;
        const res = await fetch(`/api/firma?ico=${ico}&country=${country}`, { headers: { Accept: "application/json" } });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          note.classList.add("is-error");
          note.textContent = res.status === 404 ? (cz() ? "Firmu s tímto IČO jsme v registru nenašli." : "Firmu s týmto IČO sme v registri nenašli.")
            : (cz() ? "Registr teď neodpovídá, vyplň údaje ručně." : "Register teraz neodpovedá, vyplň údaje ručne.");
          return;
        }
        set(form.elements.company_name ? "company_name" : "name", d.name);
        set("address", d.street); set("city", d.city); set("zip", d.zip); set("dic", d.dic);
        set("country", d.country === "CZ" ? "Česko" : "Slovensko");
        note.textContent = (cz() ? "Doplněno z " : "Doplnené z ") + (d.source === "ARES" ? "ARES" : (cz() ? "registru právnických osob SR" : "registra právnických osôb")) + (d.dissolved ? (cz() ? " · firma je zaniklá" : " · firma zanikla") : "");
        if (d.dissolved) note.classList.add("is-error");
      } catch (e) {
        note.classList.add("is-error");
        note.textContent = cz() ? "Nepodařilo se spojit s registrem." : "Nepodarilo sa spojiť s registrom.";
      } finally { busy = false; btn.disabled = false; }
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
