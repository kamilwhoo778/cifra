/* Spustí testy s `--test-isolation=none`, ak ho tento Node pozná (rýchlejšie, bez podprocesov); inak s predvoleným izolovaním.
   Nahrádza priame `node --test --test-isolation=none`, ktoré na Node 22.x padá s „bad option“. */
const { spawnSync } = require("child_process");
const fs = require("fs");
const files = fs.readdirSync("tests").filter((f) => f.endsWith(".test.cjs")).map((f) => "tests/" + f);
const flags = process.allowedNodeEnvironmentFlags.has("--test-isolation") ? ["--test-isolation=none"] : [];
process.exit(spawnSync(process.execPath, ["--test", ...flags, ...files], { stdio: "inherit" }).status ?? 1);
