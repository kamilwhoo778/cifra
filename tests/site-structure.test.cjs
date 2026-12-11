const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { qrToolPage, templatePageHtml, COPY } = require("../work/landing/build-landing.js");

test("tool pages: one h1, own canonical, breadcrumb schema, app CTA", () => {
  for (const [html, p] of [[qrToolPage(COPY.cs), "/qr-platba/"], [templatePageHtml(COPY.cs), "/vzor-faktury/"], [qrToolPage(COPY.sk), "/sk/qr-platba/"], [templatePageHtml(COPY.sk), "/sk/vzor-faktury/"]]) {
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://nacas.pages.dev${p}">`));
    assert.match(html, /"BreadcrumbList"/);
    assert.match(html, /href="\/app\?mode=signup"/);
  }
});

test("QR generator runs from self-hosted libraries only", () => {
  const html = qrToolPage(COPY.sk);
  assert.match(html, /src="\/assets\/vendor\/qrcode-generator-1\.4\.4\.js"/);
  assert.match(html, /\/assets\/vendor\/bysquare-pay-4\.1\.4\.mjs/);
  assert.doesNotMatch(html, /https:\/\/(cdn|esm|unpkg)/);
});

test("app loads pinned, self-hosted libraries and lazy-loads PDF and Excel", () => {
  const app = fs.readFileSync("app.html", "utf8");
  assert.doesNotMatch(app, /cdn\.jsdelivr\.net|esm\.sh|unpkg\.com/);
  assert.match(app, /\/assets\/vendor\/supabase-2\.120\.0\.js/);
  assert.doesNotMatch(app, /<script src="[^"]*(jspdf|xlsx)/, "PDF/Excel libraries are not loaded upfront");
  assert.doesNotMatch(app, /NACAS_PDF_FONTS=\{/, "PDF fonts are not inlined in the app");
  assert.doesNotMatch(app, /id="cookieNotice"/);
  for (const f of ["supabase-2.120.0.js", "jspdf-2.5.1.umd.min.js", "xlsx-0.18.5.full.min.js", "bysquare-pay-4.1.4.mjs", "qrcode-generator-1.4.4.js", "pdf-fonts.js"]) assert.ok(fs.existsSync("assets/vendor/" + f), f);
});

test("only the public site is deployed: dist has no sources, tests or SQL", () => {
  assert.match(fs.readFileSync("wrangler.toml", "utf8"), /pages_build_output_dir = "dist"/);
  const build = fs.readFileSync("work/build.js", "utf8");
  for (const f of ["supabase", "work", "tests", "scripts", "outputs", ".hallmark", "README.md", "package.json"]) assert.doesNotMatch(build.match(/const keep=\[[^\]]*\]/)[0], new RegExp(`'${f.replace(".", "\\.")}'`));
});

test("security headers: CSP lets the app reach only its Supabase project", () => {
  const h = fs.readFileSync("_headers", "utf8");
  assert.match(h, /Strict-Transport-Security/);
  assert.match(h, /\/app\*\r?\n[\s\S]*?connect-src 'self' https:\/\/qgmqnlanawwlhfnouofr\.supabase\.co/);
  assert.match(fs.readFileSync("work/cifra-core.js", "utf8"), /qgmqnlanawwlhfnouofr\.supabase\.co/);
});

test("one brand mark everywhere", () => {
  const app = fs.readFileSync("work/cifra-premium-rebuild.html", "utf8");
  assert.match(app, /class="brand-logo" src="__NACAS_LOGO__"/);
  assert.doesNotMatch(fs.readFileSync("brand.css", "utf8"), /\.brand::before/);
  assert.ok(fs.existsSync("favicon.svg"));
});

test("app: screens have addresses, Ctrl+K search and one design system", () => {
  const app = fs.readFileSync("app.html", "utf8");
  assert.match(app, /faktura\/"\s*\+\s*id/);
  assert.match(app, /class="cmdk-panel"/);
  assert.match(app, /--r-control:\s*10px/);
  assert.doesNotMatch(app, /ui-monospace/);
});

test("invoice document: no status pill or app mark, legal dates and supplier check", () => {
  const doc = fs.readFileSync("work/invoice-doc.js", "utf8");
  assert.match(doc, /Dátum dodania/);
  assert.match(doc, /Dodávateľ nie je platiteľom DPH/);
  assert.match(doc, /function profileReady/);
  assert.doesNotMatch(doc, /invoice-status|brandMark|NACAS_BRAND_ICON/);
  assert.match(fs.readFileSync("app.html", "utf8"), /doc-pay-info/);
});

test("invoice legal fields and smooth flows are wired", () => {
  const core = fs.readFileSync("work/cifra-core.js", "utf8");
  assert.match(core, /delivered_on:inv\.delivered_on\|\|inv\.issued_on/);
  assert.match(core, /name="registry"/);
  assert.match(fs.readFileSync("supabase/migrations/20261210_invoice_legal_fields.sql", "utf8"), /add column if not exists delivered_on date/);
  const app = fs.readFileSync("app.html", "utf8");
  assert.match(app, /invoice-preview-doc/);
  assert.match(app, /undo-toast/);
  assert.match(app, /invoice-draft/);
});

test("Czech is the main version at /, Slovak under /sk/, old /cz/ links redirect", () => {
  const home = fs.readFileSync("index.html", "utf8");
  assert.match(home, /<html lang="cs">/);
  assert.match(fs.readFileSync("sk/index.html", "utf8"), /<html lang="sk">/);
  assert.match(fs.readFileSync("_redirects", "utf8"), /^\/cz\/\*\s+\/:splat\s+301/m);
  assert.doesNotMatch(home, /track-early|dní před splatností/);
});

test("deploy output keeps the Slovak pages", () => {
  assert.match(fs.readFileSync("work/build.js", "utf8"), /const keep=\[[^\]]*'sk'/);
});

test("landing: motion is tokenised, gated by reduced motion, and the section headings are revealable", () => {
  const home = fs.readFileSync("index.html", "utf8");
  const css = home.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(home, /class="track"|class="final"/);
  for (const t of ["--dur-micro", "--dur-comp", "--dur-layout", "--dur-edit", "--ease-out", "--ease-in", "--ease-move", "--step"]) assert.ok(css.includes(t + ":"), t);
  // reduced motion: tokens collapse and the reveal class is never set, so every heading and step stays visible
  assert.match(css, /prefers-reduced-motion:\s*reduce\)\{:root\{--dur-micro:\.01ms/);
  assert.match(home, /<script>if\(!matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches&&"IntersectionObserver"in window\)document\.documentElement\.classList\.add\("rv"\)<\/script>/);
  // regression: `is-in` lands on the observed element (or its parent), so the word mask must open for any ancestor with it
  assert.match(css, /\.rv \.is-in \.w>span/);
  assert.doesNotMatch(css, /\.rv h2\.is-in/);
  assert.match(home, /class="split"/);
  assert.doesNotMatch(home, /scroll-snap|wheel|position:\s*sticky[^}]*pin/i, "no scroll hijacking");
});

test("landing: anchors and QR toggle follow the page language", () => {
  const cs = fs.readFileSync("index.html", "utf8"), sk = fs.readFileSync("sk/index.html", "utf8");
  for (const id of ["jak-to-funguje", "cena", "otazky", "ochrana-udaju"]) assert.match(cs, new RegExp(`id="${id}"`), id);
  assert.doesNotMatch(cs, /id="funkcie"|id="ochrana-udajov"|href="[^"]*#funkcie"/);
  for (const id of ["ako-to-funguje", "cena", "otazky", "ochrana-udajov"]) assert.match(sk, new RegExp(`id="${id}"`), id);
  assert.match(cs, /<a href="\/#jak-to-funguje">Jak to funguje<\/a>/, "nav label matches the section it opens");
  const order = (html) => [...html.matchAll(/<button type="button" data-qr="(\w+)"/g)].map((m) => m[1]).join();
  assert.equal(order(cs), "cz,sk");
  assert.equal(order(sk), "sk,cz");
});

test("landing hero: static markup is the finished state; choreography is gated, once, transform/opacity only", () => {
  for (const [file, lang] of [["index.html", "cs"], ["sk/index.html", "sk"]]) {
    const html = fs.readFileSync(file, "utf8");
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    const demo = html.match(/<figure class="demo">[\s\S]*?<\/figure>/)[0];
    assert.match(demo, /chip-waiting/);
    assert.match(demo, /chip-paid/);
    assert.match(demo, /class="tl"[^>]*aria-hidden="true"/);
    assert.equal((demo.match(/class="qf"/g) || []).length, 1, "finder patterns are their own path");
    assert.match(demo, lang === "cs" ? /Uhrazená 9\. 12\./ : /Uhradená 9\. 12\./);
    assert.doesNotMatch(demo, /fetch|XMLHttpRequest|supabase/i, "demo data only, no backend");
    // base (non-.rv) rules show the final state: waiting chip hidden, paid chip visible
    assert.match(css, /\.doc-status \.chip-waiting\{opacity:0\}/);
    // every hero keyframe animates only opacity and transform
    const frames = [...css.matchAll(/@keyframes (a-[\w-]+)\{((?:[^{}]*\{[^{}]*\})+)\}/g)];
    assert.ok(frames.length >= 8, "hero keyframes present");
    for (const [, name, body] of frames) {
      for (const [, props] of body.matchAll(/\{([^{}]*)\}/g)) for (const decl of props.split(";").filter(Boolean)) assert.match(decl.split(":")[0].trim(), /^(opacity|transform)$/, `${name}: ${decl}`);
    }
    // plays once, only under .rv (motion allowed), never loops
    for (const m of css.matchAll(/\.rv \.demo[^{]*\{[^}]*animation:[^}]*\}/g)) assert.doesNotMatch(m[0], /infinite/);
    assert.match(css, /\.rv :is\(\.demo,\.qr-card\)\{--ps:paused\}/);
    assert.match(html, /is-go/);
  }
});

test("landing micro-interactions: hover only for real hover, scan moment gated, toggle thumb and menu wiring", () => {
  for (const file of ["index.html", "sk/index.html"]) {
    const html = fs.readFileSync(file, "utf8");
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    // hover feedback lives only inside (hover:hover); no :hover rule outside it except in that block
    const outside = css.replace(/@media \(hover:hover\)\{(?:[^{}]*\{[^{}]*\})*\}/, "");
    assert.doesNotMatch(outside, /:hover/, "hover rules must be inside @media (hover:hover)");
    assert.match(html, /class="seg" data-i="0"/);
    assert.match(css, /\.seg\[data-i="1"\]::before\{transform:translateX\(100%\)\}/);
    assert.match(html, /class="qr-scan" aria-hidden="true"/);
    assert.match(html, /nav\.classList\.toggle\("is-menu",o\)/);
    // the QR scan keyframes also animate transform/opacity only (checked by the hero test), and nothing pins or hijacks scroll
    assert.doesNotMatch(css, /scroll-snap|animation-timeline|position:sticky;top:0;height/);
    // FAQ accordion is progressive enhancement: unsupported browsers keep the native toggle
    assert.match(css, /\.faq details::details-content\{block-size:0;overflow:clip/);
  }
});

test("landing: no caption below 13px", () => {
  const css = fs.readFileSync("index.html", "utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css, /font-size:(?:1[0-2]|[0-9])px/);
});

test("app: professional layer is built in (account menu prefs, overdue status, dashboard summary, customer picker)", () => {
  const build = fs.readFileSync("work/build.js", "utf8");
  assert.match(build, /work\/app-pro\.js/);
  assert.match(build, /work\/app-pro\.css/);
  const app = fs.readFileSync("app.html", "utf8");
  for (const marker of ["pm-prefs", "pro-summary", "cust-pop", "export-menu", "baseSync = syncRuntimeCopyV4"]) assert.ok(app.includes(marker), marker);
  assert.match(app, /\.top-actions > \.prefs \{ display: none !important; \}/);
});
