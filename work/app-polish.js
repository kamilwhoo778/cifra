/* Načas · posledná vrstva správania aplikácie (načíta sa po cifra-core.js).
   Cieľ: menej šumu. Prázdny účet ukáže jeden jasný začiatok, zoznam faktúr jeden prázdny stav,
   dialóg faktúry drží súčet stále na očiach, nastavenia majú navigáciu sekcií,
   hlavička neopakuje to, čo už je na stránke. */
(() => {
  if (typeof renderView !== "function" || typeof state === "undefined") return;
  const cz = () => state.locale === "CZ";
  const tx = (sk, cs) => (cz() ? cs : sk);
  let currentKind = "dashboard";

  /* ---------- Stránky ---------- */
  function polishPage(kind = currentKind) {
    const page = $(".app .page");
    if (!page) return;
    const empty = !state.invoices.length;
    page.dataset.kind = kind;
    page.toggleAttribute("data-empty", empty && kind === "dashboard");
    if (kind === "invoices") {
      $(".app-data-panel", page)?.classList.toggle("is-empty", empty);
    }
    if (kind === "settings") settingsNav(page);
  }

  const baseRenderView = renderView;
  renderView = function (kind) {
    currentKind = kind || currentKind;
    const out = baseRenderView.apply(this, arguments);
    polishPage(currentKind);
    return out;
  };
  if (typeof renderDashboard === "function") {
    const baseDash = renderDashboard;
    renderDashboard = function () {
      const out = baseDash.apply(this, arguments);
      if (currentKind === "dashboard") polishPage("dashboard");
      return out;
    };
  }

  /* ---------- Nastavenia: krátka navigácia sekcií ---------- */
  function settingsNav(page) {
    const form = $("#settingsForm", page);
    if (!form || $(".settings-nav", page)) return;
    const h1 = $(".page-intro h1", page), lead = $(".page-intro p", page);
    if (h1) h1.textContent = tx("Nastavenia", "Nastavení");
    if (lead) lead.textContent = tx("Údaje firmy, logo a vzhľad faktúry. Použijú sa v PDF aj v QR platbe.", "Údaje firmy, logo a vzhled faktury. Použijí se v PDF i v QR platbě.");
    const sections = $$(".settings-section", form);
    if (sections.length < 2) return;
    const nav = document.createElement("nav");
    nav.className = "settings-nav";
    nav.setAttribute("aria-label", tx("Sekcie nastavení", "Sekce nastavení"));
    sections.forEach((s, i) => {
      s.id = s.id || "nastavenia-" + (i + 1);
      const h = $("h2", s);
      const a = document.createElement("a");
      a.href = "#" + s.id;
      a.textContent = h ? h.textContent : String(i + 1);
      if (i === 0) a.setAttribute("aria-current", "true");
      a.addEventListener("click", (e) => {
        e.preventDefault();
        s.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      });
      nav.append(a);
    });
    form.closest(".panel")?.before(nav);
    if ("IntersectionObserver" in window) {
      const links = $$("a", nav);
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((l) => l.toggleAttribute("aria-current", l.getAttribute("href") === "#" + en.target.id));
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      sections.forEach((s) => io.observe(s));
    }
  }

  /* ---------- Hlavička: logo na mobile, zvonček len keď je čo ukázať ---------- */
  function polishTopbar() {
    const bar = $(".app .topbar");
    if (!bar) return;
    if (!$(".topbar-logo", bar)) {
      const src = $(".app .sidebar .brand-logo")?.getAttribute("src");
      if (src) bar.insertAdjacentHTML("afterbegin", `<img class="topbar-logo" src="${src}" alt="Načas" width="96" height="21">`);
    }
  }
  if (typeof syncNotificationIndicatorV5 === "function") {
    const baseBell = syncNotificationIndicatorV5;
    syncNotificationIndicatorV5 = function () {
      const out = baseBell.apply(this, arguments);
      const button = $("[data-notification]");
      if (button) {
        const has = notificationItemsV5().length > 0;
        button.hidden = !has;
        if (!has) closeNotificationMenuV5?.();
      }
      return out;
    };
  }

  /* ---------- Dialóg faktúry: súčet vo footri, pokojnejšie placeholdery ---------- */
  function polishInvoiceDialog() {
    const form = $("#invoiceForm");
    if (!form || form.dataset.polished) return;
    form.dataset.polished = "1";
    const email = form.elements.customer_email;
    if (email) email.placeholder = tx("nepovinné", "nepovinné");
    const note = form.elements.note;
    if (note && !note.value) note.placeholder = tx("Napríklad: Ďakujeme za spoluprácu.", "Například: Děkujeme za spolupráci.");
    const foot = $(".dialog-foot", form), total = $("#totalValue", form);
    if (!foot || !total) return;
    foot.insertAdjacentHTML("afterbegin", `<div class="foot-total" aria-hidden="true"><span>${tx("Celkom", "Celkem")}</span><strong></strong></div>`);
    const out = $(".foot-total strong", foot);
    const sync = () => { out.textContent = total.textContent; };
    sync();
    new MutationObserver(sync).observe(total, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Spustenie ---------- */
  const run = () => { polishTopbar(); polishPage(); syncNotificationIndicatorV5?.(); };
  if (window.MutationObserver) {
    const dlg = document.getElementById("dialog");
    if (dlg) new MutationObserver(() => polishInvoiceDialog()).observe(dlg, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  window.addEventListener("load", run);
})();
/* Len pre lokálny vývoj: ?local=1 na localhoste otvorí aplikáciu bez prihlásenia s dátami v prehliadači. */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("local")) {
  const open = () => { show(app); loadData(); };
  setTimeout(open, 300); setTimeout(() => { if (app.classList.contains("hidden")) open(); }, 2500);
}
