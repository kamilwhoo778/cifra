/* Measures spacing, sizes and overflow on the app screens (no images saved).
   node scripts/ui/layout-probe.cjs [--ua=mac|windows|iphone] [--width=1440] [--screens=dashboard,invoices] */
const { startServer, launch, contextFor, open, nav } = require("./harness.cjs");
const UA = {
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
};
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || "").split("=")[1] || d;
const ua = arg("ua", "mac"), width = +arg("width", ua === "iphone" ? 390 : 1440);
const screens = arg("screens", "dashboard,invoices,detail,clients,items,reports,settings").split(",");

function measure() {
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const box = el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const cs = (el, ...p) => { const s = getComputedStyle(el); return p.map(k => s[k]).join(" "); };
  const q = (sel, n = 6) => [...document.querySelectorAll(sel)].filter(vis).slice(0, n);
  const over = [...document.querySelectorAll("#app *")].filter(vis).filter(el => {
    const r = el.getBoundingClientRect(); return r.right > innerWidth + 1 || (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === "visible" && el.clientWidth > 0 && !/svg|path/i.test(el.tagName));
  }).slice(0, 8).map(el => el.tagName + "." + String(el.className).slice(0, 30) + " " + box(el));
  return {
    sidebar: q("#app .sidebar :is(.side-nav button,.nc-nav .nc-btn,.nc-nav button)", 14).map(b => ({ t: b.innerText.trim().split("\n")[0], box: box(b), icon: (b.querySelector("svg,.ui-icon") ? box(b.querySelector("svg,.ui-icon")) : null), c: cs(b.querySelector("svg,.ui-icon") || b, "color"), f: cs(b, "fontSize", "fontWeight", "paddingLeft") })),
    labels: q("#app .sidebar .nav-label", 6).map(l => ({ t: l.innerText.trim(), box: box(l) })),
    h1: q("#app .page :is(.page-intro h1,.nc-head h1,.nc-head h2)", 1).map(h => ({ t: h.innerText, box: box(h), f: cs(h, "fontSize", "fontWeight") })),
    intro: q("#app .page .page-intro", 1).map(box),
    panels: q("#app .page :is(.panel,.pro-summary,.metrics)", 6).map(p => ({ c: String(p.className).slice(0, 40), box: box(p), pad: cs(p, "padding", "borderRadius") })),
    panelHeads: q("#app .page .panel-head", 4).map(p => ({ box: box(p), pad: cs(p, "padding") })),
    rows: q("#app .page .invoice-table tbody tr", 3).map(r => ({ box: box(r), td: cs(r.querySelector("td"), "padding", "fontSize") })),
    th: q("#app .page .invoice-table thead th", 2).map(t => ({ box: box(t), f: cs(t, "fontSize", "padding") })),
    buttons: q("#app :is(.btn,.text-button,.topbar-search,[data-filter])", 20).map(b => ({ t: (b.innerText || b.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 24), box: box(b), f: cs(b, "fontSize", "borderRadius") })),
    inputs: q("#app .page :is(input.search,input,select)", 4).map(i => ({ ph: i.placeholder || i.name, box: box(i), f: cs(i, "fontSize", "backgroundColor", "borderTopWidth") })),
    topbar: q("#app .topbar", 1).map(box),
    overflow: over
  };
}

(async () => {
  const server = await startServer(), browser = await launch("chromium");
  try {
    const ctx = await contextFor(browser, server.host, { width, height: width < 960 ? 844 : 900, userAgent: UA[ua], reducedMotion: "reduce" });
    const p = await open(ctx, server.host, "/app?case=mixed");
    await p.waitForSelector("#newInvoice", { state: "attached" });
    for (const s of screens) {
      if (s === "detail") { await nav(p, "invoices"); await p.locator("[data-open-invoice]").first().evaluate(b => b.click()); await p.locator(".doc-items tbody tr").first().waitFor(); }
      else if (s !== "dashboard") await nav(p, s);
      else await nav(p, "dashboard");
      await p.waitForTimeout(400);
      console.log("== " + s + " " + ua + " " + width + "\n" + JSON.stringify(await p.evaluate(measure)));
    }
  } finally { await browser.close(); server.close?.(); }
})();
