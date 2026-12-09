/* Načas · generátor statickej landing page (SK na /, CZ na /cz/), 404, robots.txt a sitemap.xml.
   Volá ho work/build.js. Bez frameworku: čisté HTML, CSS inline, ~2 kB JavaScriptu. */
const fs = require("fs");
const path = require("path");
const COPY = require("./copy.js");

const SITE = "https://nacas.pages.dev";
const ROOT = path.join(__dirname, "..", "..");
const css = fs.readFileSync(path.join(__dirname, "landing.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").trim();
/* Slovenská a česká typografia: jednopísmenové predložky a spojky nenechávame na konci riadka. */
const typo = (v) => String(v).replace(/(^|[\s(])([kKsSvVzZaAiIoOuU])\s+/g, "$1$2\u00a0");
const esc = (v) => typo(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function logoSvg() {
  let svg = fs.readFileSync(path.join(ROOT, "outputs/assets/nacas-logo.svg"), "utf8");
  svg = svg.replace(/<title[\s\S]*?<\/title>/, "").replace(/<desc[\s\S]*?<\/desc>/, "")
    .replace(/\srole="img"/, "").replace(/\saria-labelledby="[^"]*"/, "")
    .replace(/#005fff/gi, "#3157d5").replace(/fill="#000000"/g, 'fill="currentColor"')
    .replace("<svg ", '<svg aria-hidden="true" focusable="false" ');
  return svg.replace(/\s+/g, " ").trim();
}

/* Dekoratívny QR vzor (nie je skenovateľný – na stránke je označený ako ukážka). */
function qrSvg(seed, label) {
  const n = 25, cells = [];
  let x = seed >>> 0;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const finder = (r, c) => [[0, 0], [0, n - 7], [n - 7, 0]].some(([fr, fc]) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7);
  const sep = (r, c) => [[0, 0], [0, n - 8], [n - 8, 0]].some(([fr, fc]) => r >= fr && r < fr + 8 && c >= fc && c < fc + 8);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (sep(r, c)) continue;
    if (r === 6 || c === 6) { if ((r + c) % 2 === 0) cells.push(`M${c} ${r}h1v1h-1z`); continue; }
    if (rnd() > 0.52) cells.push(`M${c} ${r}h1v1h-1z`);
  }
  const f = (r, c) => `M${c} ${r}h7v7h-7zM${c + 1} ${r + 1}v5h5v-5zM${c + 2} ${r + 2}h3v3h-3z`;
  return `<svg class="qr" viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path fill="#172033" fill-rule="evenodd" d="${f(0, 0)}${f(0, n - 7)}${f(n - 7, 0)}${cells.join("")}"/></svg>`;
}

function jsonLd(t) {
  const url = SITE + t.path;
  const data = [
    { "@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", name: "Načas", url: SITE + "/", logo: SITE + "/outputs/assets/nacas-icon.svg", email: "kamil.hortik@gmail.com" },
    { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#web", name: "Načas", url: SITE + "/", inLanguage: ["sk", "cs"], publisher: { "@id": SITE + "/#org" } },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Načas", url, applicationCategory: "BusinessApplication", applicationSubCategory: t.lang === "cs" ? "Fakturace" : "Fakturácia", operatingSystem: "Web", inLanguage: t.lang, description: t.description, offers: { "@type": "Offer", price: "0", priceCurrency: t.lang === "cs" ? "CZK" : "EUR" }, publisher: { "@id": SITE + "/#org" } },
    { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: t.lang, mainEntity: t.faq.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
  ];
  return data.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, "\\u003c")}</script>`).join("");
}

function head(t, { title, description, canonical, noindex = false }) {
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="sk" href="${SITE}/">
<link rel="alternate" hreflang="cs" href="${SITE}/cz/">
<link rel="alternate" hreflang="x-default" href="${SITE}/">`}
<meta name="theme-color" content="#ffffff">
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
<link rel="icon" type="image/svg+xml" href="/outputs/assets/nacas-icon.svg">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}</style>
${noindex ? "" : jsonLd(t)}
</head>`;
}

function nav(t) {
  const n = t.nav;
  return `<a class="skip" href="#obsah">${esc(t.skip)}</a>
<header class="nav" data-nav>
  <div class="wrap nav-inner">
    <a class="logo" href="${t.path}" aria-label="Načas">${logoSvg()}</a>
    <ul class="nav-links">
      <li><a href="${t.path}#funkcie">${esc(n.features)}</a></li>
      <li><a href="${t.path}#zaciatok">${esc(n.start)}</a></li>
      <li><a href="${t.path}#otazky">${esc(n.faq)}</a></li>
    </ul>
    <div class="nav-actions">
      <a class="lang" href="${t.other}" hreflang="${t.lang === "sk" ? "cs" : "sk"}" lang="${t.lang === "sk" ? "cs" : "sk"}">${t.otherLabel}</a>
      <a class="nav-login" href="/app?mode=login" data-guest>${esc(n.login)}</a>
      <a class="btn btn-primary btn-small" href="/app?mode=signup" data-cta>${esc(n.signup)}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="${esc(n.menu)}" data-label-open="${esc(n.menu)}" data-label-close="${esc(n.close)}"><span></span><span></span></button>
    </div>
  </div>
  <nav class="sheet" id="menu" aria-label="${esc(n.menu)}">
    <ul>
      <li><a href="${t.path}#funkcie">${esc(n.features)}</a></li>
      <li><a href="${t.path}#zaciatok">${esc(n.start)}</a></li>
      <li><a href="${t.path}#otazky">${esc(n.faq)}</a></li>
      <li><a href="${t.other}" lang="${t.lang === "sk" ? "cs" : "sk"}">${t.lang === "sk" ? "Česky" : "Slovensky"}</a></li>
    </ul>
    <div class="sheet-actions">
      <a class="btn btn-secondary" href="/app?mode=login" data-guest>${esc(n.login)}</a>
      <a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(n.signup)}</a>
    </div>
  </nav>
</header>`;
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
        <a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(t.hero.cta)}</a>
        <a class="link" href="#funkcie">${esc(t.hero.secondary)}</a>
      </div>
      <p class="hero-note">${esc(t.hero.note)}</p>
    </div>
    <figure class="demo" data-demo style="margin:0;--hit:61.5%">
      <div class="sheet-doc" role="img" aria-label="${esc(d.aria)}">
        <div class="doc-head">
          <div><span class="doc-kicker">${esc(d.invoice)}</span><strong class="doc-no num">${esc(d.number)}</strong></div>
          <div class="doc-status"><span class="chip chip-waiting">${esc(d.waiting)}</span><span class="chip chip-paid">${esc(d.paid)}</span></div>
        </div>
        <div class="doc-client"><strong>${esc(d.client)}</strong></div>
        <div class="doc-line"><span>${esc(d.item)}</span><span class="num">${esc(d.amount)}</span></div>
        <div class="doc-foot">
          <div class="doc-meta"><span>${esc(d.due)} <span class="num">${esc(d.dueDate)}</span> · <span class="num">${esc(d.vs)}</span></span><span>${esc(d.total)}<strong class="doc-total num">${esc(d.amount)}</strong></span></div>
          <div class="qr-wrap">${qrSvg(t.lang === "cs" ? 77 : 42, d.qr)}<span class="qr-cap">${esc(d.qr)}</span></div>
        </div>
      </div>
      <div class="track" aria-hidden="true">
        <span class="track-base"></span><span class="track-fill" data-fill></span>
        <span class="track-early">${esc(d.early)}</span>
        <span class="track-stop is-hit" style="left:0"><i></i><span><b>${esc(d.issued)}</b><br><span class="num">${esc(d.issuedDate)}</span></span></span>
        <span class="track-stop" data-hit style="left:var(--hit)"><i></i><span><b>${esc(d.paidLabel)}</b><br><span class="num">${esc(d.paidDate)}</span></span></span>
        <span class="track-stop is-due" style="left:100%"><i></i><span><b>${esc(d.due)}</b><br><span class="num">${esc(d.dueDate.replace(/\s?\d{4}$/, ""))}</span></span></span>
        <span class="track-dot" data-dot></span>
      </div>
    </figure>
  </div>
</section>`;
}

function featurePanels(t) {
  const f = t.features, d = t.demo;
  const cz = t.lang === "cs";
  const invoicePanel = `<div class="panel mini-doc">
    <div class="mini-pick" aria-hidden="true"><span class="pick on">${esc(d.client)}</span><span class="pick">${cz ? "Studio Sever" : "Studio Sever"}</span><span class="pick">${cz ? "Jan Horák" : "Ján Horák"}</span></div>
    <div>
      <div class="mini-row"><span>${esc(d.item)}</span><b class="num">${esc(d.amount)}</b></div>
      <div class="mini-row"><span>DPH 0 %</span><b class="num">${cz ? "0,00 Kč" : "0,00 €"}</b></div>
      <div class="mini-row total"><span>${esc(d.total)}</span><b class="num">${esc(d.amount)}</b></div>
    </div>
  </div>`;
  const first = cz ? "cz" : "sk";
  const q = (k) => (k === "cz" ? f.qrCz : f.qrSk);
  const qrPanel = `<div class="panel">
    <div class="seg" role="group" aria-label="${esc(f.qrToggle)}">
      <button type="button" data-qr="sk" aria-pressed="${first === "sk"}">${esc(f.sk)}</button>
      <button type="button" data-qr="cz" aria-pressed="${first === "cz"}">${esc(f.cz)}</button>
    </div>
    <div class="qr-demo" data-qr-demo data-sk='${esc(JSON.stringify({ ...f.qrSk, svg: qrSvg(42, f.qrSample + ": " + f.qrSk.name) }))}' data-cz='${esc(JSON.stringify({ ...f.qrCz, svg: qrSvg(77, f.qrSample + ": " + f.qrCz.name) }))}'>
      <div data-swap data-qr-svg>${qrSvg(first === "cz" ? 77 : 42, f.qrSample + ": " + q(first).name)}</div>
      <dl data-swap>
        <div><dt>${cz ? "Formát" : "Formát"}</dt><dd data-k="name">${esc(q(first).name)}</dd></div>
        <div><dt>${cz ? "Částka" : "Suma"}</dt><dd data-k="cur">${esc(q(first).cur)}</dd></div>
        <div><dt>${cz ? "Účet" : "Účet"}</dt><dd data-k="acc">${esc(q(first).acc)}</dd></div>
        <div><dt>${cz ? "Variabilní symbol" : "Variabilný symbol"}</dt><dd>20260142</dd></div>
      </dl>
    </div>
  </div>`;
  const statusPanel = `<div class="panel status-list">${f.statusRows.map(([no, who, st, label, amt]) => `<div class="status-row"><div><b class="num">${esc(no)}</b><br><small>${esc(who)}</small></div><div style="display:grid;justify-items:end;gap:6px"><span class="num">${esc(amt)}</span><span class="chip chip-${st}">${esc(label)}</span></div></div>`).join("")}</div>`;
  const finPanel = `<div class="panel"><dl class="fin">${f.finance.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div>`;
  return [invoicePanel, qrPanel, statusPanel, finPanel];
}

function page(t) {
  const panels = featurePanels(t);
  const f = t.features;
  return `${head(t, { title: t.title, description: t.description, canonical: SITE + t.path })}
<body>
${nav(t)}
<main id="obsah">
${hero(t)}
<section class="section section-alt" id="funkcie" aria-labelledby="funkcie-title">
  <div class="wrap">
    <h2 id="funkcie-title">${esc(f.h2)}</h2>
    <div class="feature-list">
      ${f.items.map((it, i) => `<article class="feature" id="${it.id}"><div class="feature-copy"><h3>${esc(it.h3)}</h3><p>${esc(it.p)}</p></div>${panels[i]}</article>`).join("\n      ")}
    </div>
  </div>
</section>
<section class="section" id="zaciatok" aria-labelledby="zaciatok-title">
  <div class="wrap">
    <h2 id="zaciatok-title">${esc(t.steps.h2)}</h2>
    <ol class="steps">${t.steps.items.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>
  </div>
</section>
<section class="section section-alt" id="data" aria-labelledby="data-title">
  <div class="wrap">
    <h2 id="data-title">${esc(t.trust.h2)}</h2>
    <dl class="trust">${t.trust.items.map(([h, p]) => `<div><dt>${esc(h)}</dt><dd>${esc(p)}</dd></div>`).join("")}</dl>
    <details class="privacy" id="ochrana-udajov">
      <summary>${esc(t.trust.privacyTitle)}</summary>
      ${t.trust.privacy.map((p) => `<p>${esc(p)}</p>`).join("")}
      <p>${esc(t.trust.contact)} <a class="link" href="mailto:kamil.hortik@gmail.com">kamil.hortik@gmail.com</a>.</p>
    </details>
  </div>
</section>
<section class="section" id="otazky" aria-labelledby="otazky-title">
  <div class="wrap">
    <h2 id="otazky-title">${esc(t.faq.h2)}</h2>
    <div class="faq">${t.faq.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </div>
</section>
<section class="final" aria-labelledby="final-title">
  <div class="wrap">
    <h2 id="final-title">${esc(t.final.h2)}</h2>
    <div class="hero-cta"><a class="btn btn-primary" href="/app?mode=signup" data-cta>${esc(t.final.cta)}</a><a class="link" href="/app?mode=login" data-guest>${esc(t.final.login)}</a></div>
  </div>
</section>
</main>
${footer(t)}
${script(t)}
</body>
</html>
`;
}

function footer(t) {
  const n = t.nav, f = t.footer;
  return `<footer class="footer">
  <div class="wrap">
    <div class="footer-grid">
      <div><a class="logo" href="${t.path}" aria-label="Načas">${logoSvg()}</a><p>${esc(f.tagline)}</p></div>
      <div><h2>${esc(f.product)}</h2><ul><li><a href="${t.path}#funkcie">${esc(n.features)}</a></li><li><a href="${t.path}#otazky">${esc(n.faq)}</a></li><li><a href="/app?mode=login">${esc(n.login)}</a></li></ul></div>
      <div><h2>${esc(f.contact)}</h2><ul><li><a href="mailto:kamil.hortik@gmail.com">E-mail</a></li><li><a href="${t.path}#ochrana-udajov" data-open-privacy>${esc(f.privacy)}</a></li><li><a href="${t.other}" lang="${t.lang === "sk" ? "cs" : "sk"}">${t.lang === "sk" ? "Česky" : "Slovensky"}</a></li></ul></div>
    </div>
    <p class="footer-base">© ${new Date().getFullYear()} ${esc(f.rights)}</p>
  </div>
</footer>`;
}

function script(t) {
  const js = `(()=>{
const d=document,h=location.hash,q=location.search;
if(/access_token|refresh_token|error_description|type=recovery|type=signup|type=magiclink/.test(h)||/[?&](code|token_hash)=/.test(q)){location.replace("/app"+q+h);return}
try{if(Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k))){d.querySelectorAll("[data-cta]").forEach(a=>{a.href="/app";a.textContent=${JSON.stringify(t.nav.open)}});d.querySelectorAll("[data-guest]").forEach(a=>a.hidden=true)}}catch(e){}
const nav=d.querySelector("[data-nav]"),btn=d.querySelector(".menu-btn"),sheet=d.getElementById("menu");
const onScroll=()=>nav.classList.toggle("is-scrolled",scrollY>8);onScroll();addEventListener("scroll",onScroll,{passive:true});
const setMenu=o=>{btn.setAttribute("aria-expanded",o);btn.setAttribute("aria-label",o?btn.dataset.labelClose:btn.dataset.labelOpen);sheet.classList.toggle("is-open",o);d.body.style.overflow=o?"hidden":""};
btn.addEventListener("click",()=>setMenu(btn.getAttribute("aria-expanded")!=="true"));
sheet.addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false)});
d.addEventListener("keydown",e=>{if(e.key==="Escape"&&btn.getAttribute("aria-expanded")==="true"){setMenu(false);btn.focus()}});
matchMedia("(min-width:961px)").addEventListener("change",e=>{if(e.matches)setMenu(false)});
const openPrivacy=()=>{if(location.hash==="#ochrana-udajov")d.getElementById("ochrana-udajov").open=true};openPrivacy();addEventListener("hashchange",openPrivacy);
d.querySelectorAll("[data-open-privacy]").forEach(a=>a.addEventListener("click",()=>{d.getElementById("ochrana-udajov").open=true}));
const demo=d.querySelector("[data-demo]");
if(demo){const fill=demo.querySelector("[data-fill]"),dot=demo.querySelector("[data-dot]"),hit=demo.querySelector("[data-hit]"),target=61.5,reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const done=()=>{fill.style.width=target+"%";dot.style.left=target+"%";hit.classList.add("is-hit");demo.classList.add("is-paid")};
if(reduce)done();else{let start=null;const dur=1700,ease=x=>1-Math.pow(1-x,3);
const step=ts=>{if(start===null)start=ts;const p=Math.min(1,(ts-start)/dur),v=ease(p)*target;fill.style.width=v+"%";dot.style.left=v+"%";if(p<1)requestAnimationFrame(step);else done()};
const go=()=>setTimeout(()=>requestAnimationFrame(step),500);
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{threshold:.4});io.observe(demo)}else go()}}
const qd=d.querySelector("[data-qr-demo]");
if(qd){const data={sk:JSON.parse(qd.dataset.sk),cz:JSON.parse(qd.dataset.cz)};
d.querySelectorAll("[data-qr]").forEach(b=>b.addEventListener("click",()=>{const v=data[b.dataset.qr];d.querySelectorAll("[data-qr]").forEach(x=>x.setAttribute("aria-pressed",x===b));qd.classList.add("is-swapping");setTimeout(()=>{qd.querySelector("[data-qr-svg]").innerHTML=v.svg;["name","cur","acc"].forEach(k=>qd.querySelector('[data-k="'+k+'"]').textContent=v[k]);qd.classList.remove("is-swapping")},180)}))}
})();`;
  return `<script>${js.replace(/\n/g, "")}</script>`;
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
${script(t)}
</body>
</html>
`;
}

function build() {
  const sk = page(COPY.sk), cs = page(COPY.cs);
  fs.writeFileSync(path.join(ROOT, "index.html"), sk);
  fs.mkdirSync(path.join(ROOT, "cz"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "cz/index.html"), cs);
  fs.writeFileSync(path.join(ROOT, "404.html"), notFound(COPY.sk));
  fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /faktura/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const today = new Date().toISOString().slice(0, 10);
  const url = (loc) => `  <url>\n    <loc>${SITE}${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <xhtml:link rel="alternate" hreflang="sk" href="${SITE}/"/>\n    <xhtml:link rel="alternate" hreflang="cs" href="${SITE}/cz/"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>\n  </url>`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url("/")}\n${url("/cz/")}\n</urlset>\n`);
  return { sk: Buffer.byteLength(sk), cs: Buffer.byteLength(cs) };
}

module.exports = { build, page, COPY };
if (require.main === module) console.log(build());
