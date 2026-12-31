/* Screenshots of the landing and sign-in for the redesign (light/dark, 1440x900 and 390x844).
     node scripts/ui/probe-landing.cjs [--out=<dir>] [--path=/] [--scroll=0,0.2,...] [--name=prefix]
   Run after `npm run build`. Uses the local harness (loopback only). */
const fs = require("node:fs");
const path = require("node:path");
const { startServer, launch } = require("./harness.cjs");

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || "").slice(k.length + 3) || d;
const OUT = arg("out", path.join(__dirname, "..", "..", "docs", "redesign", "shots", "landing"));
const PAGE = arg("path", "/");
const NAME = arg("name", "landing");
const SCROLLS = arg("scroll", "0").split(",").map(Number);
const SIZES = arg("sizes", "1440x900,390x844").split(",").map(s => s.split("x").map(Number));
const THEMES = arg("themes", "light,dark").split(",");
const WAIT = Number(arg("wait", "900"));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer();
  const browser = await launch();
  try {
    for (const [width, height] of SIZES) for (const theme of THEMES) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme,
        isMobile: width < 600, hasTouch: width < 600 });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(server.host + PAGE, { waitUntil: "load" });
      await page.waitForTimeout(WAIT);
      for (const s of SCROLLS) {
        if (s) {
          await page.evaluate(f => scrollTo(0, f < 1.0001 ? (document.documentElement.scrollHeight - innerHeight) * f : f), s);
          await page.waitForTimeout(WAIT);
        }
        const file = path.join(OUT, `${NAME}-${theme}-${width}${SCROLLS.length > 1 ? "-" + String(s).replace(".", "_") : ""}.png`);
        await page.screenshot({ path: file });
        console.log(file);
      }
      if (errors.length) console.log("page errors:", errors.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); await server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
