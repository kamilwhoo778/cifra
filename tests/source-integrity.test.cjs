const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const core = fs.readFileSync("work/cifra-core.js", "utf8");
const build = fs.readFileSync("work/build.js", "utf8");
const migration = fs.readFileSync("supabase/migrations/20260731_security_and_atomic_invoices.sql", "utf8");

test("browser cache is scoped to the authenticated user", () => {
  assert.match(core, /vystav-\$\{state\.session\?\.user\?\.id\|\|"anonymous"\}-\$\{k\}/);
  assert.doesNotMatch(core, /const localKey=k=>`cifra-\$\{k\}`/);
});

test("financial calculations use the dedicated minor-unit module", () => {
  assert.match(core, /VystavFinance\.calculateInvoice/);
  assert.match(build, /vystav-finance\.js/);
  assert.match(build, /<script>'\+finance\+'<\/script>/);
});

test("invoice item ownership and atomic persistence are migrated", () => {
  assert.match(migration, /invoice_item_belongs_to_user/);
  assert.match(migration, /save_invoice_with_items/);
  assert.match(core, /saveInvoiceRemoteAtomic/);
});

test("Czech document language uses the valid BCP 47 code", () => {
  assert.match(core, /state\.locale==="CZ"\?"cs":"sk"/);
  assert.doesNotMatch(core, /documentElement\.lang=state\.locale\.toLowerCase/);
});


test("client empty-state actions and notification popover are wired", () => {
  assert.match(core, /\$\$\("\[data-create=client\]"\)\.forEach/);
  assert.match(core, /toggleNotificationMenu/);
  assert.match(core, /data-notification-menu/);
  assert.match(core, /\$\$\("\[data-notification-invoice\]",panel\)\.forEach/);
  assert.match(core, /\$\$\("\[data-create=\'client\'\]",page\)\.forEach/);
  assert.doesNotMatch(core, /Všetky upozornenia máš prečítané/);
});

test("app and public pages share the same radius for buttons and action links", () => {
  const tokens = fs.readFileSync("tokens.css", "utf8");
  assert.match(tokens, /--radius-control:\s*8px;/);
  const controls = tokens.slice(tokens.indexOf("@layer nacas-controls"));
  assert.match(controls, /button\b/);
  assert.match(controls, /\.btn\b/);
  assert.match(controls, /border-radius:\s*var\(--radius-control\)\s*!important/);
  const app = fs.readFileSync("app.html", "utf8");
  assert.ok(/href="\/tokens\.css(?:\?[^"]*)?"/.test(app));
  const pages = ["", "sk/"].flatMap(lang =>
    ["index.html", "qr-platba/index.html", "vzor-faktury/index.html"].map(page => lang+page));
  for (const page of [...pages, "404.html"]) {
    assert.ok(fs.readFileSync(page, "utf8").includes(controls.trim()), page);
  }
});
