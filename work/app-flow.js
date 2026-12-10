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
    else renderView(({ "#faktury": "invoices", "#klienti": "clients", "#polozky": "items" })[location.hash] || "dashboard");
  };

  if (typeof updateInvoiceStatus === "function") {
    const baseStatus = updateInvoiceStatus;
    updateInvoiceStatus = async function (id, status) {
      const prev = state.invoices.find((x) => String(x.id) === String(id))?.status;
      const out = await baseStatus.apply(this, arguments);
      if (status === "paid" && prev && prev !== "paid") {
        const inv = state.invoices.find((x) => String(x.id) === String(id));
        undoToast(tx(`Faktúra ${inv?.number || ""} je uhradená.`, `Faktura ${inv?.number || ""} je uhrazená.`),
          async () => { await baseStatus(id, prev); rerender(id); });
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
        table === "invoices" ? tx(`Faktúra ${name} je zmazaná.`, `Faktura ${name} je smazaná.`) : tx(`„${name}“ je zmazané.`, `„${name}“ je smazané.`),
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

    // Živý náhľad
    if (!box || !wide()) return;
    box.classList.add("has-preview");
    const pane = document.createElement("aside");
    pane.className = "invoice-preview";
    pane.setAttribute("aria-label", tx("Náhľad faktúry", "Náhled faktury"));
    pane.innerHTML = `<p class="invoice-preview-label">${tx("Náhľad", "Náhled")}</p><div class="invoice-preview-doc"></div>`;
    box.append(pane);
    const target = $(".invoice-preview-doc", pane);
    let timer, qrTimer, lastQrKey = "";
    const draw = () => {
      let data;
      try { data = readInvoiceForm(form); } catch (e) { return; }
      const inv = { ...data, id: "preview", status: "waiting", currency: data.currency || state.currency };
      target.innerHTML = invoiceDocument(inv, data.items || []);
      const slot = $("#invoiceQr", target);
      if (slot) {
        slot.removeAttribute("id");
        const key = [inv.iban, inv.amount, inv.variable_symbol, inv.currency, inv.due_on].join("|");
        clearTimeout(qrTimer);
        qrTimer = setTimeout(async () => {
          const src = inv.iban && inv.amount > 0 ? await qrData(inv).catch(() => "") : "";
          lastQrKey = key;
          const s = $(".doc-qr", target);
          if (s) s.innerHTML = src ? `<img src="${esc(src)}" alt=""><span>${inv.qr_enabled === false ? "" : "PAY by square"}</span>` : `<span class="doc-qr-empty">${tx("QR sa zobrazí po zadaní účtu a sumy", "QR se zobrazí po zadání účtu a částky")}</span>`;
        }, key === lastQrKey ? 0 : 250);
      }
    };
    form.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(draw, 90); });
    form.addEventListener("change", () => { clearTimeout(timer); timer = setTimeout(draw, 90); });
    draw();
  }
  if (dlg) new MutationObserver(enhanceInvoiceDialog).observe(dlg, { childList: true, subtree: false });
})();
