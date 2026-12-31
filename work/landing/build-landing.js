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
/* Úvod, prehľad funkcií, čísla a záver v oboch jazykoch (copy-product.js). */
const PRODUCT = require("./copy-product.js");
const ILLUSTRATIONS = require("./illustrations.js");
for (const k of Object.keys(COPY)) {
  const c = COPY[k];
  c.product = PRODUCT[k];
  c.hero = { ...c.hero, lead: c.product.lead };
  c.features = { ...c.features, items: c.features.items.filter((it) => it.id !== "financie") };
  c.faq = { ...c.faq, items: [0, 1, 3, 4].map((i) => c.faq.items[i]).filter(Boolean) };
}
/* CZ vzor faktúry: rovnaké zákonné body, české poradie a nadpisy. */
{ const sk = COPY.sk.templatePage, cz = COPY.cs.templatePage;
  if (cz && !cz.sections) cz.sections = cz.sectionOrder.map((i) => ({ ...sk.sections[i], h2: cz.sectionTitles[i] })); }
const LEGAL = require("./copy-legal.js");
const TOOL_ALT = {
qr: { sk: "/sk/qr-platba/", cs: "/qr-platba/" }, tpl: { sk: "/sk/vzor-faktury/", cs: "/vzor-faktury/" } };
const MOTION = fs.readFileSync(path.join(__dirname, "motion.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").trim();
const css = fs.readFileSync(path.join(ROOT,"tokens.css"),"utf8") + fs.readFileSync(path.join(ROOT,"work/nacas-fonts.css"),"utf8") + fs.readFileSync(path.join(__dirname, "landing.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").trim();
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

const CHEVRON = '<svg class="chev" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* Produktové sekcie v štýle Apple/Google: veľké nadpisy, dlaždice so skutočnými prvkami rozhrania, jedna výzva na plochu. */
function highlights(t) {
  const h = t.product.highlights, art = ILLUSTRATIONS(t, esc);
  const tile = (cls, c, ill, cap) => `<article class="tile ${cls}"><div class="tile-copy"><h3>${esc(c.h3)}</h3><p>${esc(c.p)}</p></div><div class="tile-art">${ill}${cap ? `<p class="ill-cap">${cap}</p>` : ""}</div></article>`;
  return `<section class="section highlights" id="prehled" aria-labelledby="prehled-title">
  <div class="wrap">
    <h2 id="prehled-title" class="headline">${esc(h.h2)}</h2>
    <div class="bento">
      ${tile("tile-wide tile-qr", h.qr, art.qrScene, h.qrCaptions.map(esc).join('<span aria-hidden="true"> · </span>'))}
      ${tile("tile-status", h.status, art.timeline)}
      ${tile("tile-clients", h.clients, art.cards)}
      ${tile("tile-pdf", h.pdf, art.pdf)}
      ${tile("tile-ico", h.ico, art.ico)}
      ${tile("tile-wide tile-export", h.export, art.exp, "CSV · Excel")}
      ${tile("tile-dark", h.privacy, art.seal)}
    </div>
  </div>
</section>`;
}

function stats(t) {
  const s = t.product.stats;
  return `<section class="stats" aria-label="${attr(s.label)}"><div class="wrap"><dl class="stat-row">${s.items.map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join("")}</dl></div></section>`;
}

function freeTools(t) {
  const c = t.tools, paths = [t.qrPage.path, t.templatePage.path], icons = [ICON.qr, ICON.doc];
  return `<section class="section free-tools" aria-labelledby="nastroje-title">
  <div class="wrap">
    <h2 id="nastroje-title" class="headline">${esc(c.h2)}</h2>
    <div class="tools">${c.items.map((it, i) => `<a class="tool" href="${paths[i]}"><span class="tool-icon">${icons[i]}</span><div><h3>${esc(it.h3)}</h3><p>${esc(it.p)}</p><span class="more">${esc(t.product.toolsCta)}${CHEVRON}</span></div></a>`).join("")}</div>
  </div>
</section>`;
}

function closing(t) {
  const f = t.final;
  return `<section class="closing" aria-labelledby="zaver-title">
  <div class="wrap">
    <h2 id="zaver-title">${esc(f.h2)}</h2>
    <div class="hero-cta"><a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(f.cta)} ${ICON.arrow}</a><a class="more" href="/app?mode=login" data-guest>${esc(f.login)}${CHEVRON}</a></div>
    <p class="fine">${esc(t.product.closing.note)}</p>
  </div>
</section>`;
}

function logoSvg() {
  let svg = fs.readFileSync(path.join(ROOT, "assets/brand/nacas-logo.svg"), "utf8");
  svg = svg.replace(/<title[\s\S]*?<\/title>/, "").replace(/<desc[\s\S]*?<\/desc>/, "")
    .replace(/\srole="img"/, "").replace(/\saria-labelledby="[^"]*"/, "")
    .replace(/fill="#172033"/g, 'fill="currentColor"')
    .replace("<svg ", '<svg aria-hidden="true" focusable="false" ');
  return svg.replace(/\s+/g, " ").trim();
}

/* Dekoratívny QR vzor (nie je skenovateľný – na stránke je označený ako ukážka). */
function qrSvg(seed, label, id) {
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
  return `<svg class="qr" viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="${attr(label)}" shape-rendering="crispEdges"><path${id ? ` id="${id}"` : ""} fill="#172033" fill-rule="evenodd" d="${f(0, 0)}${f(0, n - 7)}${f(n - 7, 0)}${cells.join("")}"/></svg>`;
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

function head(t, { title, description, canonical, noindex = false, alternates = true, schema = "", dark = false }) {
  return `<!doctype html>
<html lang="${t.lang}"${dark ? ' class="legal"' : ""}>
<head>
<meta charset="utf-8">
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
<meta name="theme-color" content="#f6f5f1"${dark ? ' media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171a22" media="(prefers-color-scheme: dark)"' : ""}>
<meta name="color-scheme" content="${dark ? "light dark" : "light"}">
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
<link rel="preload" href="/assets/fonts/figtree-v1.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-v1.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
${canonical === SITE + t.path ? '<link rel="stylesheet" href="/assets/journey.css?v=7">' : ''}
${schema}
</head>`;
}

function nav(t) {
  const n = t.nav, home = t.path, other = t.lang === "sk" ? "cs" : "sk";
  const links = [[home + "#funkcie", t.features.h2], [home + "#prehled", t.product.highlights.nav], [home + "#otazky", n.faq]];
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

function invoiceDoc(t) {
  const d = t.demo, cz = t.lang === "cs";
  return `<div class="paper-stack"><div class="sheet-doc" role="img" aria-label="${attr(d.aria)}">
        <div class="doc-head">
          <strong>${esc(d.invoice)}</strong><span class="doc-no num">${esc(d.number)}</span>
        </div>
        <div class="bill-client"><div><small>${cz?'Odběratel':'Odberateľ'}</small>${esc(d.client)}</div><div><small>${esc(d.due)}</small>${esc(d.dueDate)}</div></div>
        <div class="doc-line"><span>${esc(d.item)}</span><strong class="num">${esc(d.amount)}</strong></div>
        <div class="doc-foot">
          <div class="doc-meta"><span class="amount-label">${esc(d.total)}</span><strong class="doc-total num">${esc(d.amount)}</strong></div>
          <div class="qr-wrap">
            <div class="payment-art" aria-hidden="true">
              ${qrSvg(cz ? 77 : 42, d.qr, "qr-glyph")}
              <svg class="finder" viewBox="0 0 100 100"><path d="M18 3H9Q3 3 3 9V18 M82 3H91Q97 3 97 9V18 M3 82V91Q3 97 9 97H18 M97 82V91Q97 97 91 97H82"/></svg>
              <i class="laser"></i>
              <svg class="receipt" viewBox="0 0 100 100">
                <path d="M17 51l22 21 44-48" stroke="#087a55" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/>
              </svg>
            </div></div>
        </div>
      </div></div>`;
}

function hero(t) {
  const h1 = esc(t.hero.h1).replace('Od práce', '<span class="opening-line">Od práce</span>').replace(/Načas\.$/, '<span class="stop">Načas.<svg aria-hidden="true" viewBox="0 0 272 20" fill="currentColor"><path d="M3 16C65 2 189-4 264 8Q275 11 267 12C174 7 76 10 5 19Q-1 19 3 16Z"/></svg></span>');
  const p = t.product;
  return `<div class="opening"><section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">${esc(t.heroKicker)}</p>
      <h1 id="hero-title">${h1}</h1>
      <p class="lead">${esc(t.hero.lead).replace("e-mail", "e‑mail")}</p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(p.cta)} ${ICON.arrow}</a>
        <a class="more" href="${t.path}#funkcie">${esc(p.more)}${CHEVRON}</a>
      </div>
      <p class="fine">${esc(p.closing.note)}</p>
    </div>
    <figure class="demo">
      <div class="mail">
        <div class="mail-back" aria-hidden="true"></div>
        ${invoiceDoc(t)}
        <div class="mail-front" aria-hidden="true"><img class="wordmark" src="/assets/brand/nacas-logo.svg" alt=""><img class="stamp" src="/assets/brand/postage.svg" width="100" height="120" alt="">
          <svg class="postmark" viewBox="0 0 188 90" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="45" cy="45" r="41"/><circle cx="45" cy="45" r="36" stroke-width="1"/>
            <path d="M8 32h74M8 57h74M91 32q22-10 45 0t48 0M91 43q22-10 45 0t48 0M91 54q22-10 45 0t48 0"/>
            <g stroke="none" fill="currentColor" text-anchor="middle" font-weight="700">
              <text x="45" y="26" font-size="12">NAČAS</text>
              <text x="45" y="50" font-size="14">01.12.26</text>
              <text x="45" y="71" font-size="11">${t.lang==='cs'?'CZ · SK':'SK · CZ'}</text>
            </g>
          </svg></div>
      </div>
    </figure>
  </div>
</section></div>`;
}

function walkthrough(t) {
  const cz=t.lang==="cs";
  const logo='<img src="/assets/brand/nacas-logo.svg" alt="" width="112" height="25">';
  const chapters=cz?[
    ["Vyber odběratele","Začni psát název firmy. Ze seznamu vyber klienta a Načas doplní jeho údaje i e-mail."],
    ["Přidej položku","Napiš, co fakturuješ, a zadej cenu. V náhledu hned vidíš celkovou částku a QR kód."],
    ["Pošli fakturu","Zkontroluj náhled, ulož fakturu a pošli ji klientovi e-mailem jako PDF."]
  ]:[
    ["Vyber odberateľa","Začni písať názov firmy. Zo zoznamu vyber klienta a Načas doplní jeho údaje aj e-mail."],
    ["Pridaj položku","Napíš, čo fakturuješ, a zadaj cenu. V náhľade hneď vidíš celkovú sumu a QR kód."],
    ["Pošli faktúru","Skontroluj náhľad, ulož faktúru a pošli ju klientovi e-mailom ako PDF."]
  ];
  return `<section class="section walkthrough" id="funkcie" aria-labelledby="funkcie-title">
    <div class="wrap chapters">
      <div class="chapter-title">
        <h2 id="funkcie-title">${esc(t.features.h2)}</h2>
        <div class="anchors" role="group" aria-label="${esc(t.features.h2)}">
          ${chapters.map(([h],i)=>`<button type="button" data-chapter="${i}"><span class="step-index">0${i+1}</span><span class="step-title">${esc(h)}</span></button>`).join("")}
        </div>
      </div>
      <div class="sequence">
        <div class="pin" aria-hidden="true" inert>
          <div class="notebook"><canvas class="mbp" width="2" height="2"></canvas>
            <div class="keyboard"><svg viewBox="0 0 1140 205" preserveAspectRatio="none" aria-hidden="true"><rect x="406" y="126" width="328" height="70" rx="9" fill="#cfd0d6" stroke="#9698a0" stroke-width="2"/></svg></div>
            <div class="hinge">
              <div class="lid"><div class="cover">${logo}</div><div class="screen">
                <div class="workspace-demo"></div>
              </div></div>
            </div>
            <div class="deck"></div>
          </div>
        </div>
        <div class="step-copy">
        <button type="button" class="demo-toggle" aria-label="${cz?'Pozastavit ukázku':'Pozastaviť ukážku'}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>
        </button>
        <ol class="instructions">${chapters.map(([h,p])=>`<li><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div></li>`).join("")}</ol>
        <button type="button" class="try-invoice">${cz?"Vyzkoušet si fakturaci":"Vyskúšať si fakturáciu"} ${ICON.arrow}</button>
        <div class="challenge" hidden>
          <div class="task-title"><strong class="task-count"></strong>
          <button type="button" class="task-exit">${cz?"Zpět na ukázku":"Späť na ukážku"}</button></div>
          <div aria-live="polite" aria-atomic="true"><h3 class="task-prompt" tabindex="-1"></h3><p class="task-hint"></p></div>
          <div class="task-actions"></div>
        </div>
        </div>
      </div>
    </div>
  </section>`;
}

function page(t) {

  return `${head(t, { title: t.title, description: t.description, canonical: SITE + t.path, schema: landingLd(t) })}
<body>
${nav(t)}
<main id="obsah">
${hero(t)}
${walkthrough(t)}
${highlights(t)}
${stats(t)}
${freeTools(t)}
<section class="section section-warm" id="otazky" aria-labelledby="otazky-title">
  <div class="wrap">
    <div class="split">
      <div><h2 id="otazky-title">${esc(t.faq.h2)}</h2><p class="split-note">${esc(t.lang === "cs" ? "Nenašel jsi odpověď?" : "Nenašiel si odpoveď?")} <a href="mailto:kamil.hortik@gmail.com">${esc(t.lang === "cs" ? "Napiš nám" : "Napíš nám")}</a>.</p><img src="/assets/brand/postcard.svg" alt="" class="postcard" loading="lazy" width="300" height="154"></div>
      <div class="faq">${t.faq.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
      <details class="privacy" id="ochrana-udajov">
        <summary>${esc(t.trust.privacyTitle)}</summary>
        ${t.trust.privacy.map((s) => `<p>${esc(s)}</p>`).join("")}
        <p>${esc(t.trust.contact)} <a href="mailto:kamil.hortik@gmail.com">kamil.hortik@gmail.com</a>.</p>
      </details></div>
    </div>
  </div>
</section>
${closing(t)}
</main>
${footer(t)}
${script(t)}
<script>${require("esbuild").transformSync(fs.readFileSync(path.join(__dirname,"journey.js"),"utf8"),{minifyWhitespace:true,charset:"utf8",target:"es2020"}).code}</script>
</body>
</html>
`;
}

function footer(t) {
  const n = t.nav, f = t.footer, home = t.path, cs = t.lang === "cs";
  const col = (title, links) => `<nav aria-label="${esc(title)}"><p class="footer-title">${esc(title)}</p><ul>${links.map(([h, l]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}</ul></nav>`;
  return `<footer class="footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand"><a class="logo" href="${home}" aria-label="Načas">${logoSvg()}</a><p>${esc(f.tagline)}</p></div>
      ${col(f.product, [[home + "#funkcie", t.features.h2], [home + "#prehled", t.product.highlights.nav], [home + "#otazky", n.faq], ["/app?mode=login", n.login]])}
      ${col(f.tools, [[t.qrPage.path, n.qr], [t.templatePage.path, n.template]])}
    </div>
    <div class="footer-base"><span>© ${new Date().getFullYear()} ${esc(f.rights)}</span><a href="${LEGAL(t).privacy.path}">${esc(f.privacy)}</a><a href="${LEGAL(t).terms.path}">${esc(LEGAL(t).labels.terms)}</a><a href="mailto:kamil.hortik@gmail.com">${cs ? "Napiš nám" : "Napíš nám"}</a><a class="footer-lang" href="${t.other}" hreflang="${cs ? "sk" : "cs"}" lang="${cs ? "sk" : "cs"}">${cs ? "Slovensky" : "Česky"}</a></div>
  </div>
</footer>`;
}

function script(t) {
  const js = `(()=>{
const d=document,h=location.hash,q=location.search;
if(/access_token|refresh_token|error_description|type=recovery|type=signup|type=magiclink/.test(h)||/[?&](code|token_hash)=/.test(q)){location.replace("/app"+q+h);return}
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const desk=!reduce&&matchMedia("(hover: hover) and (pointer: fine) and (min-width: 961px)").matches,touch=matchMedia("(pointer: coarse)").matches;
${MOTION}
try{if(Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))){d.querySelectorAll("[data-cta]").forEach(a=>{a.href="/app";a.firstChild.textContent=${JSON.stringify(t.nav.open)}});d.querySelectorAll("[data-guest]").forEach(a=>a.hidden=true)}}catch(e){}
d.addEventListener("click",e=>{if(e.target.closest('a[href^="/app"]'))try{localStorage.setItem("cifra-locale",${JSON.stringify(t.lang === "cs" ? "CZ" : "SK")})}catch(x){}});
const nav=d.querySelector("[data-nav]"),btn=d.querySelector(".menu-btn"),sheet=d.getElementById("menu");
const onScroll=()=>nav.classList.toggle("is-scrolled",scrollY>8);onScroll();addEventListener("scroll",onScroll,{passive:true});
const setMenu=o=>{btn.setAttribute("aria-expanded",o);btn.setAttribute("aria-label",o?btn.dataset.labelClose:btn.dataset.labelOpen);sheet.classList.toggle("is-open",o);d.body.style.overflow=o?"hidden":""};
btn.addEventListener("click",()=>setMenu(btn.getAttribute("aria-expanded")!=="true"));
sheet.addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false)});
d.addEventListener("keydown",e=>{if(e.key==="Escape"&&btn.getAttribute("aria-expanded")==="true"){setMenu(false);btn.focus()}});
matchMedia("(min-width:1041px)").addEventListener("change",e=>{if(e.matches)setMenu(false)});
const pv=d.getElementById("ochrana-udajov");
if(pv){const openPrivacy=()=>{if(location.hash==="#ochrana-udajov")pv.open=true};openPrivacy();addEventListener("hashchange",openPrivacy);
d.querySelectorAll("[data-open-privacy]").forEach(a=>a.addEventListener("click",()=>{pv.open=true}))}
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

function legalPage(t, kind) {
  const L = LEGAL(t), c = L[kind], url = SITE + c.path;
  t = { ...t, other: c.other };
  const alternates = { sk: (t.lang === "sk" ? c.path : c.other), cs: (t.lang === "cs" ? c.path : c.other) };
  const schema = ld([ORG, crumbs([["Načas", t.path], [c.h1, c.path]]), { "@context": "https://schema.org", "@type": "WebPage", name: c.h1, url, inLanguage: t.lang, description: c.description, publisher: { "@id": SITE + "/#org" } }]);
  const otherKind = kind === "privacy" ? "terms" : "privacy";
  return `${head(t, { title: c.title, description: c.description, canonical: url, alternates, schema, dark: true })}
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
<div class="wrap legal-body">
  <div class="prose">${c.updated ? `<p class="source">${esc(c.updated)}</p>` : ""}${c.sections.map(([h, ps]) => `<section class="law"><h2>${esc(h)}</h2>${ps.filter(Boolean).map((x) => Array.isArray(x) ? `<ol>${x.map((li) => `<li><span>${esc(li)}</span></li>`).join("")}</ol>` : `<p>${esc(x)}</p>`).join("")}</section>`).join("")}
    <section class="law"><h2>Kontakt</h2><p>${esc(L.labels.contact)} <a href="mailto:kamil.hortik@gmail.com">kamil.hortik@gmail.com</a>.</p></section>
    <p class="note">${esc(L.labels.related)}: <a href="${L[otherKind].path}">${esc(L.labels[otherKind])}</a></p>
  </div>
</div>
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
  require("./build-demo.js")(ROOT);
  /* journey.css nesie scroll príbeh, product.css produktové sekcie; na web ide jeden súbor. */
  fs.writeFileSync(path.join(ROOT, "assets/journey.css"), fs.readFileSync(path.join(__dirname, "journey.css"), "utf8") + "\n" + fs.readFileSync(path.join(__dirname, "product.css"), "utf8"));
  const out = {
    "index.html": page(COPY.cs),
    "sk/index.html": page(COPY.sk),
    "qr-platba/index.html": qrToolPage(COPY.cs),
    "vzor-faktury/index.html": templatePageHtml(COPY.cs),
    "sk/qr-platba/index.html": qrToolPage(COPY.sk),
    "sk/vzor-faktury/index.html": templatePageHtml(COPY.sk),
    "ochrana-udajov/index.html": legalPage(COPY.cs, "privacy"),
    "podmienky/index.html": legalPage(COPY.cs, "terms"),
    "sk/ochrana-udajov/index.html": legalPage(COPY.sk, "privacy"),
    "sk/podmienky/index.html": legalPage(COPY.sk, "terms"),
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
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url("/", true)}\n${url("/sk/", true)}\n${url("/qr-platba/")}\n${url("/vzor-faktury/")}\n${url("/sk/qr-platba/")}\n${url("/sk/vzor-faktury/")}\n${url("/ochrana-udajov/")}\n${url("/podmienky/")}\n${url("/sk/ochrana-udajov/")}\n${url("/sk/podmienky/")}\n</urlset>\n`);
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Buffer.byteLength(v)]));
}

module.exports = { build, page, qrToolPage, templatePageHtml, COPY };
if (require.main === module) console.log(build());
