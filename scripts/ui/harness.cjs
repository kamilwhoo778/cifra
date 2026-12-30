/* Local browser harness for the UI guards and screenshots. Run after `npm run build`.
   All data comes from scripts/ui/fixture.js (fictitious). The server binds to loopback, and every
   non-local request is aborted or mocked. Uses an installed browser; nothing is downloaded:
     CHROMIUM_PATH=<chrome or edge executable>   (otherwise the installed Chrome, then Edge)
     WEBKIT_PATH=<playwright webkit executable>  (optional; WebKit runs only when set) */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright-core");

const ROOT = path.resolve(__dirname, "..", "..");
const DIST = path.join(ROOT, "dist");
const FIXTURE = fs.readFileSync(path.join(__dirname, "fixture.js"), "utf8");
/* Test-only 2FA stub, added on top of the fixture when the URL has ?mfa.
   It records calls in testApi.log like the rest of the fixture. */
const MFA_STUB = `;(()=>{const p=new URLSearchParams(location.search);if(!p.has("mfa"))return;
const make=window.supabase.createClient;window.supabase.createClient=(...a)=>{const c=make(...a),log=k=>testApi.log.push({key:k});
c.auth.mfa={getAuthenticatorAssuranceLevel:async()=>(log("mfa:aal"),{data:{currentLevel:"aal1",nextLevel:p.get("mfa")==="required"?"aal2":"aal1"},error:null}),
listFactors:async()=>(log("mfa:list"),{data:{totp:[{id:"f1",friendly_name:"Načas",status:"verified"}],all:[]},error:null}),
challengeAndVerify:async({code})=>(testApi.log.push({key:"mfa:verify",args:{code}}),{data:{},error:null}),
enroll:async()=>(log("mfa:enroll"),{data:null,error:{message:"not in tests"}}),unenroll:async()=>(log("mfa:unenroll"),{data:{},error:null})};return c}})();`;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".webmanifest": "application/manifest+json" };

function startServer() {
  if (!fs.existsSync(path.join(DIST, "app.html"))) throw new Error("dist/app.html missing: run `npm run build` first");
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/app" || p === "/kontakt" || p.startsWith("/app/") || p.startsWith("/faktura/")) p = "/app.html";
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(DIST, p);
    if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () =>
    resolve({ host: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r)) })));
}

function chromiumPath() {
  const candidates = [process.env.CHROMIUM_PATH, process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  return candidates.find(p => p && fs.existsSync(p));
}

async function launch(engine = "chromium") {
  if (engine === "webkit") return webkit.launch({ executablePath: process.env.WEBKIT_PATH });
  const executablePath = chromiumPath();
  if (!executablePath) throw new Error("No Chrome or Edge found: set CHROMIUM_PATH");
  return chromium.launch({ executablePath, args: ["--disable-gpu", "--disable-extensions"] });
}

/* One browser context per call; options: width, height, locale ("SK" | "CZ"), dark, userAgent. */
async function contextFor(browser, host, { width = 1280, height = 900, locale = "SK", dark = false, userAgent, reducedMotion } = {}) {
  const mobile = width < 960;
  const ctx = await browser.newContext({ viewport: { width, height }, locale: locale === "CZ" ? "cs-CZ" : "sk-SK",
    isMobile: mobile && browser.browserType().name() === "chromium", hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    serviceWorkers: "block", acceptDownloads: true, colorScheme: dark ? "dark" : "light", reducedMotion, ...(userAgent ? { userAgent } : {}) });
  // Dark mode comes from colorScheme: the app follows the system theme by default (work/desk-charts.js theme()).
  await ctx.addInitScript(loc => localStorage.setItem("cifra-locale", loc), locale);
  await ctx.route("**/*", route => {
    const url = route.request().url();
    if (!url.startsWith(host + "/")) return route.abort();
    if (url.includes("supabase-")) return route.fulfill({ contentType: "application/javascript", body: FIXTURE + MFA_STUB });
    if (url.includes("/api/eur-czk")) return route.fulfill({ json: { date: new Date().toISOString().slice(0, 10), czk: 24.495 } });
    if (url.includes("/api/firma?")) return route.fulfill({ status: 404, json: {} });
    return route.continue();
  });
  return ctx;
}

async function open(ctx, host, url) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", e => page.errors.push(String(e)));
  page.setDefaultTimeout(8000);
  await page.goto(host + url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const nav = (page, name) => page.locator(`[data-nav=${name}]`).first().evaluate(b => b.click());
const connection = (page, online) => page.evaluate(on => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: on });
  dispatchEvent(new Event(on ? "online" : "offline"));
}, online);

module.exports = { ROOT, startServer, launch, contextFor, open, nav, connection, chromiumPath };
