const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { page, COPY } = require("../work/landing/build-landing.js");

for (const [key, t] of Object.entries(COPY)) {
  const html = page(t);
  test(`landing ${key}: one h1, title and description within search-result limits`, () => {
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    assert.ok(t.title.length <= 60, `title ${t.title.length} chars`);
    assert.ok(t.description.length >= 120 && t.description.length <= 160, `description ${t.description.length} chars`);
    assert.match(html, new RegExp(`<html lang="${t.lang}">`));
  });
  test(`landing ${key}: canonical, hreflang pair, Open Graph image`, () => {
    assert.match(html, new RegExp(`<link rel="canonical" href="https://nacas.pages.dev${t.path.replace("/", "\\/")}">`));
    for (const lang of ["sk", "cs", "x-default"]) assert.match(html, new RegExp(`hreflang="${lang}"`));
    assert.match(html, new RegExp(`og:image" content="https://nacas.pages.dev/assets/og-${t.lang}.png"`));
    assert.ok(fs.existsSync(`assets/og-${t.lang}.png`));
  });
  test(`landing ${key}: structured data is valid JSON with FAQ matching the visible questions`, () => {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    assert.equal(faq.mainEntity.length, t.faq.items.length);
    assert.ok(blocks.some((b) => b["@type"] === "SoftwareApplication"));
  });
  test(`landing ${key}: every in-page anchor has a target and CTAs go to the app`, () => {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, id] of html.matchAll(/href="(?:\/|\/cz\/)?#([^"]+)"/g)) assert.ok(ids.has(id), `missing #${id}`);
    assert.match(html, /href="\/app\?mode=signup"/);
    assert.match(html, /href="\/app\?mode=login"/);
  });
  test(`landing ${key}: stays light and respects reduced motion`, () => {
    assert.ok(Buffer.byteLength(html) < 90000, `${Buffer.byteLength(html)} bytes`);
    assert.doesNotMatch(html, /<script src=/, "no external scripts");
    assert.match(html, /prefers-reduced-motion/);
  });
}

test("routing: app lives on /app, public invoices and contact are rewritten to it, landing is indexable", () => {
  const redirects = fs.readFileSync("_redirects", "utf8");
  assert.match(redirects, /^\/faktura\/\*\s+\/app\s+200$/m);
  assert.match(redirects, /^\/kontakt\s+\/app\s+200$/m);
  assert.doesNotMatch(redirects, /^\/\*\s+\/index\.html/m, "no catch-all: real 404 for unknown URLs");
  assert.match(fs.readFileSync("robots.txt", "utf8"), /Sitemap: https:\/\/nacas\.pages\.dev\/sitemap\.xml/);
  assert.match(fs.readFileSync("app.html", "utf8"), /<meta name="robots" content="noindex" \/>/);
  assert.match(fs.readFileSync("work/cifra-core.js", "utf8"), /dataset\.appOnly==="1"/);
});
