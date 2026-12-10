const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..");
const load = () => import(pathToFileURL(path.join(ROOT, "functions/api/firma.js")).href);
const call = async (mod, qs) => { const r = await mod.onRequestGet({ request: new Request("https://nacas.test/api/firma?" + qs) }); return { status: r.status, body: await r.json() }; };

function mockFetch(routes) {
  const orig = globalThis.fetch;
  globalThis.fetch = async (url) => {
    for (const [part, res] of routes) if (String(url).includes(part)) return typeof res === "function" ? res() : new Response(JSON.stringify(res.body), { status: res.status || 200 });
    return new Response("{}", { status: 404 });
  };
  return () => { globalThis.fetch = orig; };
}

test("IČO lookup: ARES record maps to name, street, city, zip and DIČ", async () => {
  const restore = mockFetch([["ares.gov.cz", { body: { ico: "27074358", obchodniJmeno: "Asseco Central Europe, a.s.", dic: "CZ27074358", sidlo: { nazevObce: "Praha", nazevMestskehoObvodu: "Praha 4", nazevUlice: "Budějovická", cisloDomovni: 778, cisloOrientacni: 3, cisloOrientacniPismeno: "a", psc: 14000 } } }]]);
  try {
    const { status, body } = await call(await load(), "ico=27074358&country=CZ");
    assert.equal(status, 200);
    assert.deepEqual({ name: body.name, street: body.street, city: body.city, zip: body.zip, dic: body.dic, country: body.country }, { name: "Asseco Central Europe, a.s.", street: "Budějovická 778/3a", city: "Praha 4", zip: "140 00", dic: "CZ27074358", country: "CZ" });
  } finally { restore(); }
});

test("IČO lookup: Slovak register uses the current name and address, flags dissolved firms", async () => {
  const restore = mockFetch([["api.statistics.sk", { body: { results: [{ fullNames: [{ value: "Old s.r.o.", validTo: "2001-01-01" }, { value: "Nova, s.r.o." }], addresses: [{ street: "Hlavná", buildingNumber: "1", postalCodes: ["81101"], municipality: { value: "Bratislava" } }] }] } }]]);
  try {
    const { status, body } = await call(await load(), "ico=35757442&country=SK");
    assert.equal(status, 200);
    assert.equal(body.name, "Nova, s.r.o.");
    assert.equal(body.street, "Hlavná 1");
    assert.equal(body.zip, "811 01");
    assert.equal(body.dissolved, false);
  } finally { restore(); }
});

test("IČO lookup: bad input is 400, unknown IČO is 404, both registries down is 502", async () => {
  const mod = await load();
  assert.equal((await call(mod, "ico=abc")).status, 400);
  let restore = mockFetch([["ares.gov.cz", { status: 404, body: {} }], ["api.statistics.sk", { body: { results: [] } }]]);
  try { assert.equal((await call(mod, "ico=12345678")).status, 404); } finally { restore(); }
  restore = mockFetch([["ares.gov.cz", { status: 503, body: {} }], ["api.statistics.sk", { status: 429, body: {} }]]);
  try { assert.equal((await call(mod, "ico=12345678")).status, 502); } finally { restore(); }
});

test("IČO lookup: one registry failing falls back to the other", async () => {
  const restore = mockFetch([["api.statistics.sk", { status: 500, body: {} }], ["ares.gov.cz", { body: { ico: "00006947", obchodniJmeno: "Ministerstvo financí", sidlo: { nazevObce: "Praha", psc: 11800 } } }]]);
  try {
    const { status, body } = await call(await load(), "ico=00006947&country=SK");
    assert.equal(status, 200);
    assert.equal(body.source, "ARES");
  } finally { restore(); }
});

test("app wires the IČO button into settings and client forms", () => {
  const html = fs.readFileSync(path.join(ROOT, "app.html"), "utf8");
  assert.match(html, /\/api\/firma\?ico=/);
  assert.match(html, /ico-fetch/);
  assert.match(html, /input\[name="ico"\]:not\(\[data-lookup\]\)/);
});

test("privacy and terms page exists in both languages and is linked from the footer", () => {
  const cs = fs.readFileSync(path.join(ROOT, "ochrana-udaju/index.html"), "utf8");
  const sk = fs.readFileSync(path.join(ROOT, "sk/ochrana-udajov/index.html"), "utf8");
  assert.match(cs, /<h1>Ochrana údajů a[\s\u00a0]podmínky<\/h1>/);
  assert.match(sk, /<h1>Ochrana údajov a[\s\u00a0]podmienky<\/h1>/);
  assert.match(cs, /Podmínky použití/);
  assert.match(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /href="\/ochrana-udaju\/"/);
  assert.match(fs.readFileSync(path.join(ROOT, "sk/index.html"), "utf8"), /href="\/sk\/ochrana-udajov\/"/);
  assert.match(fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8"), /\/ochrana-udaju\//);
  assert.match(fs.readFileSync(path.join(ROOT, "work/build.js"), "utf8"), /'ochrana-udaju'/);
});
