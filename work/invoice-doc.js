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
    const paid=inv.status==="paid";
    const cz=invoiceLocale(inv)==="CZ";
    const t=paid ? {...lab(inv),total:cz?"Uhrazeno":"Uhradené",payment:cz?"Platební údaje":"Platobné údaje"} : lab(inv);
    const c = profile ? {} : invoiceCustomer(inv);
    const ids = (r = {}) => [r.ico && `${t.ico} ${r.ico}`, r.dic && `${t.dic} ${r.dic}`, r.ic_dph && `${t.icdph} ${r.ic_dph}`].filter(Boolean);
    const addr = (r = {}) => [r.address, [r.zip, r.city].filter(Boolean).join(" "), r.country].filter(Boolean);
    const stored = inv.iban || p.iban || "";
    const meta = paymentMeta(inv,p);
    const iban = meta.iban || paymentIban(stored);
    const vatRate = Number(inv.vat_rate || 0);
    const issued = inv.issued_on || inv.issued;
    const symbol=invoicePaymentSymbol(inv)||"—";
    const supplierEmail=p.email||(!profile?state.session?.user?.email:"")||"";
    return {
      t, p, inv, symbol, supplierEmail,
      supplier: { name: p.company_name || p.full_name || "", lines: [...addr(p), ...ids(p), p.registry].filter(Boolean), contact: [supplierEmail,p.phone].filter(Boolean).join(" · ") },
      customer: { name: inv.customer || "", lines: [...addr(c), ...ids(c)], contact: inv.customer_email || c.email || "" },
      dates: [[t.issued, invoiceDate(inv, issued)], [t.delivered, invoiceDate(inv, inv.delivered_on || issued)], [t.due, invoiceDate(inv, inv.due_on || inv.due)], [t.vs, symbol]],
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
      // Keep the owner's original QR preference. A settled public payment link
      // (explicit supplier profile) must not invite the customer to pay again.
      qr: inv.qr_enabled !== false && (!paid || !profile),
      settledNote: paid ? (cz ? "Uhrazeno. Neplaťte znovu." : "Uhradené. Neplaťte znova.") : "",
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
<section class="doc-pay">${m.qr && m.settledNote ? `<strong class="doc-paid-note">${m.settledNote}</strong>` : ""}${m.qr ? `<div class="doc-qr invoice-qr" id="invoiceQr"><span>${m.qrName}</span></div>` : ""}<div class="doc-pay-info"><h3>${t.payment}</h3><dl>
<div><dt>${t.iban}</dt><dd>${esc(m.iban || "—")}</dd></div><div><dt>${t.vs}</dt><dd>${esc(m.symbol)}</dd></div><div><dt>${t.due}</dt><dd>${esc(m.dates[2][1])}</dd></div><div><dt>${t.amount}</dt><dd><strong>${m.total}</strong></dd></div></dl></div></section>
${m.note ? `<section class="doc-note"><h3>${t.note}</h3><p>${esc(m.note)}</p></section>` : ""}
${p.stamp_data ? `<img class="doc-stamp invoice-stamp" src="${esc(p.stamp_data)}" alt="">` : ""}
<footer class="doc-foot"><span>${esc([m.supplier.name, p.ico && `${t.ico} ${p.ico}`, m.supplierEmail, p.website].filter(Boolean).join(" · "))}</span></footer>
</article>`;
  };

  /* ---------- PDF ---------- */
  downloadInvoicePdf = async function (id, download = true, publicData = null, supplement = null) {
    const inv = typeof id === "object" ? id : state.invoices.find(x=>String(x.id)===String(id));
    if(!inv)return;
    const owner=localKey("invoices");
    const active=()=>publicData?isInvoiceRoute()&&invoiceRouteMatch()?.[1]===publicData.token:owner===localKey("invoices");
    const p=publicData?publicData.profile:profileData();
    if(!publicData&&!profileReady(p)){
      if(download)askForProfile(false,inv.id);
      return;
    }
    let rawItems;
    try{rawItems=publicData?publicData.items:supplement?supplement.items:await invoiceLines(inv.id)}
    catch{if(download&&active())lineLoadError();return}
    if(!active())return;
    if(!window.jspdf?.jsPDF||!window.NACAS_PDF_FONTS)await window.nacasLoadPdf?.().catch(()=>{});
    if(!window.jspdf?.jsPDF){
      if(download)notify(state.locale==="CZ"?"PDF se nepodařilo načíst. Zkontroluj připojení.":"PDF sa nepodarilo načítať. Skontroluj pripojenie.",5200);
      return;
    }
    if(!active())return;
    const m=model(inv,rawItems,publicData?p:null),t={...m.t};
    if(supplement){
      t.invoice=supplement.title;
      if(supplement.incoming){
        t.invoice=(state.locale==='CZ'?'Evidence · ':'Evidencia · ')+t.invoice;
        [t.supplier,t.customer]=[t.customer,t.supplier];
        m.noVatNote='';
      }
      if(!supplement.payment&&!supplement.valid)m.dates=m.dates.slice(0,2);
      if(supplement.summary)t.total=supplement.summary;
      if(supplement.valid)m.dates[2][0]=state.locale==='CZ'?'Platnost do':'Platnosť do';
      if(supplement.credit){
        for(const k of ['total','subtotal','vat'])m[k]='−'+m[k];
        m.items.forEach(l=>{l.total='−'+l.total});
      }
    }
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
    const widthOf=(s,size,bold=false)=>{
      pdf.setFont(font,bold?"bold":"normal");pdf.setFontSize(size);
      return pdf.getTextWidth(val(s));
    };
    const fitSize=(s,width,size,bold=false,min=7)=>Math.max(min,Math.min(size,size*width/Math.max(1,widthOf(s,size,bold))));
    const short=(s,width,size,bold=false)=>{
      const v=val(s);
      if(widthOf(v,size,bold)<=width)return v;
      let a=0,b=v.length;
      while(a<b){
        const mid=Math.ceil((a+b)/2);
        if(widthOf(v.slice(0,mid)+"…",size,bold)<=width)a=mid;else b=mid-1;
      }
      return v.slice(0,a)+"…";
    };
    const wrapText=(s,width,size,bold=false)=>{
      pdf.setFont(font,bold?"bold":"normal");pdf.setFontSize(size);
      return pdf.splitTextToSize(val(s).replace(/\r\n?/g,"\n"),width-1);
    };
    const head2=()=>{
      text(short(m.supplier.name,92,8,true),L,16,8,true,{color:muted});
      text(short(`${t.invoice} ${inv.number}`,74,8,true),R,16,8,true,{align:"right",color:muted});
      hr(20);return 30;
    };
    const ensure = (y, h) => { if (y + h <= BOTTOM) return y; pdf.addPage(); return head2(); };

    // Štýl Moderná: modrý pás cez celú šírku hore.
    if (m.style === "modern") { pdf.setFillColor(47, 85, 212); pdf.rect(0, 0, 210, 4, "F"); }
    // Hlavička: tvoje logo alebo názov firmy vľavo, „Faktúra“ a číslo vpravo.
    const logo = await imageToPng(p.logo_data, 1200, 500);
    const bounds = logoBounds(p);
    const logoHeight = image(logo, L, 16, bounds.width, bounds.height);
    const heading=logoHeight?[]:wrapText(m.supplier.name,92,14,true);
    heading.slice(0,3).forEach((line,i)=>text(i===2&&heading.length>3?short(line+"…",92,14,true):line,L,24+i*6,14,true));
    text(t.invoice, R, 19, 9, false, { align: "right", color: muted });
    const nSize=fitSize(inv.number,69,18,true,10);
    const nLines=widthOf(inv.number,nSize,true)<=70?[inv.number]:wrapText(inv.number,70,nSize,true);
    nLines.forEach((line,i)=>text(line,R,28+i*6,nSize,true,{align:"right",color:accent}));

    // Dátumy v jednom riadku.
    let y = Math.max(42, 16 + logoHeight + 8,32+6*Math.min(2,heading.length-1),36+6*(nLines.length-1));
    const ruled = m.style !== "minimal";
    if (ruled) hr(y);
    const colW = W / 4;
    m.dates.forEach(([k, v], i) => { text(k, L + i * colW, y + 7, 7.5, false, { color: muted }); text(v, L + i * colW, y + 13, 9.5, true); });
    y += 19; if (ruled) hr(y);

    // Dodávateľ a odberateľ.
    y += 10;
    const party=(label,d)=>{
      const lines=[{s:label,size:7.5,color:muted}];
      const add=(value,size,bold=false,color=ink2)=>wrapText(value,79,size,bold).forEach(s=>lines.push({s,size,bold,color}));
      add(d.name||"—",10.5,true,ink);
      d.lines.forEach(line=>add(line,8.5));
      if(d.contact)add(d.contact,8.5);
      return lines;
    };
    const parties=[party(t.supplier,m.supplier),party(t.customer,m.customer)];
    for(let i=0;i<Math.max(...parties.map(rows=>rows.length));i++){
      y=ensure(y,6);
      parties.forEach((rows,column)=>{
        const row=rows[i];
        if(row)text(row.s,L+column*87,y,row.size,row.bold,{color:row.color});
      });
      y+=i===0?6:4.7;
    }
    y+=8;
    // Keep numbers in separate columns even for large invoices. Measure the
    // description with the actual body font before deciding on a page break.
    const cols={qty:114,unit:151,total:R};
    const tableHead = () => {
      text(t.description, L, y, 7.5, false, { color: muted });
      text(t.quantity, cols.qty, y, 7.5, false, { color: muted, align: "right" });
      text(t.unitPrice, cols.unit, y, 7.5, false, { color: muted, align: "right" });
      text(t.lineTotal, cols.total, y, 7.5, false, { color: muted, align: "right" });
      y += 3; hr(y, L, R, m.style === "modern" ? accent : m.style === "minimal" ? rule : ink, 0.35); y += 6.5;
    };
    y=ensure(y,26);tableHead();
    const nextTable=()=>{pdf.addPage();y=head2();tableHead()};
    m.items.forEach((it,index)=>{
      const desc=wrapText(it.description,65,9);
      const qtySize=fitSize(it.quantity,25,9);
      const qty=widthOf(it.quantity,qtySize)<=25?[it.quantity]:wrapText(it.quantity,26,qtySize);
      const length=Math.max(1,desc.length,qty.length);
      const rowHeight=length*4.4+7;
      const reserve=index===m.items.length-1?(m.vatRate?29:19):0;
      if(y+rowHeight+reserve>BOTTOM&&rowHeight+reserve<BOTTOM-40&&y>40)nextTable();
      let pos=0;
      while(pos<length){
        if(y+7>BOTTOM)nextTable();
        const count=Math.min(length-pos,Math.max(1,Math.floor((BOTTOM-y-2)/4.4)));
        if(pos===0){
          text(it.unitPrice,cols.unit,y,fitSize(it.unitPrice,34,9),false,{align:"right",color:ink2});
          text(it.total,cols.total,y,fitSize(it.total,36,9,true),true,{align:"right"});
        }
        for(let l=0;l<count;l++){
          if(desc[pos])text(desc[pos],L,y,9);
          if(qty[pos])text(qty[pos],cols.qty,y,qtySize,false,{align:"right",color:ink2});
          pos++;y+=4.4;
        }
        if(pos<length)nextTable();
      }
      y+=1.2;hr(y);y+=6.2;
    });

    // Súčty vpravo.
    y = ensure(y,m.vatRate?26:14);
    const tx0 = 102;
    if (m.vatRate) {
      text(t.subtotal, tx0, y, 8.5, false, { color: muted }); text(m.subtotal, R, y, 9, false, { align: "right" }); y += 6;
      text(`${t.vat} ${m.vatRate} %`, tx0, y, 8.5, false, { color: muted }); text(m.vat, R, y, 9, false, { align: "right" }); y += 4;
      hr(y, tx0, R); y += 7;
    }
    text(t.total, tx0, y, 10, true); text(m.total, R, y + 0.5, fitSize(m.total,54,15,true), true, { align: "right", color: accent }); y += 6;
    if (m.noVatNote) { text(m.noVatNote, R, y + 1, 7.5, false, { align: "right", color: muted }); y += 5; }
    y += 8;

    // Platba: rámček so QR kódom a údajmi pre prevod.
    if(!supplement || supplement.payment){
    const qrModel = m.qr ? await qrMatrix(inv,p) : null;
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
    } else if (m.qr&&download) notify(qrIssueText(qrLastIssue || paymentMeta(inv,p).code), 5600);
    text(t.payment, ix, y + 9, 9.5, true);
    if (qrModel && m.settledNote) text(m.settledNote, R - 6, y + 9, 9, true, {align:"right",color:[6,104,75]});
    const rows = [[t.iban, m.iban || "—"], [t.vs, m.symbol], [t.due, m.dates[2][1]], [t.amount, m.total]];
    rows.forEach(([k, v], i) => {
      const ry = y + 17 + i * 6;
      text(k, ix, ry, 8, false, { color: muted });
      text(v, R - 6, ry, i === 3 ? 10 : 9, true, { align: "right" });
    });
    y += boxH + 8;
    }

    if (m.note) {
      const lines=wrapText(m.note,W,9);
      y=ensure(y,Math.min(14,7+lines.length*4.2));
      text(t.note,L,y,7.5,false,{color:muted});y+=5;
      for(const line of lines){
        y=ensure(y,4.2);
        if(line)text(line,L,y,9,false,{color:ink2});
        y+=4.2;
      }
      y+=2;
    }
    const stamp=await imageToPng(supplement?.stamp||(!supplement?.incoming?p.stamp_data:null),1000,600);
    if(stamp){y=ensure(y,22);image(stamp,R,y,42,22,true)}

    // Pätička na každej strane.
    const pages = pdf.getNumberOfPages();
    const foot = [m.supplier.name, p.ico && `${t.ico} ${p.ico}`, m.supplierEmail, p.website].filter(Boolean).join("  ·  ");
    for (let n = 1; n <= pages; n++) {
      pdf.setPage(n); hr(282);
      text(short(foot,140,7),L,287,7,false,{color:muted});
      text(`${t.page} ${n} / ${pages}`, R, 287, 7, false, { align: "right", color: muted });
    }
    pdf.setProperties({ title: `${t.invoice} ${plain(inv.number)}`, subject: `${t.invoice} ${plain(inv.number)} - ${plain(inv.customer)}`, author: plain(m.supplier.name), creator: "Načas" });
    if(!active())return;
    if(download&&supplement){
      const filename='doklad-'+plain(inv.number).replace(/[^a-zA-Z0-9._-]+/g,'-')+'.pdf';
      if(typeof phoneExport==='function')await phoneExport(pdf.output('blob'),filename);
      else pdf.save(filename);
      return;
    }
    if(download){pdf.save(`faktura-${plain(inv.number).replace(/[^a-zA-Z0-9._-]+/g,"-")}.pdf`);return}
    return pdf.output("datauristring");
  };

  /* ---------- Povinné údaje dodávateľa ---------- */
  function profileReady(p = profileData()) {
    return [p.company_name || p.full_name,p.address,p.city,p.ico].every(x=>String(x||"").trim());
  }
  invoiceLogoUI.profileReady=profileReady;
  function askForProfile(resume = false,invoiceId = null) {
    renderView("settings");
    const page=$(".app .page"),form=$("#settingsForm",page);
    if(!form)return;
    const cz=state.locale==="CZ";
    form.dataset.forInvoice=resume?"new":"document";
    if(invoiceId)form.dataset.returnInvoice=invoiceId;
    const intro=$(".page-intro",page);
    $("h1",intro).textContent=cz?"Údaje dodavatele":"Údaje dodávateľa";
    if(!$("p",intro))intro.append(document.createElement("p"));
    $("p",intro).textContent=cz
      ? "Na faktuře potřebuješ název firmy, IČO, ulici a město. Údaje můžeš načíst podle IČO."
      : "Na faktúre potrebuješ názov firmy, IČO, ulicu a mesto. Údaje môžeš načítať podľa IČO.";
    $("#settings-tab-0",page)?.click();
    $(".settings-nav",page)?.remove();
    $(".settings-section",form)?.removeAttribute("role");
    $(".settings-section",form)?.removeAttribute("aria-labelledby");
    const grid=$(".settings-grid",form);
    const ico=form.elements.ico;
    const block=ico.closest("label")||ico.parentElement;
    if(grid.contains(block))grid.prepend(block);
    for(const name of ["company_name","ico","address","city"]){
      const input=form.elements[name];
      input.required=true;
      input.pattern=".*\\S.*";
      input.addEventListener("input",()=>input.removeAttribute("aria-invalid"));
      input.addEventListener("invalid",()=>input.setAttribute("aria-invalid","true"));
    }
    const submit=$('button[type="submit"]',form);
    if(resume)submit.setAttribute("aria-description",cz?"Po uložení se otevře nová faktura.":"Po uložení sa otvorí nová faktúra.");
    window.scrollTo(0,0);
  }
  invoiceLogoUI.askForProfile=askForProfile;
  if (typeof openDialog === "function") {
    const baseOpen = openDialog;
    openDialog = async function (id = null) {
      if (!id && !profileReady()) { askForProfile(true); return; }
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
    const dueDate=new Date(today()+"T12:00:00");dueDate.setDate(dueDate.getDate()+14);
    const price = cz ? 31000 : 1240, due = dateInput(dueDate), sampleNumber=today().slice(0,4)+"0001";
    const profile = profileData();
    const sample = { id: "sample", number: sampleNumber, variable_symbol: sampleNumber, customer: txs(["Ukážkový odberateľ s.r.o.", "Ukázkový odběratel s.r.o."]), issued_on: today(), delivered_on: today(), due_on: due, currency: cz ? "CZK" : "EUR", subtotal: price, vat_rate: 0, vat_amount: 0, amount: price, iban: profile.iban || "", qr_enabled: true, status: "waiting" };
    const items = [{ description: txs(["Návrh vizuálnej identity", "Návrh vizuální identity"]), quantity: 1, unit: "ks", unit_price: price, total: price }];
    return {sample,items};
  }
  async function templatePreviews(force = false) {
    const opts = $$(".tpl-option");
    if (!opts.length || (!force && opts[0].querySelector(".tpl-preview"))) return;
    const profile = {...profileData()}, {sample,items} = sampleInvoice();
    const form=$("#settingsForm");
    if(form?.dataset.dirty)Object.assign(profile,Object.fromEntries([...new FormData(form)].filter(([k,v])=>k&&typeof v==="string")));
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
    opts.map(opt=>$(".tpl-preview .doc-qr",opt)).filter(q=>q?.isConnected&&!$("img,i",q)).forEach((q) => {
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
