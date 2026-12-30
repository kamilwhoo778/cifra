/* Browser guards for the native redesign (docs/redesign/SPEC.md §6, PR 2). Run after `npm run build`:
     npm run test:ui:guards            check
     npm run test:ui:guards -- --update   rewrite tests/snapshots/ui-fonts.json (list the change in the PR)
   Each guard prints PASS/FAIL; the process exits 1 if any guard fails. Demo data only. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, startServer, launch, contextFor, open, nav, connection } = require("./harness.cjs");

const FONTS = path.join(ROOT, "tests", "snapshots", "ui-fonts.json");
const UPDATE = process.argv.includes("--update");
const results = [];
const fonts = {};

async function guard(name, fn) {
  const started = Date.now();
  try { await fn(); results.push([true, name]); console.log(`PASS ${name} (${Date.now() - started} ms)`); }
  catch (e) { results.push([false, name]); console.log(`FAIL ${name}\n  ${String(e && e.stack || e).split("\n").slice(0, 4).join("\n  ")}`); }
}
const log = page => page.evaluate(() => testApi.log.map(x => x.key));
const settle = page => page.waitForTimeout(250);
/* Writes that set a paid/unpaid status on one invoice (loading may write other fields, e.g. late status). */
const statusWrites = (page, id) => page.evaluate(id => testApi.log.filter(x => x.key === "update:invoices" &&
  String(x.args?.where?.id) === id && x.args?.row && "paid_on" in x.args.row).length, id);
const clean = async page => {
  assert.deepEqual(page.errors, [], "page errors");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
};

async function scenario(browser, host, width) {
  const tag = `${browser.browserType().name()} ${width}`;
  const fresh = () => contextFor(browser, host, { width });

  await guard(`${tag}: offline save lands in the outbox and is sent once when back online`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=mixed");
    await p.waitForSelector("#newInvoice", { state: "attached" });
    await connection(p, false);
    await p.locator("#newInvoice").first().evaluate(b => b.click());
    const form = p.locator("#invoiceForm");
    for (const [name, value] of [["customer", "Nový klient"], ["customer_email", "novy@example.org"], ["description", "Audit"], ["unit_price", "49,85"]])
      await form.locator(`[name=${name}]`).first().fill(value);
    await form.locator("[type=submit]").click();
    await p.waitForFunction(() => JSON.parse(localStorage["vystav-outbox-test-owner"] || "[]").length > 0);
    const before = (await log(p)).filter(k => k === "save_invoice_with_items").length;
    assert.equal(before, 0, "nothing may reach the server while offline");
    await connection(p, true);
    await p.waitForFunction(() => !JSON.parse(localStorage["vystav-outbox-test-owner"] || "[]").length);
    await p.waitForTimeout(500);
    const saves = (await log(p)).filter(k => k === "save_invoice_with_items").length;
    assert.equal(saves, 1, "the outbox sends the invoice exactly once");
    assert.ok(await p.evaluate(() => fixture.invoices.some(x => x.customer === "Nový klient" && x.amount === 49.85)), "invoice stored with its total");
    await clean(p); await ctx.close();
  });

  // Today's behaviour (recorded, not designed here): marking paid writes status + paid_on at once;
  // "Späť" / Ctrl+Z writes the previous status back; the toast timeout and leaving write nothing more.
  await guard(`${tag}: "Späť" and Ctrl+Z write the previous status back, once each`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=duplicates");
    await p.click("[data-open-invoice=due]");
    await p.locator(".doc-items tbody tr").first().waitFor();
    const status = () => p.evaluate(() => { const i = fixture.invoices.find(x => x.id === "due"); return [i.status, i.paid_on || null]; });
    await p.click("[data-toggle-paid]");
    await p.waitForFunction(() => fixture.invoices.find(x => x.id === "due").status === "paid");
    assert.equal(await statusWrites(p, "due"), 1, "marking paid writes once");
    await p.click(".undo-toast.show button");
    await p.waitForFunction(() => fixture.invoices.find(x => x.id === "due").status === "waiting");
    assert.deepEqual(await status(), ["waiting", null], "Späť restores the unpaid state");
    assert.equal(await statusWrites(p, "due"), 2, "Späť writes once");
    await p.click("[data-toggle-paid]");
    await p.locator(".undo-toast.show").waitFor();
    await p.locator("body").click({ position: { x: 5, y: 5 } }).catch(() => {});
    await p.keyboard.press("Control+z");
    await p.waitForFunction(() => fixture.invoices.find(x => x.id === "due").status === "waiting");
    assert.equal(await statusWrites(p, "due"), 4, "Ctrl+Z writes once");
    assert.equal(await p.locator(".undo-toast.show").count(), 0, "toast closes after undo");
    await clean(p); await ctx.close();
  });

  await guard(`${tag}: the toast timeout and leaving the page add no second write`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=duplicates");
    await p.click("[data-open-invoice=due]");
    await p.locator(".doc-items tbody tr").first().waitFor();
    await p.click("[data-toggle-paid]");
    await p.waitForFunction(() => !document.querySelector(".undo-toast.show"), null, { timeout: 9000 });
    await p.waitForTimeout(300);
    assert.equal(await statusWrites(p, "due"), 1, "timeout adds no write");
    assert.ok(await p.evaluate(() => { const i = fixture.invoices.find(x => x.id === "due"); return i.status === "paid" && i.paid_on; }), "paid with paid_on");
    await clean(p);
    const q = await open(ctx, host, "/app?case=duplicates");
    await q.locator("[data-quick-pay=late2]").first().waitFor({ state: "attached" });
    await q.locator("[data-quick-pay=late2]").first().evaluate(b => b.click());
    await q.locator(".undo-toast.show").waitFor();
    await q.evaluate(() => dispatchEvent(new Event("pagehide")));
    await q.waitForTimeout(6500);
    assert.equal(await statusWrites(q, "late2"), 1, "quick pay writes once; leaving and the old timer add nothing");
    assert.equal(await q.evaluate(() => fixture.invoices.find(x => x.id === "late2").status), "paid");
    await clean(q); await ctx.close();
  });

  await guard(`${tag}: 2FA verify screen appears at sign-in and sends the code`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=mixed&mfa=required");
    const code = p.locator("form [name=code]").first();
    await code.waitFor();
    await code.fill("123456");
    await code.press("Enter");
    await p.waitForFunction(() => testApi.log.some(x => x.key === "mfa:verify" && x.args.code === "123456"));
    await ctx.close();
  });

  await guard(`${tag}: 2FA settings entry is reachable from "Vzhľad a zabezpečenie"`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=mixed&mfa=optional");
    await p.waitForSelector("#newInvoice", { state: "attached" });
    await p.locator('[data-nc="go:settings"]').first().evaluate(b => b.click());
    await p.locator('[data-nc="mfa"]').first().click();
    // Without cloud sync the app explains what is needed first (work/desk-account.js mfa()).
    await p.getByText(/Najprv pripoj synchronizáciu a zabezpečenie na serveri\./).first().waitFor();
    await clean(p); await ctx.close();
  });

  await guard(`${tag}: invoice paper keeps its font in the editor preview and the public invoice`, async () => {
    const ctx = await fresh();
    const p = await open(ctx, host, "/app?case=mixed");
    await p.waitForSelector("#newInvoice", { state: "attached" });
    await p.locator("#newInvoice").first().evaluate(b => b.click());
    await p.locator("#invoiceForm").waitFor();
    const preview = await p.evaluate(() => {
      const el = document.querySelector("#dialog .invoice-preview");
      return el ? getComputedStyle(el).fontFamily : "none";
    });
    const q = await open(ctx, host, "/faktura/demo?case=mixed&guest");
    await q.waitForSelector("[data-public-pdf]");
    const pub = await q.evaluate(() => getComputedStyle(document.querySelector(".doc-items") || document.body).fontFamily);
    fonts[`${tag} editor preview`] = preview;
    fonts[`${tag} public invoice`] = pub;
    if (!UPDATE) {
      const want = JSON.parse(fs.readFileSync(FONTS, "utf8"));
      assert.equal(preview, want[`${tag} editor preview`], "editor preview font changed");
      assert.equal(pub, want[`${tag} public invoice`], "public invoice font changed");
    }
    await ctx.close();
  });

  for (const c of ["mixed", "cz", "settled"]) {
    await guard(`${tag}: public invoice (${c}) shows the right QR, downloads a PDF and reads only the public RPC`, async () => {
      const ctx = await fresh();
      const p = await open(ctx, host, `/faktura/demo?case=${c}&guest`);
      await p.waitForSelector("[data-public-pdf]");
      if (c === "settled") assert.equal(await p.locator(".doc-qr").count(), 0, "a settled invoice has no QR");
      else await p.waitForSelector(".doc-qr img");
      const [download] = await Promise.all([p.waitForEvent("download"), p.click("[data-public-pdf]")]);
      const file = await download.path();
      const head = fs.readFileSync(file).subarray(0, 5).toString("latin1");
      assert.equal(head, "%PDF-", "download is a PDF");
      assert.deepEqual(await log(p), ["get_public_invoice"]);
      await clean(p); await ctx.close();
    });
  }
}

/* Platform classes for work/native.css. Windows, Linux and Android must get none (owner decision D3). */
const UAS = {
  mac: ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", 1280, ["native-mac"]],
  iphone: ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", 390, ["native-ios"]],
  ipadMacUa: ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", 820, ["native-ios"]],
  windows: ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", 1280, []],
  android: ["Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", 390, []]
};
async function platforms(browser, host) {
  for (const [name, [userAgent, width, want]] of Object.entries(UAS)) {
    await guard(`platform ${name}: html gets ${want.join(", ") || "no native class"}; invoice paper keeps its font`, async () => {
      const ctx = await contextFor(browser, host, { width, userAgent });
      const p = await open(ctx, host, "/app?case=mixed");
      await p.waitForSelector("#newInvoice", { state: "attached" });
      const got = await p.evaluate(() => [...document.documentElement.classList].filter(c => c.startsWith("native-")));
      assert.deepEqual(got, want);
      await p.locator("#newInvoice").first().evaluate(b => b.click());
      await p.locator("#invoiceForm").waitFor();
      const paper = await p.evaluate(() => getComputedStyle(document.querySelector("#dialog .invoice-preview")).fontFamily);
      assert.equal(paper, "Inter, system-ui, sans-serif", "invoice paper font");
      await clean(p); await ctx.close();
    });
  }
}

(async () => {
  const server = await startServer();
  const engines = [["chromium", [390, 1280]]];
  if (process.env.WEBKIT_PATH) engines.push(["webkit", [390, 1280]]);
  else console.log("SKIP webkit: set WEBKIT_PATH to a Playwright WebKit build to run it");
  try {
    // One browser per width keeps memory low and isolates a crash to one set.
    for (const [engine, widths] of engines) for (const w of widths) {
      const browser = await launch(engine);
      try { await scenario(browser, server.host, w); }
      finally { await browser.close().catch(() => {}); }
    }
    const browser = await launch("chromium");
    try { await platforms(browser, server.host); } finally { await browser.close().catch(() => {}); }
  } finally { await server.close(); }
  if (UPDATE && results.every(r => r[0])) { fs.writeFileSync(FONTS, JSON.stringify(fonts, null, 1) + "\n"); console.log("wrote " + path.relative(ROOT, FONTS)); }
  const failed = results.filter(r => !r[0]).length;
  console.log(`${results.length - failed}/${results.length} guards passed`);
  process.exitCode = failed ? 1 : 0;
})();
