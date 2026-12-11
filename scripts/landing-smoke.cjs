/* Načas · prehliadačový smoke test landingu (voliteľný, nie je súčasťou `npm run verify`).
   Spustí lokálny statický server nad koreňom repozitára a v Chromiu overí: bez konzolových chýb a horizontálneho scrollu,
   všetky nadpisy sekcií sú odkryté, QR prepínač a menu fungujú, hero sa dohrá, obmedzený pohyb ukáže hotovú kartu.
   Playwright nie je závislosť repozitára: ak ho nenájde, skript sa preskočí (exit 0). Použitie: npm run build && npm run smoke:landing */
const http = require("http");
const fs = require("fs");
const path = require("path");

let chromium;
try { ({ chromium } = require("playwright")); } catch { console.log("smoke:landing preskočený (Playwright nie je nainštalovaný)"); process.exit(0); }

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

const failures = [];
const check = (ok, msg) => { console.log((ok ? "  ok   " : "  FAIL ") + msg); if (!ok) failures.push(msg); };

async function open(browser, base, url, { w, h, mobile = false, reduced = false }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => errors.push("requestfailed " + r.url()));
  await page.goto(base + url, { waitUntil: "networkidle" });
  return { ctx, page, errors };
}

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  try {
    for (const [url, lang, first] of [["/", "cs", "cz"], ["/sk/", "sk", "sk"]]) {
      for (const [w, h, mobile] of [[1440, 900, false], [375, 812, true], [390, 844, true], [430, 932, true]]) {
        console.log(`${lang} ${w}px`);
        const { ctx, page, errors } = await open(browser, base, url, { w, h, mobile });
        check(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, "bez horizontálneho scrollu");
        const H = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < H; y += h / 2) { await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await page.waitForTimeout(150); }
        await page.waitForTimeout(1000);
        const hidden = await page.evaluate(() => [...document.querySelectorAll(".section h2,.band-dark h2")].filter((el) => [...el.querySelectorAll(".w>span")].some((s) => Math.abs(new DOMMatrix(getComputedStyle(s).transform).m42) > 1)).map((el) => el.textContent.trim()));
        check(hidden.length === 0, "všetky nadpisy sekcií sú odkryté" + (hidden.length ? " (skryté: " + hidden.join(", ") + ")" : ""));
        check(await page.evaluate(() => [...document.querySelectorAll(".seg button")].map((b) => b.dataset.qr)[0]) === first, "QR prepínač začína krajinou stránky (" + first + ")");
        await page.click('.seg button[aria-pressed="false"]');
        check(await page.evaluate(() => document.querySelector(".seg").dataset.i) === "1", "QR prepínač posunie jazdec");
        if (mobile) {
          await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
          await page.tap(".menu-btn");
          await page.waitForTimeout(500);
          check(await page.getAttribute(".menu-btn", "aria-expanded") === "true", "menu sa otvorí");
          await page.keyboard.press("Escape");
          check(await page.getAttribute(".menu-btn", "aria-expanded") === "false", "Escape menu zavrie");
        }
        check(errors.length === 0, "bez chýb v konzole" + (errors.length ? ": " + errors.join(" | ") : ""));
        await ctx.close();
      }
    }

    console.log("hero sa dohrá a skončí");
    {
      const { ctx, page } = await open(browser, base, "/", { w: 1440, h: 900 });
      await page.waitForFunction(() => document.querySelector(".demo").classList.contains("is-done"), null, { timeout: 8000 }).then(() => check(true, "hero má is-done"), () => check(false, "hero nedobehlo do 8 s"));
      check(await page.evaluate(() => window.getComputedStyle(document.querySelector(".chip-paid")).opacity) === "1", "na konci je vidno „Uhrazená“");
      await ctx.close();
    }

    console.log("obmedzený pohyb");
    for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
      const { ctx, page, errors } = await open(browser, base, "/", { w, h, mobile, reduced: true });
      const st = await page.evaluate(() => ({ rv: document.documentElement.classList.contains("rv"), anims: document.getAnimations().length, waiting: getComputedStyle(document.querySelector(".chip-waiting")).opacity, paid: getComputedStyle(document.querySelector(".chip-paid")).opacity }));
      check(!st.rv && st.anims === 0, `${w}px: žiadny pohyb (rv=${st.rv}, animácie=${st.anims})`);
      check(st.paid === "1" && st.waiting === "0", `${w}px: karta je v hotovom stave`);
      check(errors.length === 0, `${w}px: bez chýb v konzole`);
      await ctx.close();
    }

    console.log("nástroje");
    for (const url of ["/qr-platba/", "/vzor-faktury/", "/sk/qr-platba/", "/sk/vzor-faktury/"]) {
      const { ctx, page, errors } = await open(browser, base, url, { w: 390, h: 844, mobile: true });
      check(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0 && errors.length === 0, `${url} bez scrollu a chýb`);
      if (url.endsWith("qr-platba/")) {
        const before = await page.evaluate(() => getComputedStyle(document.querySelector(".seg-light"), "::before").transform);
        await page.click(".seg-light label:nth-child(2)");
        await page.waitForTimeout(500);
        const after = await page.evaluate(() => getComputedStyle(document.querySelector(".seg-light"), "::before").transform);
        check(before !== after, `${url} jazdec prepínača krajiny sa posunie`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) { console.error(`\n${failures.length} kontrol zlyhalo`); process.exit(1); }
  console.log("\nsmoke:landing OK");
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
