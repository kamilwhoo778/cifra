/* Guards for the app motion layer (work/app-motion.css, work/app-motion.js). Static checks of the source. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const css = read("work/app-motion.css"), js = read("work/app-motion.js"), build = read("work/build.js");

test("the motion layer is built into the app, after native.css and after every JS layer", () => {
  assert.match(build, /work\/native\.css','utf8'\)\+'\\n'\+fs\.readFileSync\('work\/app-motion\.css'/);
  assert.match(build, /\+'\\n'\+account\+'\\n'\+fs\.readFileSync\('work\/app-motion\.js'/);
});

test("keyframes and Web Animations move only transform and opacity", () => {
  for (const [, body] of css.matchAll(/@keyframes [\w-]+\{([\s\S]*?)\}\s*\}/g))
    for (const [, prop] of body.matchAll(/([a-z-]+):/g)) assert.ok(["opacity", "transform"].includes(prop), "keyframe animates " + prop);
  for (const [frame] of js.matchAll(/\{ (?:opacity|transform):[^}]*\}/g))
    for (const [, prop] of frame.matchAll(/(\w+):/g)) assert.ok(["opacity", "transform", "offset"].includes(prop), "WAAPI frame animates " + prop);
});

test("every moving rule has a reduced-motion branch", () => {
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test("no glow, gradient decoration or glass in the app layer", () => {
  assert.doesNotMatch(css, /backdrop-filter|radial-gradient|text-shadow/);
  assert.doesNotMatch(css, /box-shadow:0 0 \d+px/);
});
