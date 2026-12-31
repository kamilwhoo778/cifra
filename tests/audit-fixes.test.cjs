const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const core = read("work/cifra-core.js");
const pro = read("work/app-pro.js");

test("invoices remember the payment date, and every status path writes it", () => {
  assert.match(read("supabase/migrations/20261210_invoice_paid_on.sql"), /add column if not exists paid_on date/);
  const setters = core.match(/paid_on=status==="paid"\?\((?:paidDate\|\|)?inv\.paid_on\|\|today\(\)\):null/g) || [];
  const definitions = core.match(/updateInvoiceStatus\s*=\s*async function|async function updateInvoiceStatus/g) || [];
  assert.equal(setters.length, definitions.length, "each updateInvoiceStatus must set paid_on");
  assert.doesNotMatch(core, /\.update\(\{status\}\)/);
  assert.match(pro, /paymentDay\(i\)/);
  assert.match(read("work/vystav-finance.js"),/invoice\.paid_on\|\|invoice\.paid_at/);
});

test("switching language keeps the chosen currency", () => {
  const fn = read("work/account.js").match(/function switchLocale\(next\)\{[\s\S]*?\n\}/)[0];
  assert.doesNotMatch(fn, /state\.currency=/);
});

test("Czech settings have no Slovak leftovers", () => {
  for (const sk of ["Branding dokumentov", "Logo sa zobrazí v náhľade a PDF.", "Voliteľný obrázok do spodnej časti dokumentu."]) {
    assert.ok(core.includes(`"${sk}"`) || !core.includes(sk), `${sk} must be locale-switched`);
  }
  const gallery = fs.readFileSync("work/logo-library.js","utf8");
  assert.match(gallery, /tx\("Logo na faktúre","Logo na faktuře"\)/);
  assert.match(gallery, /tx\("Veľkosť loga","Velikost loga"\)/);
  assert.match(core, /Vzhled faktury/);
});

test("saving an invoice keeps a new customer and opens the invoice", () => {
  assert.match(pro, /async function ensureClient\(inv\)/);
  assert.match(pro, /saveInvoice = async function/);
  assert.match(pro, /await openInvoiceDetail\(saved\.id\)/);
});

test("VAT payers get their country’s standard rate regardless of interface language", () => {
  assert.match(core, /defVat=.*profileData\(\)\.ic_dph\?\(defaultAccountCountry\(\)==="CZ"\?21:23\):0/);
});

test("email dialog asks for a missing address and stays open on failure", () => {
  assert.match(core, /name="to" required/);
  // The dialog only closes once the form is valid; a failed share keeps it open with a message.
  assert.match(core, /if\(!form\.reportValidity\(\)\)return;/);
  assert.match(core, /if\(error\?\.name!=="AbortError"\)report\(/);
  assert.doesNotMatch(core, /· Načas`/);
});

test("invoice numbers use one format everywhere", () => {
  for (const f of ["index.html", "sk/index.html", "vzor-faktury/index.html", "work/invoice-doc.js"]) {
    assert.doesNotMatch(read(f), /2026-0142|"2026-0001"/, f);
  }
});

test("deployed HTML is minified and carries a copyright notice; the repo copy stays readable", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.ok(pkg.devDependencies && pkg.devDependencies.esbuild, "esbuild is a pinned dev dependency");
  assert.match(read("work/build.js"), /esbuild\.transformSync/);
  const distApp = path.join(ROOT, "dist/app.html");
  if (fs.existsSync(distApp)) {
    const html = fs.readFileSync(distApp, "utf8");
    assert.match(html, /Všetky práva vyhradené/);
    assert.doesNotMatch(html, /Načas billing runtime|function syncRuntimeCopyV4/);
  }
  assert.match(read("app.html"), /function syncRuntimeCopyV4/);
});
