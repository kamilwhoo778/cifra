/* Načas · generátor statického marketingového webu:
   landing CZ (/) a SK (/sk/), nástroje /qr-platba/, /vzor-faktury/ a ich SK verzie pod /sk/, 404, robots.txt a sitemap.xml.
   Volá ho work/build.js. Bez frameworku: čisté HTML, CSS inline, pár kB JavaScriptu. */
const fs = require("fs");
const path = require("path");
const BASE = require("./copy.js");
const EXTRA = require("./copy-extra.js");

const SITE = "https://nacas.pages.dev";
const ROOT = path.join(__dirname, "..", "..");
const COPY = {};
for (const k of Object.keys(BASE)) {
  const b = BASE[k], e = EXTRA[k];
  COPY[k] = { ...b, ...e, nav: { ...b.nav, ...e.nav }, footer: { ...b.footer, ...e.footer } };
}
/* Menej je viac: krátky hero, dve funkcie + QR, 4 body v cene, 4 otázky. */
const LEAD = {
  sk: "Vyplníš odberateľa a položky, Načas doplní QR platbu, DPH aj splatnosť. Klient zaplatí jedným naskenovaním v banke.",
  cs: "Vyplníš odběratele a položky, Načas doplní QR platbu, DPH i splatnost. Klient zaplatí jedním naskenováním v bance."
};
for (const k of Object.keys(COPY)) {
  const c = COPY[k];
  c.hero = { ...c.hero, lead: LEAD[k] || c.hero.lead };
  c.features = { ...c.features, items: c.features.items.filter((it) => it.id !== "financie") };
  c.pricing = { ...c.pricing, items: c.pricing.items.slice(0, 4) };
  c.faq = { ...c.faq, items: [0, 1, 3, 4].map((i) => c.faq.items[i]).filter(Boolean) };
}
/* CZ vzor faktúry: rovnaké zákonné body, české poradie a nadpisy. */
{ const sk = COPY.sk.templatePage, cz = COPY.cs.templatePage;
  if (cz && !cz.sections) cz.sections = cz.sectionOrder.map((i) => ({ ...sk.sections[i], h2: cz.sectionTitles[i] })); }
/* Kotvy nesú jazyk stránky: česká verzia nemá slovenské id a odkaz v menu sedí s nadpisom sekcie. */
const ANCHOR = {
  sk: { how: "ako-to-funguje", price: "cena", faq: "otazky", privacy: "ochrana-udajov" },
  cs: { how: "jak-to-funguje", price: "cena", faq: "otazky", privacy: "ochrana-udaju" }
};
/* Staré odkazy (#funkcie, na české stránke #ochrana-udajov) po prechode na nové kotvy ďalej fungujú. */
const LEGACY = { sk: { funkcie: ANCHOR.sk.how }, cs: { funkcie: ANCHOR.cs.how, "ochrana-udajov": ANCHOR.cs.privacy } };
const TOOL_ALT = {
qr: { sk: "/sk/qr-platba/", cs: "/qr-platba/" }, tpl: { sk: "/sk/vzor-faktury/", cs: "/vzor-faktury/" } };
const MOTION = fs.readFileSync(path.join(__dirname, "motion.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").trim();
const css = fs.readFileSync(path.join(__dirname, "landing.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").trim();
/* Slovenská a česká typografia: jednopísmenové predložky a spojky nenechávame na konci riadka. */
const typo = (v) => String(v).replace(/(^|[\s(])([kKsSvVzZaAiIoOuU])\s+/g, "$1$2\u00a0");
const esc = (v) => typo(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const ICON = {
  arrow: '<svg class="arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3h8l4 4v14H6z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M14 3v4h4M9 12h6M9 16h6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>'
};

function logoSvg() {
  let svg = fs.readFileSync(path.join(ROOT, "assets/brand/nacas-logo.svg"), "utf8");
  svg = svg.replace(/<title[\s\S]*?<\/title>/, "").replace(/<desc[\s\S]*?<\/desc>/, "")
    .replace(/\srole="img"/, "").replace(/\saria-labelledby="[^"]*"/, "")
    .replace(/fill="#172033"/g, 'fill="currentColor"')
    .replace("<svg ", '<svg aria-hidden="true" focusable="false" ');
  return svg.replace(/\s+/g, " ").trim();
}

/* Dekoratívny QR vzor (nie je skenovateľný – na stránke je označený ako ukážka). */
function qrSvg(seed, label) {
  const n = 25, cells = [];
  let x = seed >>> 0;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const sep = (r, c) => [[0, 0], [0, n - 8], [n - 8, 0]].some(([fr, fc]) => r >= fr && r < fr + 8 && c >= fc && c < fc + 8);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (sep(r, c)) continue;
    if (r === 6 || c === 6) { if ((r + c) % 2 === 0) cells.push(`M${c} ${r}h1v1h-1z`); continue; }
    if (rnd() > 0.52) cells.push(`M${c} ${r}h1v1h-1z`);
  }
  const f = (r, c) => `M${c} ${r}h7v7h-7zM${c + 1} ${r + 1}v5h5v-5zM${c + 2} ${r + 2}h3v3h-3z`;
  return `<svg class="qr" viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="${attr(label)}" shape-rendering="crispEdges" fill="#172033"><path class="qf" fill-rule="evenodd" d="${f(0, 0)}${f(0, n - 7)}${f(n - 7, 0)}"/><path class="qd" d="${cells.join("")}"/></svg>`;
}

const ld = (data) => data.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`).join("");
const ORG = { "@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", name: "Načas", url: SITE + "/", logo: SITE + "/assets/brand/nacas-logo.svg", email: "kamil.hortik@gmail.com" };
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + url })) });

function landingLd(t) {
  const url = SITE + t.path;
  return ld([
    ORG,
    { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#web", name: "Načas", url: SITE + "/", inLanguage: ["sk", "cs"], publisher: { "@id": SITE + "/#org" } },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Načas", url, applicationCategory: "BusinessApplication", applicationSubCategory: t.lang === "cs" ? "Fakturace" : "Fakturácia", operatingSystem: "Web", inLanguage: t.lang, description: t.description, offers: { "@type": "Offer", price: "0", priceCurrency: t.lang === "cs" ? "CZK" : "EUR" }, publisher: { "@id": SITE + "/#org" } },
    { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: t.lang, mainEntity: t.faq.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  ]);
}

function head(t, { title, description, canonical, noindex = false, alternates = true, schema = "" }) {
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<script>if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&"IntersectionObserver"in window)document.documentElement.classList.add("rv")</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">${alternates && typeof alternates === "object" ? `
<link rel="alternate" hreflang="sk" href="${SITE}${alternates.sk}">
<link rel="alternate" hreflang="cs" href="${SITE}${alternates.cs}">
<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.cs}">` : alternates ? `
<link rel="alternate" hreflang="cs" href="${SITE}/">
<link rel="alternate" hreflang="sk" href="${SITE}/sk/">
<link rel="alternate" hreflang="x-default" href="${SITE}/">` : ""}`}
<meta name="theme-color" content="#f6f5f1">
<meta name="color-scheme" content="light">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Načas">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical || SITE + "/"}">
<meta property="og:image" content="${SITE}/assets/og-${t.lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.hero.h1)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/instrument-sans-latin-ext-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-skcz-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
${schema}
</head>`;
}

function nav(t) {
  const n = t.nav, home = t.path, other = t.lang === "sk" ? "cs" : "sk";
  const A = ANCHOR[t.lang];
  const links = [[home + "#" + A.how, t.features.h2], [home + "#" + A.price, n.pricing], [home + "#" + A.faq, n.faq]];
  return `<a class="skip" href="#obsah">${esc(t.skip)}</a>
<header class="nav" data-nav>
  <div class="wrap nav-inner">
    <a class="logo" href="${home}" aria-label="Načas">${logoSvg()}</a>
    <ul class="nav-links">${links.map(([h, l]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}</ul>
    <div class="nav-actions">
      <a class="lang" href="${t.other}" hreflang="${other}" lang="${other}">${t.otherLabel}</a>
      <a class="nav-login" href="/app?mode=login" data-guest>${esc(n.login)}</a>
      <a class="btn btn-primary btn-small" href="/app?mode=signup" data-cta>${esc(n.signup)}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="${esc(n.menu)}" data-label-open="${esc(n.menu)}" data-label-close="${esc(n.close)}"><span></span><span></span></button>
    </div>
  </div>
  <nav class="sheet" id="menu" aria-label="${esc(n.menu)}">
    <ul>${links.map(([h, l]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}<li><a href="${t.other}" lang="${other}">${t.lang === "sk" ? "Česky" : "Slovensky"}</a></li></ul>
    <div class="sheet-actions">
      <a class="btn btn-secondary" href="/app?mode=login" data-guest>${esc(n.login)}</a>
      <a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(n.signup)}</a>
    </div>
  </nav>
</header>`;
}

/* Karta faktúry v hero. Základ (bez JS a pri obmedzenom pohybe) je konečný stav: všetko vyplnené, QR na mieste, „Uhrazená“.
   Class fx = hodnota, ktorú Načas doplní (animácia ju nahradí zástupným pruhom), --g = poradie vo vyplňovaní. */
function invoiceDoc(t) {
  const d = t.demo, cz = t.lang === "cs", due = d.dueDate.replace(/\s*20\d\d$/, "");
  const fx = (g, c = "") => `class="${c}fx" style="--g:${g}"`;
  return `<div class="paper-stack"><div class="sheet-doc" role="img" aria-label="${attr(d.aria)}">
        <div class="doc-head">
          <div><span class="doc-kicker">${esc(d.invoice)}</span><strong class="doc-no num">${esc(d.number)}</strong></div>
          <div class="doc-status"><span class="chip chip-waiting">${esc(d.waiting)}</span><span class="chip chip-paid">${esc(d.paid)}</span></div>
        </div>
        <div class="doc-parties"><div>${cz ? "Dodavatel" : "Dodávateľ"}<strong>${cz ? "Tvoje firma" : "Tvoja firma"}</strong></div><div>${cz ? "Odběratel" : "Odberateľ"}<strong ${fx(0)}>${esc(d.client)}</strong></div></div>
        <div class="doc-line"><span ${fx(1)}>${esc(d.item)}</span><span ${fx(1, "num ")}>${esc(d.amount)}</span></div>
        <div class="doc-foot">
          <div class="doc-meta"><span>${esc(d.due)} <span ${fx(2, "num ")}>${esc(d.dueDate)}</span> · <span ${fx(2, "num ")}>${esc(d.vs)}</span></span><span>${esc(d.total)}<strong ${fx(3, "doc-total num ")}>${esc(d.amount)}</strong></span></div>
          <div class="qr-wrap">${qrSvg(cz ? 77 : 42, d.qr)}<span class="qr-cap">${esc(d.qr)}</span></div>
        </div>
        <div class="tl" aria-hidden="true">
          <span class="tl-paid" data-last>${esc(d.paidLabel)} ${esc(d.paidDate)}</span>
          <div class="tl-line"><i class="tl-base"></i><i class="tl-fill"><b></b></i><div class="tl-rail"><span class="dial"><i class="hand"></i></span></div></div>
          <div class="tl-ends"><span>${esc(d.issued)} ${esc(d.issuedDate)}</span><span>${esc(d.due)} ${esc(due)}</span></div>
        </div>
      </div></div>`;
}

function hero(t) {
  const d = t.demo;
  const h1 = esc(t.hero.h1).replace(/Načas\.$/, '<span class="stop">Načas.</span>');
  return `<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div>
      <h1 id="hero-title">${h1}</h1>
      <p class="lead">${esc(t.hero.lead)}</p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(t.hero.cta)}${ICON.arrow}</a>
      </div>
      <p class="hero-note">${ICON.check}${esc(t.hero.note)}</p>
    </div>
    <figure class="demo">
      ${invoiceDoc(t)}
    </figure>
  </div>
</section>`;
}

function featurePanels(t) {
  const f = t.features, d = t.demo, cz = t.lang === "cs";
  const invoicePanel = `<div class="panel">
    <div class="mini-pick" aria-hidden="true"><span class="pick on">${esc(d.client)}</span><span class="pick">Studio Sever</span><span class="pick">${cz ? "Jan Horák" : "Ján Horák"}</span></div>
    <div class="mini-rows">
      <div class="mini-row"><span>${esc(d.item)}</span><b class="num">${esc(d.amount)}</b></div>
      <div class="mini-row"><span>DPH 0 %</span><b class="num">${cz ? "0,00 Kč" : "0,00 €"}</b></div>
      <div class="mini-row total"><span>${esc(d.total)}</span><b class="num">${esc(d.amount)}</b></div>
    </div>
  </div>`;
  const statusPanel = `<div class="panel">${f.statusRows.map(([no, who, st, label, amt]) => `<div class="status-row"><div><b class="num">${esc(no)}</b><br><small>${esc(who)}</small></div><div class="right"><span class="num">${esc(amt)}</span><span class="chip chip-${st}">${esc(label)}</span></div></div>`).join("")}</div>`;
  const bars = [38, 52, 44, 61, 57, 72, 66, 80, 74, 88, 70, 92];
  const finPanel = `<div class="panel"><dl class="fin">${f.finance.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl><div class="bars" aria-hidden="true">${bars.map((h, i) => `<span${i === bars.length - 1 ? ' class="on"' : ""} style="height:${h}%"></span>`).join("")}</div></div>`;
  return { faktura: invoicePanel, stav: statusPanel, financie: finPanel };
}

function qrBand(t) {
  const f = t.features, b = t.qrBand, cz = t.lang === "cs";
  const first = cz ? "cz" : "sk";
  const q = (k) => (k === "cz" ? f.qrCz : f.qrSk);
  const data = (k, seed) => attr(JSON.stringify({ ...q(k), svg: qrSvg(seed, f.qrSample + ": " + q(k).name) }));
  return `<section class="band-dark" id="qr-platba" aria-labelledby="qr-title">
  <div class="wrap band-grid">
    <div>
      <h2 id="qr-title">${esc(b.h2)}</h2>
      <p>${esc(b.p)}</p>
      <div class="seg" data-i="0" role="group" aria-label="${attr(f.qrToggle)}">
        ${[first, first === "sk" ? "cz" : "sk"].map((k) => `<button type="button" data-qr="${k}" aria-pressed="${first === k}">${esc(f[k])}</button>`).join("\n        ")}
      </div>
      <div><a class="link" href="${t.qrPage.path}">${esc(b.link)}${ICON.arrow}</a></div>
    </div>
    <div class="qr-card" data-qr-demo data-sk="${data("sk", 42)}" data-cz="${data("cz", 77)}">
      <div class="qr-box"><div data-swap data-qr-svg>${qrSvg(first === "cz" ? 77 : 42, f.qrSample + ": " + q(first).name)}</div><i class="qr-scan" aria-hidden="true"></i></div>
      <dl data-swap>
        <div><dt>Formát</dt><dd class="fx" style="--g:0" data-k="name">${esc(q(first).name)}</dd></div>
        <div><dt>${cz ? "Částka" : "Suma"}</dt><dd class="fx" style="--g:1" data-k="cur">${esc(q(first).cur)}</dd></div>
        <div><dt>Účet</dt><dd class="fx" style="--g:2" data-k="acc">${esc(q(first).acc)}</dd></div>
        <div><dt>${cz ? "Variabilní symbol" : "Variabilný symbol"}</dt><dd class="fx" style="--g:3" data-last>20260142</dd></div>
      </dl>
      <span class="qr-cap">${esc(f.qrSample)}</span>
    </div>
  </div>
</section>`;
}

function page(t) {
  const f = t.features, p = t.pricing, A = ANCHOR[t.lang];
  const items = f.items.filter((it) => it.id !== "qr-platba");
  return `${head(t, { title: t.title, description: t.description, canonical: SITE + t.path, schema: landingLd(t) })}
<body>
${nav(t)}
<main id="obsah">
${hero(t)}
<section class="section" id="${A.how}" aria-labelledby="${A.how}-title">
  <div class="wrap">
    <h2 id="${A.how}-title">${esc(f.h2)}</h2>
    <ol class="steps">${t.steps.items.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>
  </div>
</section>
${qrBand(t)}
<section class="section" id="${A.price}" aria-labelledby="${A.price}-title">
  <div class="wrap">
    <div class="split">
      <div><h2 id="${A.price}-title">${esc(p.h2)}</h2><p class="price num">${esc(p.price)}</p><p class="price-per">${esc(p.per)}</p><a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(p.cta)}${ICON.arrow}</a></div>
      <div><p class="price-lead">${esc(p.lead)}</p><ul class="checks">${p.items.map((i) => `<li>${ICON.check}<span>${esc(i)}</span></li>`).join("")}</ul></div>
    </div>
  </div>
</section>
<section class="section section-warm" id="${A.faq}" aria-labelledby="${A.faq}-title">
  <div class="wrap">
    <div class="split">
      <div><h2 id="${A.faq}-title">${esc(t.faq.h2)}</h2><p class="split-note">${esc(t.lang === "cs" ? "Nenašel jsi odpověď?" : "Nenašiel si odpoveď?")} <a href="mailto:kamil.hortik@gmail.com">${esc(t.lang === "cs" ? "Napiš nám" : "Napíš nám")}</a>.</p></div>
      <div class="faq">${t.faq.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
      <details class="privacy" id="${A.privacy}">
        <summary>${esc(t.trust.privacyTitle)}</summary>
        ${t.trust.privacy.map((s) => `<p>${esc(s)}</p>`).join("")}
        <p>${esc(t.trust.contact)} <a href="mailto:kamil.hortik@gmail.com">kamil.hortik@gmail.com</a>.</p>
      </details></div>
    </div>
  </div>
</section>
</main>
<div class="cta-bar" data-cta-bar aria-hidden="true"><a class="btn btn-primary" href="/app?mode=signup" data-cta tabindex="-1">${esc(t.hero.cta)}${ICON.arrow}</a></div>
${footer(t)}
${script(t)}
</body>
</html>
`;
}

function footer(t) {
  const n = t.nav, f = t.footer, home = t.path, cs = t.lang === "cs", A = ANCHOR[t.lang];
  const col = (title, links) => `<nav aria-label="${esc(title)}"><p class="footer-title">${esc(title)}</p><ul>${links.map(([h, l]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}</ul></nav>`;
  return `<footer class="footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand"><a class="logo" href="${home}" aria-label="Načas">${logoSvg()}</a><p>${esc(f.tagline)}</p></div>
      ${col(f.product, [[home + "#" + A.how, t.features.h2], [home + "#" + A.price, n.pricing], [home + "#" + A.faq, n.faq], ["/app?mode=login", n.login]])}
      ${col(f.tools, [[t.qrPage.path, n.qr], [t.templatePage.path, n.template]])}
    </div>
    <div class="footer-base"><span>© ${new Date().getFullYear()} ${esc(f.rights)}</span><a href="${home}#${A.privacy}" data-open-privacy>${esc(f.privacy)}</a><a href="mailto:kamil.hortik@gmail.com">${cs ? "Napiš nám" : "Napíš nám"}</a></div>
  </div>
</footer>`;
}

function script(t) {
  const js = `(()=>{
const d=document,h=location.hash,q=location.search;
if(/access_token|refresh_token|error_description|type=recovery|type=signup|type=magiclink/.test(h)||/[?&](code|token_hash)=/.test(q)){location.replace("/app"+q+h);return}
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch=matchMedia("(pointer: coarse)").matches;
${MOTION}
try{if(Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))){d.querySelectorAll("[data-cta]").forEach(a=>{a.href="/app";a.firstChild.textContent=${JSON.stringify(t.nav.open)}});d.querySelectorAll("[data-guest]").forEach(a=>a.hidden=true)}}catch(e){}
d.addEventListener("click",e=>{if(e.target.closest('a[href^="/app"]'))try{localStorage.setItem("cifra-locale",${JSON.stringify(t.lang === "cs" ? "CZ" : "SK")})}catch(x){}});
const nav=d.querySelector("[data-nav]"),btn=d.querySelector(".menu-btn"),sheet=d.getElementById("menu");
const onScroll=()=>nav.classList.toggle("is-scrolled",scrollY>8);onScroll();addEventListener("scroll",onScroll,{passive:true});
const setMenu=o=>{nav.classList.toggle("is-menu",o);btn.setAttribute("aria-expanded",o);btn.setAttribute("aria-label",o?btn.dataset.labelClose:btn.dataset.labelOpen);sheet.classList.toggle("is-open",o);d.body.style.overflow=o?"hidden":""};
btn.addEventListener("click",()=>setMenu(btn.getAttribute("aria-expanded")!=="true"));
sheet.addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false)});
nav.addEventListener("click",e=>{if(e.target===nav)setMenu(false)});
const spy=[...d.querySelectorAll('.nav-links a[href*="#"]')].map(a=>[a,d.getElementById(a.hash.slice(1))]).filter(x=>x[1]);
if(spy.length&&"IntersectionObserver"in window){const so=new IntersectionObserver(es=>es.forEach(e=>{const a=spy.find(x=>x[1]===e.target)[0];if(e.isIntersecting){spy.forEach(x=>x[0].removeAttribute("aria-current"));a.setAttribute("aria-current","location")}else a.removeAttribute("aria-current")}),{rootMargin:"-45% 0px -50% 0px"});spy.forEach(x=>so.observe(x[1]))}
d.addEventListener("keydown",e=>{if(e.key==="Escape"&&btn.getAttribute("aria-expanded")==="true"){setMenu(false);btn.focus()}});
matchMedia("(min-width:1041px)").addEventListener("change",e=>{if(e.matches)setMenu(false)});
const lg=${JSON.stringify(LEGACY[t.lang])},nk=lg[h.slice(1)];if(nk&&d.getElementById(nk))location.replace(location.pathname+q+"#"+nk);
const pv=d.getElementById(${JSON.stringify(ANCHOR[t.lang].privacy)});
if(pv){const openPrivacy=()=>{if(location.hash==="#"+pv.id)pv.open=true};openPrivacy();addEventListener("hashchange",openPrivacy);
d.querySelectorAll("[data-open-privacy]").forEach(a=>a.addEventListener("click",()=>{pv.open=true}))}
const bar=d.querySelector("[data-cta-bar]"),heroCta=d.querySelector(".hero .btn-primary");
if(bar&&heroCta&&"IntersectionObserver"in window){const seen=new Set();const upd=()=>{const show=!seen.size;bar.classList.toggle("is-on",show);bar.setAttribute("aria-hidden",!show);bar.querySelector("a").tabIndex=show?0:-1};
const bo=new IntersectionObserver(es=>{es.forEach(e=>{e.isIntersecting?seen.add(e.target):seen.delete(e.target)});upd()});d.querySelectorAll("main [data-cta],.final,.footer").forEach(x=>bo.observe(x))}
const qd=d.querySelector("[data-qr-demo]");
if(qd&&touch){let x0=null,y0=0;qd.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});qd.addEventListener("touchend",e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){const off=d.querySelector('[data-qr][aria-pressed="false"]');if(off)off.click()}},{passive:true});const cap=qd.querySelector(".qr-cap");if(cap)cap.textContent+=${JSON.stringify(t.lang === "cs" ? " · potáhni prstem pro druhou zemi" : " · potiahni prstom pre druhú krajinu")}}
if(qd){const data={sk:JSON.parse(qd.dataset.sk),cz:JSON.parse(qd.dataset.cz)};
d.querySelectorAll("[data-qr]").forEach((b,i)=>b.addEventListener("click",()=>{const v=data[b.dataset.qr];b.parentNode.dataset.i=i;d.querySelectorAll("[data-qr]").forEach(x=>x.setAttribute("aria-pressed",x===b));qd.classList.add("is-swapping");setTimeout(()=>{qd.querySelector("[data-qr-svg]").innerHTML=v.svg;["name","cur","acc"].forEach(k=>qd.querySelector('[data-k="'+k+'"]').textContent=v[k]);qd.classList.remove("is-swapping")},M.micro)}))}
})();`;
  return `<script>${js.replace(/\n/g, "")}</script>`;
}

/* ---------- Nástroj: generátor QR platby ---------- */
function qrToolPage(t) {
  t = { ...t, other: TOOL_ALT.qr[t.lang === "sk" ? "cs" : "sk"] };
  const c = t.qrPage, url = SITE + c.path;
  const schema = ld([ORG, crumbs([["Načas", t.path], [c.h1, c.path]]), { "@context": "https://schema.org", "@type": "WebApplication", name: c.h1, url, applicationCategory: "FinanceApplication", operatingSystem: "Web", inLanguage: t.lang, isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: t.lang === "cs" ? "CZK" : "EUR" }, publisher: { "@id": SITE + "/#org" } }]);
  const L = JSON.stringify({ amt: c.copyAmount, msg: c.copyMsg, who: c.defaultName, errIban: c.errIban, errCountry: c.errCountry, errAmount: c.errAmount, errVs: c.errVs, errEncoder: c.errEncoder, empty: c.empty, copied: c.copied, copy: c.copy });
  const js = `(()=>{const d=document,L=${L},f=d.getElementById("qrf"),out=d.getElementById("qr-out"),cv=d.getElementById("qr-canvas"),ph=d.getElementById("qr-ph"),err=d.getElementById("qr-err"),scan=d.getElementById("qr-scan"),acts=d.getElementById("qr-acts");
const clean=s=>String(s||"").replace(/\\s+/g,"").toUpperCase();
const ibanOk=s=>{if(!/^[A-Z]{2}\\d{2}[A-Z0-9]{10,30}$/.test(s))return false;const r=(s.slice(4)+s.slice(0,4)).replace(/[A-Z]/g,c=>c.charCodeAt(0)-55);let m=0;for(const ch of r)m=(m*10+ +ch)%97;return m===1};
const amountOf=s=>{const n=Number(String(s||"").replace(/\\s/g,"").replace(",","."));return Number.isFinite(n)?Math.round(n*100)/100:NaN};
let bs=null,last="",seq=0;
const show=(e)=>{err.textContent=e||"";const ok=!e&&last;cv.hidden=!ok;ph.hidden=!!ok||!!e;scan.hidden=!ok;acts.hidden=!ok;if(e)ph.hidden=true};
const draw=text=>{const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount(),qz=4,s=Math.max(4,Math.floor(560/(n+qz*2))),size=(n+qz*2)*s;cv.width=cv.height=size;const x=cv.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,size,size);x.fillStyle="#000";for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect((c+qz)*s,(r+qz)*s,s,s)};
const mark=(name,bad)=>{const el=f.elements[name];if(el)el.setAttribute("aria-invalid",bad?"true":"false")};
async function run(){const my=++seq;const v=Object.fromEntries(new FormData(f));const cc=v.country==="cz"?"CZ":"SK";const iban=clean(v.iban),amt=amountOf(v.amount),vs=String(v.vs||"").replace(/\\D/g,"");
["iban","amount","vs"].forEach(n=>mark(n,false));last="";
if(!iban&&!v.amount){err.textContent="";cv.hidden=true;scan.hidden=true;acts.hidden=true;ph.hidden=false;return}
if(!ibanOk(iban)){mark("iban",true);return show(L.errIban)}
if(iban.slice(0,2)!==cc){mark("iban",true);return show(L.errCountry)}
if(!(amt>0)){mark("amount",true);return show(L.errAmount)}
if(String(v.vs||"").replace(/\\D/g,"").length>10){mark("vs",true);return show(L.errVs)}
let text="";
if(cc==="CZ"){const safe=s=>String(s||"").replace(/\\*/g," ").trim();text=["SPD","1.0","ACC:"+iban,"AM:"+amt.toFixed(2),"CC:CZK",vs&&"X-VS:"+vs,v.name&&"RN:"+safe(v.name).slice(0,35),v.msg&&"MSG:"+safe(v.msg).slice(0,60)].filter(Boolean).join("*")}
else{try{bs=bs||await import("/assets/vendor/bysquare-pay-4.1.4.mjs");text=bs.encode({payments:[{type:bs.PaymentOptions.PaymentOrder,amount:amt,currencyCode:bs.CurrencyCode.EUR,variableSymbol:vs||undefined,paymentNote:String(v.msg||"").slice(0,140)||undefined,beneficiary:{name:String(v.name||"").trim().slice(0,70)||L.who},bankAccounts:[{iban}]}]})}catch(e){return show(L.errEncoder)}}
if(my!==seq)return;last=text;draw(text);show("")}
let tm;f.addEventListener("input",()=>{clearTimeout(tm);tm=setTimeout(run,180)});f.addEventListener("submit",e=>{e.preventDefault();run()});
d.getElementById("qr-dl").addEventListener("click",()=>{cv.toBlob(b=>{const a=d.createElement("a");a.href=URL.createObjectURL(b);a.download="qr-platba.png";d.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)})});
const cp=d.getElementById("qr-copy");cp.addEventListener("click",async()=>{const v=Object.fromEntries(new FormData(f));const txt=["IBAN: "+clean(v.iban),L.amt+": "+v.amount+(v.country==="cz"?" CZK":" EUR"),v.vs&&"VS: "+v.vs,v.msg&&L.msg+": "+v.msg].filter(Boolean).join("\\n");try{await navigator.clipboard.writeText(txt);cp.textContent=L.copied;setTimeout(()=>cp.textContent=L.copy,1600)}catch(e){}});
run()})();`;
  return `${head(t, { title: c.title, description: c.description, canonical: url, alternates: TOOL_ALT.qr, schema })}
<body>
${nav(t)}
<main id="obsah">
<section class="page-hero">
  <div class="wrap">
    <ol class="crumbs"><li><a href="${t.path}">Načas</a></li><li>${esc(c.h1)}</li></ol>
    <h1>${esc(c.h1)}</h1>
    <p class="lead">${esc(c.lead)}</p>
  </div>
</section>
<div class="wrap tool-grid">
  <form class="form" id="qrf" novalidate autocomplete="off">
    <fieldset class="field"><legend>${esc(c.country)}</legend>
      <div class="seg-light">${t.lang === "cs" ? `<label><input type="radio" name="country" value="cz" checked><span>${esc(c.cz)}</span></label><label><input type="radio" name="country" value="sk"><span>${esc(c.sk)}</span></label>` : `<label><input type="radio" name="country" value="sk" checked><span>${esc(c.sk)}</span></label><label><input type="radio" name="country" value="cz"><span>${esc(c.cz)}</span></label>`}</div>
    </fieldset>
    <div class="field"><label for="f-iban">${esc(c.iban)}</label><input id="f-iban" name="iban" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="${attr(c.ibanPlaceholder)}" aria-describedby="h-iban"><small id="h-iban">${esc(c.ibanHint)}</small></div>
    <div class="field-row">
      <div class="field"><label for="f-amount">${esc(c.amount)}</label><input id="f-amount" name="amount" inputmode="decimal" placeholder="120,00"></div>
      <div class="field"><label for="f-vs">${esc(c.vs)}</label><input id="f-vs" name="vs" inputmode="numeric" maxlength="10" placeholder="20260142" aria-describedby="h-vs"><small id="h-vs">${esc(c.vsHint)}</small></div>
    </div>
    <div class="field"><label for="f-name">${esc(c.name)} <small>${esc(c.nameHint)}</small></label><input id="f-name" name="name" maxlength="70"></div>
    <div class="field"><label for="f-msg">${esc(c.msg)} <small>${esc(c.msgHint)}</small></label><input id="f-msg" name="msg" maxlength="140"></div>
  </form>
  <div class="out" id="qr-out" aria-live="polite">
    <div class="placeholder" id="qr-ph">${esc(c.empty)}</div>
    <canvas id="qr-canvas" width="280" height="280" hidden role="img" aria-label="${attr(c.qrAria)}"></canvas>
    <p class="scan" id="qr-scan" hidden>${esc(c.scan)}</p>
    <p class="err" id="qr-err"></p>
    <div class="out-actions" id="qr-acts" hidden><button class="btn btn-primary btn-small" type="button" id="qr-dl">${esc(c.download)}</button><button class="btn btn-secondary btn-small" type="button" id="qr-copy">${esc(c.copy)}</button></div>
  </div>
</div>
<section class="section section-warm" aria-labelledby="how-title">
  <div class="wrap">
    <h2 id="how-title">${esc(c.how)}</h2>
    <dl class="how" style="margin-top:40px">${c.howItems.map(([h, p]) => `<div><dt>${esc(h)}</dt><dd>${esc(p)}</dd></div>`).join("")}</dl>
  </div>
</section>
<section class="section"><div class="wrap"><div class="cta-box"><div><h2>${esc(c.ctaTitle)}</h2><p>${esc(c.ctaText)}</p></div><a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(c.cta)}${ICON.arrow}</a></div></div></section>
</main>
${footer(t)}
${script(t)}
<script src="/assets/vendor/qrcode-generator-1.4.4.js"></script>
<script>${js.replace(/\n/g, "")}</script>
</body>
</html>
`;
}

/* ---------- Obsah: vzor faktúry ---------- */
function templatePageHtml(t) {
  t = { ...t, other: TOOL_ALT.tpl[t.lang === "sk" ? "cs" : "sk"] };
  const c = t.templatePage, url = SITE + c.path;
  const schema = ld([ORG, crumbs([["Načas", t.path], [c.h1, c.path]]), { "@context": "https://schema.org", "@type": "WebPage", name: c.h1, url, inLanguage: t.lang, description: c.description, publisher: { "@id": SITE + "/#org" }, dateModified: new Date().toISOString().slice(0, 10) }]);
  const sample = `<div class="invoice-sample"><p class="muted" style="font-size:14px;margin-bottom:12px">${esc(c.sampleTitle)}</p><div class="sheet-doc">
    <div class="doc-head"><div><span class="doc-kicker">Faktúra</span><strong class="doc-no num">20260142</strong></div><span class="chip chip-waiting">Čaká na úhradu</span></div>
    <div class="inv-grid"><div><small>Dodávateľ</small><b>Tvoja firma s.r.o.</b><br>Hlavná 1, 811 01 Bratislava<br>IČO 12 345 678 · DIČ 2020123456<br>IČ DPH SK2020123456</div><div><small>Odberateľ</small><b>Ateliér Lipa s.r.o.</b><br>Lipová 7, 040 01 Košice<br>IČO 87 654 321<br>IČ DPH SK2020654321</div></div>
    <div class="inv-grid"><div><small>Dátum vyhotovenia</small>1. 12. 2026</div><div><small>Dátum dodania</small>30. 11. 2026</div></div>
    <table class="inv-table"><thead><tr><th>Položka</th><th class="r">Bez DPH</th><th class="r">DPH 23 %</th></tr></thead><tbody><tr><td>Návrh vizuálnej identity, 1 ks</td><td class="r num">1 000,00 €</td><td class="r num">230,00 €</td></tr></tbody></table>
    <div class="doc-foot"><div class="doc-meta"><span>Splatnosť 15. 12. 2026 · VS 20260142</span><span>Na úhradu<strong class="doc-total num">1 230,00 €</strong></span></div><div class="qr-wrap">${qrSvg(9, "Ukážka QR kódu")}<span class="qr-cap">PAY by square</span></div></div>
  </div><p class="muted" style="font-size:13px;margin-top:12px">${esc(c.sampleNote)}</p></div>`;
  const sampleCz = `<div class="invoice-sample"><p class="muted" style="font-size:14px;margin-bottom:12px">${esc(c.sampleTitle)}</p><div class="sheet-doc">
    <div class="doc-head"><div><span class="doc-kicker">Faktura</span><strong class="doc-no num">20260142</strong></div><span class="chip chip-waiting">Čeká na úhradu</span></div>
    <div class="inv-grid"><div><small>Dodavatel</small><b>Tvoje firma s.r.o.</b><br>Hlavní 1, 110 00 Praha 1<br>IČO 12345678<br>DIČ CZ12345678</div><div><small>Odběratel</small><b>Ateliér Lípa s.r.o.</b><br>Lipová 7, 602 00 Brno<br>IČO 87654321<br>DIČ CZ87654321</div></div>
    <div class="inv-grid"><div><small>Datum vystavení</small>1. 12. 2026</div><div><small>Datum uskutečnění plnění</small>30. 11. 2026</div></div>
    <table class="inv-table"><thead><tr><th>Položka</th><th class="r">Bez DPH</th><th class="r">DPH 21 %</th></tr></thead><tbody><tr><td>Návrh vizuální identity, 1 ks</td><td class="r num">25 000,00 Kč</td><td class="r num">5 250,00 Kč</td></tr></tbody></table>
    <div class="doc-foot"><div class="doc-meta"><span>Splatnost 15. 12. 2026 · VS 20260142</span><span>K úhradě<strong class="doc-total num">30 250,00 Kč</strong></span></div><div class="qr-wrap">${qrSvg(9, "Ukázka QR kódu")}<span class="qr-cap">QR Platba</span></div></div>
  </div><p class="muted" style="font-size:13px;margin-top:12px">${esc(c.sampleNote)}</p></div>`;
  return `${head(t, { title: c.title, description: c.description, canonical: url, alternates: TOOL_ALT.tpl, schema })}
<body>
${nav(t)}
<main id="obsah">
<section class="page-hero">
  <div class="wrap">
    <ol class="crumbs"><li><a href="${t.path}">Načas</a></li><li>${esc(c.h1)}</li></ol>
    <h1>${esc(c.h1)}</h1>
    <p class="lead">${esc(c.lead)}</p>
  </div>
</section>
<div class="wrap tool-grid">
  <div class="prose">${c.sections.map((s) => `<section class="law"><h2>${esc(s.h2)}</h2><p class="source">${esc(s.source)}</p><ol>${s.items.map((i) => `<li><span>${esc(i)}</span></li>`).join("")}</ol></section>`).join("")}
    <p class="note">${esc(c.disclaimer)}</p>
  </div>
  ${t.lang === "cs" ? sampleCz : sample}
</div>
<section class="section" style="padding-top:0"><div class="wrap"><div class="cta-box"><div><h2>${esc(c.ctaTitle)}</h2><p>${esc(c.ctaText)}</p></div><a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(c.cta)}${ICON.arrow}</a></div></div></section>
</main>
${footer(t)}
${script(t)}
</body>
</html>
`;
}

function notFound(t) {
  return `${head(t, { title: t.notFound.title, description: t.description, noindex: true })}
<body>
${nav(t)}
<main id="obsah" class="wrap nf">
  <h1>${esc(t.notFound.h1)}</h1>
  <p>${esc(t.notFound.p)}</p>
  <div><a class="btn btn-primary" href="/">${esc(t.notFound.cta)}</a></div>
</main>
${footer(t)}
${script(t)}
</body>
</html>
`;
}

function build() {
  const out = {
    "index.html": page(COPY.cs),
    "sk/index.html": page(COPY.sk),
    "qr-platba/index.html": qrToolPage(COPY.cs),
    "vzor-faktury/index.html": templatePageHtml(COPY.cs),
    "sk/qr-platba/index.html": qrToolPage(COPY.sk),
    "sk/vzor-faktury/index.html": templatePageHtml(COPY.sk),
    "404.html": notFound(COPY.cs)
  };
  for (const [f, html] of Object.entries(out)) {
    fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, f), html);
  }
  fs.writeFileSync(path.join(ROOT, "robots.txt"), `# Načas · všetky práva vyhradené\nUser-agent: *\nAllow: /\nDisallow: /app\nDisallow: /faktura/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const today = new Date().toISOString().slice(0, 10);
  const alt = `\n    <xhtml:link rel="alternate" hreflang="cs" href="${SITE}/"/>\n    <xhtml:link rel="alternate" hreflang="sk" href="${SITE}/sk/"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`;
  const url = (loc, withAlt) => `  <url>\n    <loc>${SITE}${loc}</loc>\n    <lastmod>${today}</lastmod>${withAlt ? alt : ""}\n  </url>`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url("/", true)}\n${url("/sk/", true)}\n${url("/qr-platba/")}\n${url("/vzor-faktury/")}\n${url("/sk/qr-platba/")}\n${url("/sk/vzor-faktury/")}\n</urlset>\n`);
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Buffer.byteLength(v)]));
}

module.exports = { build, page, qrToolPage, templatePageHtml, COPY };
if (require.main === module) console.log(build());
