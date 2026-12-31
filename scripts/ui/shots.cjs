/* Baseline screenshots and a UI inventory for the native redesign (SPEC §6, PR 2). Run after `npm run build`:
     npm run shots                     -> .ui-shots/<set>/<screen>.png + inventory.json
     npm run shots -- --out=E:\shots   -> another folder
     npm run shots -- --only=mac         -> only sets whose name contains "mac"
   Sets: SK and CZ, light and dark, at 1440, 1280 and 390, plus 1440 with a Windows user agent.
   PR 3 compares its Windows set pixel by pixel against this baseline. Demo data only. */
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, startServer, launch, contextFor, open, nav } = require("./harness.cjs");

const outArg = process.argv.find(a => a.startsWith("--out="));
const OUT = outArg ? outArg.slice(6) : path.join(ROOT, ".ui-shots");
const WINDOWS_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const onlyArg = process.argv.find(a => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7) : "";
const SETS = [
  ...["SK", "CZ"].flatMap(locale => [false, true].flatMap(dark => [1440, 1280, 390].map(width =>
    ({ name: `${locale.toLowerCase()}-${dark ? "dark" : "light"}-${width}`, locale, dark, width })))),
  { name: "sk-light-1440-windows", locale: "SK", dark: false, width: 1440, userAgent: WINDOWS_UA },
  { name: "sk-light-1440-mac", locale: "SK", dark: false, width: 1440, userAgent: MAC_UA },
  { name: "sk-dark-1440-mac", locale: "SK", dark: true, width: 1440, userAgent: MAC_UA },
  { name: "sk-light-390-iphone", locale: "SK", dark: false, width: 390, userAgent: IPHONE_UA },
  { name: "sk-dark-390-iphone", locale: "SK", dark: true, width: 390, userAgent: IPHONE_UA },
  { name: "sk-dark-1440-windows", locale: "SK", dark: true, width: 1440, userAgent: WINDOWS_UA }
].filter(s => !ONLY || s.name.includes(ONLY));

/* Reads what is on screen: buttons, the visible page title, running animations. */
function inventory() {
  const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !el.closest("[hidden],.hidden"); };
  const title = [...document.querySelectorAll("h1,h2")].find(visible);
  return {
    title: title ? { text: title.innerText.trim().slice(0, 60), size: getComputedStyle(title).fontSize, weight: getComputedStyle(title).fontWeight } : null,
    font: getComputedStyle(document.body).fontFamily,
    buttons: [...document.querySelectorAll("button,a.btn,[role=button],[role=tab]")].filter(visible).map(b => {
      const r = b.getBoundingClientRect();
      return { text: (b.innerText || "").trim().replace(/\s+/g, " ").slice(0, 60), label: b.getAttribute("aria-label") || "",
        w: Math.round(r.width), h: Math.round(r.height) };
    }),
    animations: document.getAnimations().map(a => ({ name: a.animationName || a.transitionProperty || "js", target: a.effect?.target?.className?.toString().slice(0, 40) || "" }))
  };
}

const SCREENS = [
  ["01-login", async (ctx, host) => open(ctx, host, "/app?guest")],
  ["02-empty", async (ctx, host) => open(ctx, host, "/app?case=empty")],
  ["03-dashboard", async (ctx, host) => { const p = await open(ctx, host, "/app?case=mixed"); await p.waitForSelector("#newInvoice", { state: "attached" }); return p; }],
  ["04-invoices", async (ctx, host) => { const p = await ready(ctx, host); await nav(p, "invoices"); return p; }],
  ["05-invoice-detail", async (ctx, host) => { const p = await ready(ctx, host); await p.locator("[data-open-invoice=due]").first().evaluate(b => b.click()); await p.locator(".doc-items tbody tr").first().waitFor(); return p; }],
  ["06-invoice-editor", async (ctx, host) => { const p = await ready(ctx, host); await p.locator("#newInvoice").first().evaluate(b => b.click()); await p.locator("#invoiceForm").waitFor(); return p; }],
  ["07-clients", async (ctx, host) => { const p = await ready(ctx, host); await nav(p, "clients"); return p; }],
  ["08-items", async (ctx, host) => { const p = await ready(ctx, host); await nav(p, "items"); return p; }],
  ["09-finance", async (ctx, host) => { const p = await ready(ctx, host); await nav(p, "reports"); return p; }],
  ["10-settings", async (ctx, host) => { const p = await ready(ctx, host); await nav(p, "settings"); return p; }],
  ["11-doklady", async (ctx, host) => { const p = await ready(ctx, host); await p.locator('[data-nc="go:home"]').first().evaluate(b => b.click()); return p; }],
  ["12-appearance-security", async (ctx, host) => { const p = await ready(ctx, host); await p.locator('[data-nc="go:settings"]').first().evaluate(b => b.click()); return p; }],
  ["13-public-invoice", async (ctx, host) => { const p = await open(ctx, host, "/faktura/demo?case=mixed&guest"); await p.waitForSelector("[data-public-pdf]"); return p; }]
];
async function ready(ctx, host) {
  const p = await open(ctx, host, "/app?case=mixed");
  await p.waitForSelector("#newInvoice", { state: "attached" });
  return p;
}

(async () => {
  const server = await startServer(), report = {};
  let browser = null;
  let failed = 0;
  try {
    for (const set of SETS) {
      const dir = path.join(OUT, set.name);
      fs.mkdirSync(dir, { recursive: true });
      browser = await launch("chromium");   // one browser per set keeps memory low
      const ctx = await contextFor(browser, server.host, { ...set, height: set.width < 960 ? 844 : 900 });
      for (const [screen, go] of SCREENS) {
        try {
          const page = await go(ctx, server.host);
          await page.waitForTimeout(600);
          await page.screenshot({ path: path.join(dir, screen + ".png") });
          report[`${set.name}/${screen}`] = await page.evaluate(inventory);
          await page.close();
        } catch (e) { failed++; console.log(`FAIL ${set.name}/${screen}: ${String(e).split("\n")[0]}`); }
      }
      await ctx.close();
      console.log("ok " + set.name);
    }
  } finally {
    if (browser) await browser.close(); await server.close();
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, "inventory.json"), JSON.stringify(report, null, 1));
  }
  console.log(`${Object.keys(report).length} screenshots in ${OUT}`);
  process.exitCode = failed ? 1 : 0;
})();
