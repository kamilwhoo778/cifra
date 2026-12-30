/* Writes the snapshots the redesign guard tests compare against.
   Run only when a PR intentionally adds, moves out of scope or changes user-visible copy or protected code,
   and list every changed string or file in that PR's description:
     node scripts/redesign-guard-snapshots.cjs            (prints the diff, writes nothing)
     node scripts/redesign-guard-snapshots.cjs --update   (writes tests/snapshots/*.json) */
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, appCopy, protectedHashes } = require("../tests/helpers/source-scan.cjs");

const dir = path.join(ROOT, "tests", "snapshots");
const copyFile = path.join(dir, "app-copy.json"), codeFile = path.join(dir, "protected-code.json");
const load = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
const copy = appCopy(), code = protectedHashes();

const old = new Set(load(copyFile) || []), now = new Set(copy);
const added = copy.filter(s => !old.has(s)), removed = [...old].filter(s => !now.has(s));
console.log(`copy: ${copy.length} strings, +${added.length} -${removed.length}`);
for (const s of added) console.log("  + " + s);
for (const s of removed) console.log("  - " + s);
const before = load(codeFile) || { files: {}, functions: {} };
for (const group of ["files", "functions"]) for (const [k, v] of Object.entries(code[group]))
  if (before[group][k] !== v) console.log(`protected ${group}: changed ${k}`);

if (process.argv.includes("--update")) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(copyFile, JSON.stringify(copy, null, 1) + "\n");
  fs.writeFileSync(codeFile, JSON.stringify(code, null, 1) + "\n");
  console.log("snapshots written");
}
