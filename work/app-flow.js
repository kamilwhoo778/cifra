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
    const finish = (undo) => {
      if (done) return; done = true;
      clearTimeout(undoTimer); undoBox.classList.remove("show"); pending = null;
      undo ? onUndo?.() : onCommit?.();
    };
    pending = () => finish(false);
    btn.onclick = () => finish(true);
    undoBox.classList.add("show");
    undoTimer = setTimeout(() => finish(false), 6000);
  }
  let pending = null;
  const flushUndo = () => pending?.();
  window.addEventListener("pagehide", flushUndo);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && undoBox?.classList.contains("show") && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) {
      e.preventDefault(); undoBox.querySelector("button").click();
    }
  });
  const rerender = (id) => {
    const m = location.hash.match(/^#faktura\/(.+)$/);
    if (m && state.invoices.some((i) => String(i.id) === m[1])) openInvoiceDetail(m[1]);
    else renderView(({ "#faktury": "invoices", "#klienti": "clients", "#polozky": "items", "#financie": "reports", "#nastavenia": "settings" })[location.hash] || "dashboard");
  };

  if (typeof updateInvoiceStatus === "function") {
    const baseStatus = updateInvoiceStatus;
    updateInvoiceStatus = async function (id, status) {
      const prev = state.invoices.find((x) => String(x.id) === String(id))?.status;
      const out = await baseStatus.apply(this, arguments);
      if (out && status === "paid" && prev && prev !== "paid") {
        const inv = state.invoices.find((x) => String(x.id) === String(id));
        undoToast(tx(`Faktúra ${inv?.number || ""} je uhradená.`, `Faktura ${inv?.number || ""} je uhrazená.`),
          async () => {
            if (state.invoices.find(x => x.id === inv?.id)?.status !== "paid") return;
            if (await baseStatus(id, prev, true)) refreshPaymentView(id);
          });
      }
      return out;
    };
  }

  if (typeof removeRecord === "function") {
    const baseRemove = removeRecord;
    removeRecord = async function (table, id) {
      const list = state[table] || [];
      const index = list.findIndex((x) => String(x.id) === String(id));
      if (index < 0) return baseRemove.apply(this, arguments);
      const [record] = list.splice(index, 1);
      const name = record.number || record.name || "";
      if (table === "invoices" && location.hash.startsWith("#faktura/")) history.back(); else rerender();
      undoToast(
        table === "contributions" ? tx("Odvod je odstránený.", "Odvod je odstraněn.") : table === "invoices" ? tx(`Faktúra ${name} je zmazaná.`, `Faktura ${name} je smazaná.`) : tx(`„${name}“ je zmazané.`, `„${name}“ je smazané.`),
        () => { state[table].splice(Math.min(index, state[table].length), 0, record); rerender(); },
        async () => {
          state[table].splice(Math.min(index, state[table].length), 0, record); // jadro si záznam samo odstráni a zosynchronizuje
          const confirmBefore = window.confirm;
          window.confirm = () => true;
          const view = renderView;
          renderView = () => {}; // jadro by po zmazaní prepnulo obrazovku; používateľ medzitým mohol odísť inam
          try { await baseRemove(table, id); } finally { window.confirm = confirmBefore; renderView = view; rerender(); }
        });
    };
  }

  /* ---------- Živý náhľad a rozpísaná faktúra ---------- */
  const draftKey = () => localKey("invoice-draft");
  function snapshot(form) {
    const fields = {};
    [...form.elements].forEach((e) => { if (e.name && !e.closest("[data-line]") && e.type !== "file") fields[e.name] = e.type === "checkbox" ? e.checked : e.value; });
    const lines = $$("[data-line]", form).map((row) => Object.fromEntries($$("[name]", row).map((e) => [e.name, e.value])));
    return { at: Date.now(), fields, lines };
  }
  function restore(form, d) {
    const add = $("#addLine", form);
    while ($$("[data-line]", form).length < d.lines.length && add) add.click();
    $$("[data-line]", form).forEach((row, i) => Object.entries(d.lines[i] || {}).forEach(([n, v]) => { const e = $(`[name="${n}"]`, row); if (e) e.value = v; }));
    Object.entries(d.fields).forEach(([n, v]) => { const e = form.elements[n]; if (!e || e instanceof RadioNodeList) return; e.type === "checkbox" ? (e.checked = v) : (e.value = v); });
    $$("input, select", form).forEach((e) => e.dispatchEvent(new Event("input", { bubbles: true })));
  }

  function enhanceInvoiceDialog() {
    const form = document.getElementById("invoiceForm");
    if (!form || form.dataset.flow) return;
    form.dataset.flow = "1";
    const isNew = !form.dataset.editId;
    const box = form.closest(".dialog");

    // Rozpísaná faktúra
    if (isNew) {
      let draft = null;
      try { draft = JSON.parse(localStorage.getItem(draftKey()) || "null"); } catch {}
      if (draft && Date.now() - draft.at < 7 * 864e5 && (draft.fields.customer || draft.lines.some((l) => l.description))) {
        const bar = document.createElement("div");
        bar.className = "draft-bar";
        bar.innerHTML = `<span>${tx("Máš rozpísanú faktúru", "Máš rozepsanou fakturu")}${draft.fields.customer ? ` · ${esc(draft.fields.customer)}` : ""}</span><button type="button" class="btn btn-light btn-small" data-draft-restore>${tx("Obnoviť", "Obnovit")}</button><button type="button" class="text-button" data-draft-drop>${tx("Zahodiť", "Zahodit")}</button>`;
        $(".form-body", form)?.prepend(bar);
        $("[data-draft-restore]", bar).onclick = () => { restore(form, draft); bar.remove(); };
        $("[data-draft-drop]", bar).onclick = () => { localStorage.removeItem(draftKey()); bar.remove(); };
      }
      let t;
      form.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => localStorage.setItem(draftKey(), JSON.stringify(snapshot(form))), 400); });
      form.addEventListener("submit", () => { clearTimeout(t); setTimeout(() => { if (!document.getElementById("invoiceForm")) localStorage.removeItem(draftKey()); }, 1500); });
    }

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
      const inv = { ...data, id: "preview", status: "waiting", currency: data.currency || domesticCurrency() };
      const regions = [".doc-title", ".doc-dates", ".doc-parties", ".doc-items", ".doc-grand", ".doc-pay-info", ".doc-note"];
      const before = regions.map(sel => $(sel,target)?.textContent);
      const oldHeight = $(".doc-items", target)?.offsetHeight;
      target.innerHTML = invoiceDocument(inv, data.items || []);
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
      const key = JSON.stringify([inv.iban, inv.amount, inv.variable_symbol, inv.currency, inv.due_on, inv.number, inv.customer, inv.account_country]);
      const showQr = src => {
        if (src) {
          const img = new Image();
          img.src = src;
          img.alt = "";
          slot.prepend(img);
        } else {
          slot.innerHTML = `<span class="doc-qr-empty">${tx("Skontroluj účet a sumu pre QR platbu", "Zkontroluj účet a částku pro QR platbu")}</span>`;
        }
      };
      if (cachedKey === key && cachedSrc) return showQr(cachedSrc);
      if (!inv.iban || !(inv.amount > 0)) return showQr("");
      qrTimer = setTimeout(async () => {
        const src = await qrData(inv).catch(() => "");
        if (version !== qrVersion || !slot.isConnected) return;
        cachedKey = key;
        cachedSrc = src;
        showQr(src);
      }, 220);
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
