/* Guards for the native macOS / iOS redesign (docs/redesign/SPEC.md, PR 1).
   They must pass unchanged through every redesign PR unless that PR lists the change. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { ROOT, read, walk, functionSource, appCopy, protectedHashes } = require("./helpers/source-scan.cjs");
const { calculateInvoice } = require("../work/vystav-finance.js");

const snapshot = name => JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "snapshots", name), "utf8"));
const UPDATE = "If the change is intended, run `node scripts/redesign-guard-snapshots.cjs --update` and list it in the PR.";

test("the source scanner reads strings, template parts and regexes correctly", () => {
  const found = [];
  const code = [
    "// 'ignored comment'",
    "const a = \"Uložiť faktúru\", b = 'Sp\\u00e4ť', re = /[\"']x/g, d = 10 / 2 / 1;",
    "const c = `Faktúra ${n ? `vnútri ${x}` : '—'} je uhradená`;",
    "/* \"ignored block\" */"
  ].join("\n");
  walk(code, 0, { onString: s => found.push(s) });
  assert.deepEqual(found.filter(Boolean), ["Uložiť faktúru", "Späť", "Faktúra ", "vnútri ", "—", " je uhradená"]);
  const src = "function a(){return {x:'}'}}\nasync function b(q=1){if(q){return `${q}}`}}";
  assert.equal(functionSource(src, "a"), "function a(){return {x:'}'}}");
  assert.equal(functionSource(src, "b"), "async function b(q=1){if(q){return `${q}}`}}");
});

test("user-visible SK/CZ app copy is unchanged", () => {
  const expected = snapshot("app-copy.json"), actual = appCopy();
  const want = new Set(expected), have = new Set(actual);
  const added = actual.filter(s => !want.has(s)), removed = expected.filter(s => !have.has(s));
  assert.deepEqual({ added, removed }, { added: [], removed: [] }, "App copy changed. " + UPDATE);
  for (const s of ["Uložiť faktúru", "Uložit fakturu", "Meškajú", "Hľadať (Ctrl+K)", "Označiť ako uhradenú", "Späť"])
    assert.ok(have.has(s), `expected copy "${s}" to be covered`);
});

test("invoice document, totals, VAT, QR, PDF fonts, numbering, sync and 2FA code is unchanged", () => {
  const expected = snapshot("protected-code.json"), actual = protectedHashes();
  for (const group of ["files", "functions"]) {
    assert.deepEqual(Object.keys(actual[group]).sort(), Object.keys(expected[group]).sort(), `protected ${group} list`);
    for (const [key, hash] of Object.entries(expected[group])) {
      assert.notEqual(actual[group][key], "missing", `${key} not found`);
      assert.equal(actual[group][key], hash, `${key} changed. ` + UPDATE);
    }
  }
});

test("invoice totals and VAT for the demo lines stay exact", () => {
  const lines = [
    { description: "Návrh vizuálnej identity", quantity: "1", unit_price: "1 240,00" },
    { description: "Grafické práce", quantity: "12,5", unit_price: "60" },
    { description: "Dokumentácia", quantity: "3", unit_price: "10,15" }
  ];
  const golden = { 0: [0, 202045], 5: [10102, 212147], 12: [24245, 226290], 19: [38389, 240434], 21: [42429, 244474], 23: [46470, 248515] };
  for (const [rate, [vat, total]] of Object.entries(golden)) {
    const r = calculateInvoice(lines, Number(rate));
    assert.deepEqual(r.lines.map(l => l.totalMinor), [124000, 75000, 3045], `lines at ${rate} %`);
    assert.deepEqual([r.subtotalMinor, r.vatMinor, r.totalMinor], [202045, vat, total], `totals at ${rate} %`);
  }
});

test("next invoice number follows the loaded invoices and starts at 0001 on a cold start", () => {
  // Redesign PRs that add new entry points to the editor (toolbar, shortcut, sheet) must wait for invoices
  // to load first: with an empty list the next number is <year>0001, which may already exist on the server.
  const source = functionSource(read("work/cifra-core.js"), "nextNumber");
  const run = invoices => {
    const ctx = { state: { invoices }, Date: class extends Date { constructor() { super("2026-12-30T12:00:00Z"); } }, String, Number, Math };
    return vm.runInNewContext(source + ";nextNumber()", ctx);
  };
  assert.equal(run([]), "20260001");
  // Other years and manual references do not move the sequence.
  assert.equal(run(["20260138", "20260142", "20260141", "20250999", "FA-2026-01"].map(number => ({ number }))), "20260143");
});
