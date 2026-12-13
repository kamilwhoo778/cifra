const invoiceLogoUI = {};
/* Načas · faktúra ako dokument. Jeden návrh pre náhľad v appke, verejný odkaz aj PDF.
   Pravidlá: čierny text, jedno písmo, tenké deliace čiary, žiadne stavové štítky ani ozdoby.
   Na dokumente je iba to, čo potrebuje klient a zákon: kto, komu, kedy, za čo, koľko a ako zaplatiť.
   Beží vnútri uzavretého bloku jadra (build ho vloží), preto vidí profileData, invoiceMoney, qrMatrix… */
(() => {
  if (typeof invoiceDocument !== "function" || typeof downloadInvoicePdf !== "function") return;

  const L10N = {
    SK: { invoice: "Faktúra", supplier: "Dodávateľ", customer: "Odberateľ", issued: "Dátum vystavenia", delivered: "Dátum dodania", due: "Dátum splatnosti", vs: "Variabilný symbol",
      description: "Popis", quantity: "Množstvo", unitPrice: "Jedn. cena", lineTotal: "Spolu", subtotal: "Základ dane", subtotalNoVat: "Spolu", vat: "DPH", total: "Spolu na úhradu",
      payment: "Platba prevodom", iban: "IBAN", account: "Číslo účtu", amount: "Suma", scan: "Naskenuj v bankovej aplikácii", note: "Poznámka",
      noVat: "Dodávateľ nie je platiteľom DPH.", noItems: "Bez položiek", page: "Strana", ico: "IČO", dic: "DIČ", icdph: "IČ DPH" },
    CZ: { invoice: "Faktura", supplier: "Dodavatel", customer: "Odběratel", issued: "Datum vystavení", delivered: "Datum zdan. plnění", due: "Datum splatnosti", vs: "Variabilní symbol",
      description: "Popis", quantity: "Množství", unitPrice: "Cena/jedn.", lineTotal: "Celkem", subtotal: "Základ daně", subtotalNoVat: "Celkem", vat: "DPH", total: "Celkem k úhradě",
      payment: "Platba převodem", iban: "IBAN", account: "Číslo účtu", amount: "Částka", scan: "Naskenuj v bankovní aplikaci", note: "Poznámka",
      noVat: "Dodavatel není plátcem DPH.", noItems: "Bez položek", page: "Strana", ico: "IČO", dic: "DIČ", icdph: "IČ DPH" },
  };
  // Same bounding box in millimetres for A4, the live preview and the PDF.
  function logoBounds(profile) {
    const scale = Math.max(40, Math.min(200, Number(profile.logo_scale) || 100)) / 100;
    return { width: 48 * scale, height: 16 * scale };
  }
  const lab = (inv) => L10N[invoiceLocale(inv) === "CZ" ? "CZ" : "SK"];

  /* Spoločný model dokumentu: z neho kreslí HTML aj PDF, takže vyzerajú rovnako. */
  function model(inv, items, profile) {
    const p = profile || profileData();
    const t = lab(inv);
    const c = invoiceCustomer(inv);
    const ids = (r = {}) => [r.ico && `${t.ico} ${r.ico}`, r.dic && `${t.dic} ${r.dic}`, r.ic_dph && `${t.icdph} ${r.ic_dph}`].filter(Boolean);
    const addr = (r = {}) => [r.address, [r.zip, r.city].filter(Boolean).join(" "), r.country].filter(Boolean);
    const stored = inv.iban || p.iban || "";
    const meta = paymentMeta(inv);
    const iban = meta.iban || paymentIban(stored);
    const vatRate = Number(inv.vat_rate || 0);
    const issued = inv.issued_on || inv.issued;
    return {
      t, p, inv,
      supplier: { name: p.company_name || p.full_name || "", lines: [...addr(p), ...ids(p), p.registry].filter(Boolean), contact: [p.email || state.session?.user?.email, p.phone].filter(Boolean).join(" · ") },
      customer: { name: inv.customer || "", lines: [...addr(c), ...ids(c)], contact: inv.customer_email || c.email || "" },
      dates: [[t.issued, invoiceDate(inv, issued)], [t.delivered, invoiceDate(inv, inv.delivered_on || issued)], [t.due, invoiceDate(inv, inv.due_on || inv.due)], [t.vs, inv.variable_symbol || inv.number]],
      items: (items.length ? items : [{ description: t.noItems, quantity: "", unit_price: "", total: "" }]).map((x) => ({
        description: x.description || t.noItems,
        quantity: x.quantity === "" ? "" : quantityUnit(x),
        unitPrice: x.unit_price === "" ? "" : invoiceMoney(inv, x.unit_price),
        total: x.total === "" ? "" : invoiceMoney(inv, x.total),
      })),
      vatRate,
      subtotal: invoiceMoney(inv, inv.subtotal ?? inv.amount),
      vat: invoiceMoney(inv, inv.vat_amount || 0),
      total: invoiceMoney(inv, inv.amount),
      noVatNote: vatRate === 0 && !p.ic_dph ? t.noVat : "",
      account: displayAccount(stored),
      iban: groupedIban(iban),
      qr: inv.qr_enabled !== false,
      qrName: meta.format === "pay" ? "PAY by square" : "QR Platba",
      note: inv.note || "",
      style: ["classic", "modern", "minimal"].includes(p.invoice_template) ? p.invoice_template : "classic",
      accent: p.invoice_template === "modern",
    };
  }

  /* ---------- HTML (detail faktúry v appke a verejný odkaz pre klienta) ---------- */
  invoiceDocument = function (inv, items, profile = null) {
    const m = model(inv, items || [], profile);
    const { t, p } = m;
    const party = (label, x) => `<div class="doc-party"><h3>${label}</h3><strong>${esc(x.name || "—")}</strong>${x.lines.map((l) => `<span>${esc(l)}</span>`).join("")}${x.contact ? `<span>${esc(x.contact)}</span>` : ""}</div>`;
    const bounds = logoBounds(p);
    const brand = p.logo_data
      ? `<img class="doc-logo" style="--logo-width:${bounds.width / 1.7}cqw;--logo-height:${bounds.height / 1.7}cqw" src="${esc(p.logo_data)}" alt="${esc(m.supplier.name)}">`
      : `<span class="doc-brand-name">${esc(m.supplier.name)}</span>`;
    return `<article class="invoice-paper doc doc-style-${m.style}${m.accent ? " doc-accent" : ""}" id="invoiceDocument" data-document-locale="${invoiceLocale(inv)}">
<header class="doc-head"><div class="doc-brand">${brand}</div><div class="doc-title"><span>${t.invoice}</span><strong>${esc(inv.number)}</strong></div></header>
<dl class="doc-dates">${m.dates.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
<div class="doc-parties">${party(t.supplier, m.supplier)}${party(t.customer, m.customer)}</div>
<table class="doc-items"><thead><tr><th>${t.description}</th><th>${t.quantity}</th><th>${t.unitPrice}</th><th>${t.lineTotal}</th></tr></thead>
<tbody>${m.items.map((x) => `<tr><td data-label="${t.description}">${esc(x.description)}</td><td data-label="${t.quantity}">${esc(x.quantity)}</td><td data-label="${t.unitPrice}">${x.unitPrice}</td><td data-label="${t.lineTotal}">${x.total}</td></tr>`).join("")}</tbody></table>
<div class="doc-totals">${m.vatRate ? `<div><span>${t.subtotal}</span><span>${m.subtotal}</span></div><div><span>${t.vat} ${m.vatRate} %</span><span>${m.vat}</span></div>` : ""}<div class="doc-grand"><span>${t.total}</span><strong>${m.total}</strong></div>${m.noVatNote ? `<p>${m.noVatNote}</p>` : ""}</div>
<section class="doc-pay">${m.qr ? `<div class="doc-qr invoice-qr" id="invoiceQr"><span>${m.qrName}</span></div>` : ""}<div class="doc-pay-info"><h3>${t.payment}</h3><dl>
<div><dt>${t.iban}</dt><dd>${esc(m.iban || "—")}</dd></div><div><dt>${t.vs}</dt><dd>${esc(inv.variable_symbol || inv.number)}</dd></div><div><dt>${t.due}</dt><dd>${esc(m.dates[2][1])}</dd></div><div><dt>${t.amount}</dt><dd><strong>${m.total}</strong></dd></div></dl></div></section>
${m.note ? `<section class="doc-note"><h3>${t.note}</h3><p>${esc(m.note)}</p></section>` : ""}
${p.stamp_data ? `<img class="doc-stamp invoice-stamp" src="${esc(p.stamp_data)}" alt="">` : ""}
<footer class="doc-foot"><span>${esc([m.supplier.name, p.ico && `${t.ico} ${p.ico}`, p.email, p.website].filter(Boolean).join(" · "))}</span></footer>
</article>`;
  };

  /* ---------- PDF ---------- */
  downloadInvoicePdf = async function (id, download = true) {
    const inv = typeof id === "object" ? id : state.invoices.find((x) => String(x.id) === String(id));
    if (!inv) return;
    const p = profileData();
    if (download && !profileReady(p)) { askForProfile(); return; }
    const rawItems = (await query("invoice_items")).filter((x) => String(x.invoice_id) === String(inv.id));
    if (!window.jspdf?.jsPDF) await window.nacasLoadPdf?.().catch(() => {});
    if (!window.jspdf?.jsPDF) {
      if (download) { notify(state.locale === "CZ" ? "PDF modul se nenačetl. Použij tisk v prohlížeči." : "PDF modul sa nenačítal. Použi tlač v prehliadači."); window.print(); }
      return;
    }
    const m = model(inv, rawItems, p), { t } = m;
    const { jsPDF } = window.jspdf, pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
    const L = 20, R = 190, W = R - L, BOTTOM = 270;
    const ink = [17, 24, 39], ink2 = [55, 65, 81], muted = [107, 114, 128], rule = [229, 231, 235], soft = [248, 249, 251];
    const accent = m.accent ? [47, 85, 212] : ink;
    let font = "helvetica", unicode = false;
    try {
      const f = window.NACAS_PDF_FONTS;
      if (f?.regular && f?.bold) {
        pdf.addFileToVFS("NacasSans-Regular.ttf", f.regular); pdf.addFont("NacasSans-Regular.ttf", "NacasSans", "normal");
        pdf.addFileToVFS("NacasSans-Bold.ttf", f.bold); pdf.addFont("NacasSans-Bold.ttf", "NacasSans", "bold");
        font = "NacasSans"; unicode = true;
      }
    } catch (e) { console.error("pdf font", e); }
    const val = (v) => (unicode ? String(v ?? "") : plain(v));
    const text = (v, x, y, size = 9, bold = false, o = {}) => {
      pdf.setFont(font, bold ? "bold" : "normal"); pdf.setFontSize(size); pdf.setTextColor(...(o.color || ink));
      const s = val(v), lines = o.maxWidth ? pdf.splitTextToSize(s, o.maxWidth) : s;
      pdf.text(lines, x, y, { align: o.align || "left", baseline: "alphabetic" });
      return Array.isArray(lines) ? lines.length : 1;
    };
    const hr = (y, x1 = L, x2 = R, color = rule, w = 0.25) => { pdf.setDrawColor(...color); pdf.setLineWidth(w); pdf.line(x1, y, x2, y); };
    const image = (data, x, y, maxW, maxH, alignRight = false) => {
      if (!data) return 0;
      try { const pr = pdf.getImageProperties(data), s = Math.min(maxW / pr.width, maxH / pr.height), w = pr.width * s; pdf.addImage(data, "PNG", alignRight ? x - w : x, y, w, pr.height * s); return pr.height * s; }
      catch (e) { console.error("pdf image", e); return 0; }
    };
    const head2 = () => { text(m.supplier.name, L, 16, 8, true, { color: muted }); text(`${t.invoice} ${inv.number}`, R, 16, 8, true, { align: "right", color: muted }); hr(20); return 30; };
    const ensure = (y, h) => { if (y + h <= BOTTOM) return y; pdf.addPage(); return head2(); };

    // Štýl Moderná: modrý pás cez celú šírku hore.
    if (m.style === "modern") { pdf.setFillColor(47, 85, 212); pdf.rect(0, 0, 210, 4, "F"); }
    // Hlavička: tvoje logo alebo názov firmy vľavo, „Faktúra“ a číslo vpravo.
    const logo = await imageToPng(p.logo_data, 1200, 500);
    const bounds = logoBounds(p);
    const logoHeight = image(logo, L, 16, bounds.width, bounds.height);
    if (!logoHeight) text(m.supplier.name, L, 25, 14, true, { maxWidth: 100 });
    text(t.invoice, R, 19, 9, false, { align: "right", color: muted });
    text(inv.number, R, 28, 18, true, { align: "right", color: accent });

    // Dátumy v jednom riadku.
    let y = Math.max(42, 16 + logoHeight + 8);
    const ruled = m.style !== "minimal";
    if (ruled) hr(y);
    const colW = W / 4;
    m.dates.forEach(([k, v], i) => { text(k, L + i * colW, y + 7, 7.5, false, { color: muted }); text(v, L + i * colW, y + 13, 9.5, true); });
    y += 19; if (ruled) hr(y);

    // Dodávateľ a odberateľ.
    y += 10;
    const party = (label, x0, d) => {
      let yy = y;
      text(label, x0, yy, 7.5, false, { color: muted }); yy += 6;
      yy += text(d.name || "—", x0, yy, 10.5, true, { maxWidth: 78 }) * 4.6;
      d.lines.forEach((l) => { yy += text(l, x0, yy, 8.5, false, { color: ink2, maxWidth: 78 }) * 4.1; });
      if (d.contact) yy += text(d.contact, x0, yy, 8.5, false, { color: ink2, maxWidth: 78 }) * 4.1;
      return yy;
    };
    y = Math.max(party(t.supplier, L, m.supplier), party(t.customer, L + W / 2 + 2, m.customer)) + 8;

    // Položky.
    const cols = { qty: 122, unit: 152, total: R };
    const tableHead = () => {
      text(t.description, L, y, 7.5, false, { color: muted });
      text(t.quantity, cols.qty, y, 7.5, false, { color: muted, align: "right" });
      text(t.unitPrice, cols.unit, y, 7.5, false, { color: muted, align: "right" });
      text(t.lineTotal, cols.total, y, 7.5, false, { color: muted, align: "right" });
      y += 3; hr(y, L, R, m.style === "modern" ? accent : m.style === "minimal" ? rule : ink, 0.35); y += 6.5;
    };
    y = ensure(y, 30); tableHead();
    m.items.forEach((it) => {
      const lines = pdf.splitTextToSize(val(it.description), 88);
      const h = Math.max(9, lines.length * 4.2 + 4.8);
      if (y + h > BOTTOM - 10) { pdf.addPage(); y = head2(); tableHead(); }
      text(it.description, L, y, 9, false, { maxWidth: 88 });
      text(it.quantity, cols.qty, y, 9, false, { align: "right", color: ink2 });
      text(it.unitPrice, cols.unit, y, 9, false, { align: "right", color: ink2 });
      text(it.total, cols.total, y, 9, true, { align: "right" });
      y += h - 4.8 + 2.6; hr(y); y += 6.2;
    });

    // Súčty vpravo.
    y = ensure(y, 34);
    const tx0 = 118;
    if (m.vatRate) {
      text(t.subtotal, tx0, y, 8.5, false, { color: muted }); text(m.subtotal, R, y, 9, false, { align: "right" }); y += 6;
      text(`${t.vat} ${m.vatRate} %`, tx0, y, 8.5, false, { color: muted }); text(m.vat, R, y, 9, false, { align: "right" }); y += 4;
      hr(y, tx0, R); y += 7;
    }
    text(t.total, tx0, y, 10, true); text(m.total, R, y + 0.5, 15, true, { align: "right", color: accent }); y += 6;
    if (m.noVatNote) { text(m.noVatNote, R, y + 1, 7.5, false, { align: "right", color: muted }); y += 5; }
    y += 8;

    // Platba: rámček so QR kódom a údajmi pre prevod.
    const qrModel = m.qr ? await qrMatrix(inv) : null;
    const boxH = qrModel ? 44 : 42;
    y = ensure(y, boxH + 4);
    if (m.style === "minimal") hr(y);
    else { pdf.setFillColor(...(m.style === "modern" ? [238, 242, 255] : soft)); pdf.setDrawColor(...(m.style === "modern" ? [199, 210, 254] : rule)); pdf.setLineWidth(0.25); pdf.roundedRect(L, y, W, boxH, 3, 3, "FD"); }
    let ix = L + 8;
    if (qrModel) {
      pdf.setFillColor(255, 255, 255); pdf.roundedRect(L + 5, y + 5, 31, 31, 1.5, 1.5, "F");
      drawPdfQr(pdf, qrModel, L + 6.5, y + 6.5, 28);
      text(m.qrName, L + 20.5, y + 40.5, 6.5, false, { align: "center", color: muted });
      ix = L + 44;
    } else if (m.qr) notify(qrIssueText(qrLastIssue || paymentMeta(inv).code), 5600);
    text(t.payment, ix, y + 9, 9.5, true);
    const rows = [[t.iban, m.iban || "—"], [t.vs, inv.variable_symbol || inv.number], [t.due, m.dates[2][1]], [t.amount, m.total]];
    rows.forEach(([k, v], i) => {
      const ry = y + 17 + i * 6;
      text(k, ix, ry, 8, false, { color: muted });
      text(v, R - 6, ry, i === 3 ? 10 : 9, true, { align: "right" });
    });
    y += boxH + 8;

    if (m.note) {
      const lines = pdf.splitTextToSize(val(m.note), W);
      y = ensure(y, 10 + lines.length * 4.2);
      text(t.note, L, y, 7.5, false, { color: muted }); y += 5;
      y += text(m.note, L, y, 9, false, { maxWidth: W, color: ink2 }) * 4.2 + 2;
    }
    const stamp = await imageToPng(p.stamp_data, 1000, 600);
    if (stamp && y + 22 <= BOTTOM) image(stamp, R, y, 42, 22, true);

    // Pätička na každej strane.
    const pages = pdf.getNumberOfPages();
    const foot = [m.supplier.name, p.ico && `${t.ico} ${p.ico}`, p.email || state.session?.user?.email, p.website].filter(Boolean).join("  ·  ");
    for (let n = 1; n <= pages; n++) {
      pdf.setPage(n); hr(282);
      text(foot, L, 287, 7, false, { color: muted, maxWidth: 140 });
      text(`${t.page} ${n} / ${pages}`, R, 287, 7, false, { align: "right", color: muted });
    }
    pdf.setProperties({ title: `${t.invoice} ${plain(inv.number)}`, subject: `${t.invoice} ${plain(inv.number)} - ${plain(inv.customer)}`, author: plain(m.supplier.name), creator: "Načas" });
    if (download) { pdf.save(`faktura-${plain(inv.number)}.pdf`); return; }
    return pdf.output("datauristring");
  };

  /* ---------- Povinné údaje dodávateľa ---------- */
  function profileReady(p = profileData()) {
    return Boolean((p.company_name || p.full_name) && p.address && p.city && p.ico);
  }
  function askForProfile() {
    notify(state.locale === "CZ"
      ? "Nejdřív doplň údaje své firmy: název, adresu a IČO. Bez nich faktura není platná."
      : "Najprv doplň údaje svojej firmy: názov, adresu a IČO. Bez nich faktúra nie je platná.", 6000);
    renderView("settings");
    setTimeout(() => {
      const form = document.getElementById("settingsForm");
      const p = profileData();
      const first = ["company_name", "address", "city", "ico"].find((n) => !(n === "company_name" ? p.company_name || p.full_name : p[n]));
      const el = form?.elements[first];
      ["company_name", "address", "city", "ico"].forEach((n) => { const e = form?.elements[n]; if (e && !(n === "company_name" ? p.company_name || p.full_name : p[n])) e.setAttribute("aria-invalid", "true"); });
      el?.focus(); el?.scrollIntoView({ block: "center" });
    }, 160);
  }
  if (typeof openDialog === "function") {
    const baseOpen = openDialog;
    openDialog = async function (id = null) {
      if (!id && !profileReady()) { askForProfile(); return; }
      return baseOpen.apply(this, arguments);
    };
  }
/* ---------- Nastavenia: výber štýlu so skutočným náhľadom faktúry ---------- */
  const STYLE_TEXT = {
    classic: [["Klasická", "Klasická"], ["Neutrálna, platba v sivom rámčeku.", "Neutrální, platba v šedém rámečku."]],
    modern: [["Moderná", "Moderní"], ["Modrý pás hore, modré číslo a suma.", "Modrý pruh nahoře, modré číslo a částka."]],
    minimal: [["Minimalistická", "Minimalistická"], ["Bez farieb a rámčekov, iba linky.", "Bez barev a rámečků, jen linky."]]
  };
  const txs = ([sk, cs]) => (state.locale === "CZ" ? cs : sk);
  function sampleInvoice() {
    const cz = domesticCurrency() === "CZK";
    const price = cz ? 31000 : 1240, due = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    const profile = profileData();
    const sample = { id: "sample", number: "20260001", variable_symbol: "20260001", customer: txs(["Ukážkový odberateľ s.r.o.", "Ukázkový odběratel s.r.o."]), issued_on: today(), delivered_on: today(), due_on: due, currency: cz ? "CZK" : "EUR", subtotal: price, vat_rate: 0, vat_amount: 0, amount: price, iban: profile.iban || "", qr_enabled: true, status: "waiting" };
    const items = [{ description: txs(["Návrh vizuálnej identity", "Návrh vizuální identity"]), quantity: 1, unit: "ks", unit_price: price, total: price }];
    return {sample,items};
  }
  async function templatePreviews(force = false) {
    const opts = $$(".tpl-option");
    if (!opts.length || (!force && opts[0].querySelector(".tpl-preview"))) return;
    const profile = profileData(), {sample,items} = sampleInvoice();
    opts[0].parentElement.classList.add("tpl-strip");
    opts.forEach((label) => {
      const value = label.querySelector("input")?.value || "classic";
      const [name, desc] = STYLE_TEXT[value] || STYLE_TEXT.classic;
      const box = document.createElement("span");
      box.className = "tpl-preview";
      box.setAttribute("aria-hidden", "true");
      box.innerHTML = invoiceDocument(sample, items, { ...profile, invoice_template: value })
        .replace(' id="invoiceDocument"', "").replace(' id="invoiceQr"', "").replace('class="invoice-paper doc', 'class="invoice-paper doc doc-a4');
      const old=label.querySelector(".tpl-swatch,.tpl-preview");
      if (old && previewObserver) previewObserver.unobserve(old);
      old?.replaceWith(box);
      if (previewObserver) previewObserver.observe(box);
      const strong = label.querySelector(":scope > strong"), span = label.querySelector(":scope > strong + span");
      if (strong) strong.textContent = txs(name);
      if (span) span.textContent = txs(desc);
    });
    fitPreviews();
    let src = "";
    try { if (sample.iban) src = await qrData(sample); } catch (e) {}
    $$(".tpl-preview .doc-qr").forEach((q) => {
      if (src) { const img = document.createElement("img"); img.src = src; img.alt = ""; q.prepend(img); }
      else { const ph = document.createElement("i"); ph.className = "doc-qr-ph"; q.prepend(ph); }
    });
  }
  /* Náhľad A4 zmenšujeme cez transform (zoom v iOS Safari zväčšoval drobný text a lámal blok platby). */
  function fitPreviews() { $$(".tpl-preview").forEach((b) => { const doc = b.firstElementChild; if (doc && b.clientWidth) { doc.style.zoom = ""; doc.style.transformOrigin = "0 0"; doc.style.transform = `scale(${b.clientWidth / 820})`; } }); }
  /* Náhľad sa prepočíta aj keď sa sekcia nastavení na mobile neskôr odkryje. */
  const previewObserver = "ResizeObserver" in window ? new ResizeObserver(() => fitPreviews()) : null;
  window.addEventListener("resize", fitPreviews, { passive: true });
  invoiceLogoUI.refresh=()=>templatePreviews(true);
  invoiceLogoUI.resize=(img,logo_scale)=>{
    const bounds=logoBounds({logo_scale});
    img.style.setProperty("--logo-width",bounds.width / 1.7+"cqw");
    img.style.setProperty("--logo-height",bounds.height / 1.7+"cqw");
  };
  invoiceLogoUI.preview=(target,profile)=>{
    const {sample,items}=sampleInvoice();
    sample.qr_enabled=Boolean(sample.iban);
    target.innerHTML=invoiceDocument(sample,items,profile).replace(' id="invoiceDocument"', "").replace(' id="invoiceQr"', "").replace('class="invoice-paper doc', 'class="invoice-paper doc doc-a4');
    const slot=target.querySelector(".doc-qr");
    if(slot)qrData(sample).then(src=>{
      if(!src || !slot.isConnected)return;
      const image=new Image();image.src=src;image.alt="";slot.prepend(image);
    }).catch(()=>{});
  };
  const settingsRender = renderView;
  renderView = function (kind) { const out = settingsRender.apply(this, arguments); if (kind === "settings") setTimeout(templatePreviews, 0); return out; };
})();
