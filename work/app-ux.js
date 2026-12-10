/* Načas · ovládanie ako v prvotriednych appkách.
   - Každá obrazovka má vlastnú adresu (#faktury, #klienti, #faktura/<id>), Späť/Dopredu v prehliadači fungujú, obnovenie stránky ťa nechá tam, kde si bol.
   - Ctrl/⌘+K otvorí hľadanie a príkazy (faktúry, klienti, akcie). N = nová faktúra, / = hľadať.
   - Klient je prepojený so svojimi faktúrami, celý riadok faktúry otvorí detail.
   Beží vnútri uzavretého bloku jadra (build ho vloží), takže vidí state, renderView, openDialog… */
(() => {
  if (typeof renderView !== "function" || typeof state === "undefined") return;
  const isCz = () => state.locale === "CZ";
  const tx = (sk, cs) => (isCz() ? cs : sk);
  const ROUTES = { dashboard: "prehlad", invoices: "faktury", clients: "klienti", items: "polozky", reports: "financie", settings: "nastavenia" };
  const KINDS = Object.fromEntries(Object.entries(ROUTES).map(([k, v]) => [v, k]));
  const appVisible = () => app && !app.classList.contains("hidden");
  const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  const dialogOpen = () => document.getElementById("dialog")?.classList.contains("open");
  const norm = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  /* ---------- Adresy obrazoviek ---------- */
  let fromPop = false;
  let shown = ""; // adresa obrazovky, ktorá je práve vykreslená
  let bootHash = location.hash;
  const setHash = (hash) => {
    if (fromPop || bootHash || !appVisible() || location.protocol === "file:") return;
    if (location.hash === "#" + hash) return;
    history.pushState({ nacasView: hash }, "", location.pathname + location.search + "#" + hash);
  };
  const viewRender = renderView;
  renderView = function (kind) {
    const out = viewRender.apply(this, arguments);
    if (ROUTES[kind]) { if (shown && shown !== "#" + ROUTES[kind]) window.scrollTo(0, 0); setHash(ROUTES[kind]); shown = "#" + ROUTES[kind]; }
    afterRender(kind);
    return out;
  };
  if (typeof openInvoiceDetail === "function") {
    const baseDetail = openInvoiceDetail;
    openInvoiceDetail = async function (id) {
      setHash("faktura/" + id); shown = "#faktura/" + id;
      const out = await baseDetail.apply(this, arguments);
      afterRender("detail");
      return out;
    };
  }
  function applyHash(hash = location.hash) {
    const h = decodeURIComponent(hash.slice(1));
    if (!h || !appVisible()) return false;
    const m = h.match(/^faktura\/(.+)$/);
    fromPop = true;
    try {
      if (m && state.invoices.some((i) => String(i.id) === m[1])) openInvoiceDetail(m[1]);
      else if (KINDS[h]) renderView(KINDS[h]);
      else return false;
    } finally { fromPop = false; }
    return true;
  }
  // Späť pri otvorenom dialógu iba zatvorí dialóg (rieši jadro), inak prepne obrazovku.
  // Zatvorenie dialógu tiež volá Späť: vtedy sa adresa nemení a obrazovku znova nevykresľujeme (inak by stránka skočila hore).
  window.addEventListener("popstate", () => { if (!dialogOpen() && location.hash !== shown) applyHash(); }, true);
  if (typeof loadData === "function") {
    const baseLoad = loadData;
    loadData = async function () {
      const out = await baseLoad.apply(this, arguments);
      if (bootHash) { const h = bootHash; bootHash = ""; if (applyHash(h)) history.replaceState(null, "", location.pathname + location.search + h); }
      return out;
    };
  }

  /* ---------- Po každom vykreslení: prepojenia ---------- */
  function afterRender(kind) {
    const page = $(".app .page");
    if (!page) return;
    if (kind === "invoices") {
      const hint = $(".app-data-panel .panel-head p", page);
      const n = state.invoices.length;
      if (hint) hint.textContent = isCz()
        ? `${n} ${n === 1 ? "faktura" : n >= 2 && n <= 4 ? "faktury" : "faktur"}`
        : `${n} ${n === 1 ? "faktúra" : n >= 2 && n <= 4 ? "faktúry" : "faktúr"}`;
      $$(".invoice-table tbody tr", page).forEach((tr) => {
        const open = $("[data-open-invoice]", tr);
        if (!open || tr.dataset.rowLink) return;
        tr.dataset.rowLink = "1";
        tr.classList.add("is-link");
        tr.addEventListener("click", (e) => { if (!e.target.closest("button, a, input, label")) open.click(); });
      });
      if (pendingFilter != null) {
        const search = $("#invoiceSearch", page);
        if (search) { search.value = pendingFilter; search.dispatchEvent(new Event("input", { bubbles: true })); }
        pendingFilter = null;
      }
    }
    if (kind === "clients") enhanceClients(page);
  }

  const clientInvoices = (client) => state.invoices.filter((i) =>
    (i.client_id && String(i.client_id) === String(client.id)) || (!i.client_id && norm(i.customer) === norm(client.name)));
  const isLate = (i) => i.status !== "paid" && (i.status === "late" || (i.due_on && i.due_on < today()));

  function enhanceClients(page) {
    $$(".client-row", page).forEach((row) => {
      const id = $("[data-edit-client]", row)?.dataset.editClient;
      const client = state.clients.find((c) => String(c.id) === String(id));
      if (!client || $(".client-stats", row)) return;
      const inv = clientInvoices(client);
      const open = inv.filter((i) => i.status !== "paid");
      const late = inv.filter(isLate).length;
      const cur = inv[0]?.currency || state.currency || "EUR";
      const parts = inv.length
        ? [`${inv.length} ${tx(inv.length === 1 ? "faktúra" : inv.length <= 4 ? "faktúry" : "faktúr", inv.length === 1 ? "faktura" : inv.length <= 4 ? "faktury" : "faktur")}`,
           open.length ? `${tx("neuhradené", "neuhrazeno")} ${money(open.reduce((s, i) => s + Number(i.amount || 0), 0), cur)}` : tx("všetko uhradené", "vše uhrazeno"),
           late ? `<b class="is-late">${late} ${tx("po splatnosti", "po splatnosti")}</b>` : ""].filter(Boolean)
        : [tx("Zatiaľ bez faktúr", "Zatím bez faktur")];
      $(".client-row-main", row)?.insertAdjacentHTML("beforeend", `<p class="client-stats">${parts.join(" · ")}</p>`);
      const actions = $(".client-row-actions", row);
      if (!actions) return;
      const newBtn = document.createElement("button");
      newBtn.className = "btn btn-primary btn-small";
      newBtn.type = "button";
      newBtn.textContent = tx("Nová faktúra", "Nová faktura");
      newBtn.onclick = () => newInvoiceFor(client);
      actions.prepend(newBtn);
      if (inv.length) {
        const listBtn = document.createElement("button");
        listBtn.className = "btn btn-light btn-small";
        listBtn.type = "button";
        listBtn.textContent = tx("Faktúry", "Faktury");
        listBtn.onclick = () => showInvoicesFor(client.name);
        newBtn.after(listBtn);
      }
    });
  }

  let pendingFilter = null;
  function showInvoicesFor(name) { pendingFilter = name; renderView("invoices"); }
  async function newInvoiceFor(client) {
    await openDialog();
    const f = document.getElementById("invoiceForm");
    if (!f || !client) return;
    f.elements.customer.value = client.name;
    f.elements.customer.dispatchEvent(new Event("input", { bubbles: true }));
    f.elements.customer.dispatchEvent(new Event("change", { bubbles: true }));
    (f.elements.description || f.elements.due)?.focus();
  }

  /* ---------- Hľadanie a príkazy (Ctrl/⌘+K) ---------- */
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  let palette, input, list, items = [], active = 0, lastFocus = null;
  function actions() {
    return [
      { group: tx("Akcie", "Akce"), label: tx("Nová faktúra", "Nová faktura"), hint: "N", run: () => openDialog() },
      { group: tx("Akcie", "Akce"), label: tx("Nový klient", "Nový odběratel"), run: () => openRecordDialog("clients") },
      { group: tx("Akcie", "Akce"), label: tx("Nová položka", "Nová položka"), run: () => openRecordDialog("items") },
      ...Object.keys(ROUTES).map((k) => ({ group: tx("Prejsť na", "Přejít na"), label: navLabel(k), run: () => renderView(k) })),
    ];
  }
  function navLabel(kind) {
    const btn = $(`.sidebar [data-nav="${kind}"]`);
    return (btn?.textContent || kind).replace(/\d+/g, "").trim();
  }
  function results(q) {
    const nq = norm(q).trim();
    const acts = actions().filter((a) => !nq || norm(a.label).includes(nq));
    if (!nq) return [...state.invoices.slice(0, 5).map(invoiceItem), ...acts];
    const inv = state.invoices.filter((i) => norm([i.number, i.customer, i.variable_symbol].join(" ")).includes(nq)).slice(0, 6).map(invoiceItem);
    const cl = state.clients.filter((c) => norm([c.name, c.email, c.ico].join(" ")).includes(nq)).slice(0, 5).map((c) => ({
      group: tx("Klienti", "Odběratelé"), label: c.name, meta: [c.email, c.ico && "IČO " + c.ico].filter(Boolean).join(" · "),
      run: () => (clientInvoices(c).length ? showInvoicesFor(c.name) : newInvoiceFor(c)),
    }));
    return [...inv, ...cl, ...acts];
  }
  function invoiceItem(i) {
    const st = i.status === "paid" ? tx("Uhradená", "Uhrazená") : isLate(i) ? tx("Po splatnosti", "Po splatnosti") : tx("Čaká", "Čeká");
    return { group: tx("Faktúry", "Faktury"), label: `${i.number} · ${i.customer || ""}`, meta: `${money(i.amount, i.currency)} · ${st}`, late: isLate(i), run: () => openInvoiceDetail(i.id) };
  }
  function draw() {
    items = results(input.value);
    active = Math.min(active, Math.max(items.length - 1, 0));
    let group = "";
    list.innerHTML = items.length ? items.map((it, n) => {
      const head = it.group !== group ? `<li class="cmdk-group" role="presentation">${esc(group = it.group)}</li>` : "";
      return `${head}<li role="option" id="cmdk-${n}" class="cmdk-item${n === active ? " is-active" : ""}" aria-selected="${n === active}" data-n="${n}"><span>${esc(it.label)}</span>${it.meta ? `<small class="${it.late ? "is-late" : ""}">${esc(it.meta)}</small>` : ""}${it.hint ? `<kbd>${it.hint}</kbd>` : ""}</li>`;
    }).join("") : `<li class="cmdk-empty">${tx("Nič sa nenašlo.", "Nic nenalezeno.")}</li>`;
    input.setAttribute("aria-activedescendant", items.length ? "cmdk-" + active : "");
    $(".cmdk-item.is-active", list)?.scrollIntoView({ block: "nearest" });
  }
  function build() {
    palette = document.createElement("div");
    palette.className = "cmdk";
    palette.hidden = true;
    palette.innerHTML = `<div class="cmdk-panel" role="dialog" aria-modal="true" aria-label="${tx("Hľadať", "Hledat")}">
      <input class="cmdk-input" type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" autocomplete="off" spellcheck="false">
      <ul class="cmdk-list" id="cmdk-list" role="listbox"></ul>
      <footer class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> ${tx("výber", "výběr")}</span><span><kbd>Enter</kbd> ${tx("otvoriť", "otevřít")}</span><span><kbd>Esc</kbd> ${tx("zavrieť", "zavřít")}</span></footer></div>`;
    document.body.append(palette);
    input = $(".cmdk-input", palette);
    list = $(".cmdk-list", palette);
    input.addEventListener("input", () => { active = 0; draw(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % Math.max(items.length, 1); draw(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % Math.max(items.length, 1); draw(); }
      else if (e.key === "Enter") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
      else if (e.key === "Tab") e.preventDefault();
    });
    list.addEventListener("mousemove", (e) => { const li = e.target.closest(".cmdk-item"); if (li && +li.dataset.n !== active) { active = +li.dataset.n; draw(); } });
    list.addEventListener("click", (e) => { const li = e.target.closest(".cmdk-item"); if (li) choose(+li.dataset.n); });
    palette.addEventListener("mousedown", (e) => { if (e.target === palette) closePalette(); });
  }
  function openPalette(q = "") {
    if (!appVisible()) return;
    if (!palette) build();
    lastFocus = document.activeElement;
    input.placeholder = tx("Hľadaj faktúru, klienta alebo akciu…", "Hledej fakturu, odběratele nebo akci…");
    input.value = q; active = 0; draw();
    palette.hidden = false;
    document.documentElement.classList.add("cmdk-open");
    requestAnimationFrame(() => input.focus());
  }
  function closePalette({ restore = true } = {}) {
    if (!palette || palette.hidden) return;
    palette.hidden = true;
    document.documentElement.classList.remove("cmdk-open");
    if (restore) lastFocus?.focus?.();
  }
  function choose(n) {
    const it = items[n];
    if (!it) return;
    closePalette({ restore: false });
    it.run();
  }

  document.addEventListener("keydown", (e) => {
    if (!appVisible()) return;
    const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); palette && !palette.hidden ? closePalette() : openPalette(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || dialogOpen() || (palette && !palette.hidden)) return;
    if (k === "/") { e.preventDefault(); openPalette(); }
    else if (k === "n") { e.preventDefault(); openDialog(); }
  });

  /* Tlačidlo hľadania v hlavičke: na desktope s nápovedou skratky, na mobile ikona. */
  function searchButton() {
    const bar = $(".app .topbar");
    if (!bar || $(".topbar-search", bar)) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "topbar-search";
    b.setAttribute("aria-label", tx("Hľadať (Ctrl+K)", "Hledat (Ctrl+K)"));
    b.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>${tx("Hľadať", "Hledat")}</span><kbd>${isMac ? "⌘" : "Ctrl"} K</kbd>`;
    b.onclick = () => openPalette();
    place(b);
  }
  // Mobil: lupa patrí k ostatným ikonám vpravo. Počítač: široké pole hneď za logom.
  const narrow = matchMedia("(max-width: 639px)");
  function place(b = $(".app .topbar .topbar-search")) {
    const bar = $(".app .topbar");
    if (!bar || !b) return;
    const actions = $(".top-actions", bar), logo = $(".topbar-logo", bar);
    if (narrow.matches && actions) actions.prepend(b);
    else if (logo) logo.after(b); else bar.prepend(b);
  }
  narrow.addEventListener?.("change", () => place());
  const boot = () => { searchButton(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("load", boot);
})();
