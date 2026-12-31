/* Checks that the app motion layer (work/app-motion.js / .css) runs and stays still where it should.
   Run after `npm run build`: node scripts/ui/motion-probe.cjs   (one browser, demo data only). */
const { startServer, launch, contextFor, open, nav } = require("./harness.cjs");
const MAC_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const motion = () => document.getAnimations().filter(a => a.id === "nc-motion").map(a => ({
  target: (a.effect.target.className || a.effect.target.id || a.effect.target.tagName).toString().slice(0, 30),
  ms: a.effect.getTiming().duration }));

(async () => {
  const server = await startServer();
  const browser = await launch("chromium");
  const out = {}; let failed = 0;
  const check = (name, ok, data) => { out[name] = { ok, data }; if (!ok) failed++; };
  try {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const tag = reducedMotion === "reduce" ? "reduced" : "full";
      const ctx = await contextFor(browser, server.host, { width: 1440, height: 900, userAgent: MAC_UA, reducedMotion });
      const p = await open(ctx, server.host, "/app?case=mixed");
      const errors = []; p.on("pageerror", e => errors.push(String(e)));
      await p.waitForSelector("#newInvoice", { state: "attached" });
      await p.waitForTimeout(500);
      await nav(p, "invoices");
      await p.waitForTimeout(30);
      const view = await p.evaluate(motion);
      check(`${tag}: section change animates the page`, view.some(a => /page/.test(a.target)), view);
      await p.waitForTimeout(500);
      await p.locator(".invoice-table [data-open-invoice]").first().click();
      await p.waitForTimeout(60);
      const detail = await p.evaluate(() => ({ morph: !!document.querySelector(".nc-morph"), anims: document.getAnimations().filter(a => a.id === "nc-motion").length }));
      check(`${tag}: row opens its detail with ${tag === "reduced" ? "a fade only" : "a container transform"}`, tag === "reduced" ? !detail.morph && detail.anims > 0 : detail.morph, detail);
      await p.waitForTimeout(600);
      check(`${tag}: morph surface is removed`, !(await p.evaluate(() => !!document.querySelector(".nc-morph"))), null);
      await nav(p, "settings");
      await p.waitForTimeout(500);
      await p.locator("#settings-tab-1").click();
      await p.waitForTimeout(40);
      const tab = await p.evaluate(motion);
      check(`${tag}: settings tab change moves the panel`, tab.some(a => /settings|section/.test(a.target)), tab);
      await p.waitForTimeout(400);
      const idle = await p.evaluate(() => { document.querySelector(".settings-actions .btn-light").click(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(document.getAnimations().filter(a => a.id === "nc-motion").length)))); });
      check(`${tag}: re-render of the same screen stays still`, idle === 0, idle);
      check(`${tag}: no page errors`, errors.length === 0, errors);
      await ctx.close();
    }
  } finally { await browser.close(); server.close?.(); }
  console.log(JSON.stringify(out, null, 1));
  console.log(failed ? `motion probe: ${failed} failed` : "motion probe: all passed");
  process.exit(failed ? 1 : 0);
})();
