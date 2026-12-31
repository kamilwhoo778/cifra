/* Guards for the live-review fixes in work/native.css and the detector in work/build.js
   (E:\nacas-check\REVIEW-LIVE.md items 2-8). Static checks: they read the source, not a browser. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(ROOT, "work", "native.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const build = fs.readFileSync(path.join(ROOT, "work", "build.js"), "utf8");

test("native motion sets the full animation shorthand, so the app-polish.css animation:none blanket cannot keep the name none", () => {
  assert.doesNotMatch(css, /animation-(duration|delay|name)\s*:/, "a longhand alone does nothing under animation:none!important");
  assert.match(css, /\.page \.nc-bars i\{animation:nc-rise \.3s[^}]*!important\}/, "A11 chart bars");
  assert.match(css, /\.mobile-skeleton\{animation:native-fade [^}]*\.3s backwards!important\}/, "A12 skeleton starts hidden and fades in after 300 ms");
  const menus = css.match(/[^{}]*\.action-menu,\.notification-menu,\[data-notification-menu\]\)\{[^}]*animation:[^}]*\}/g) || [];
  assert.equal(menus.length, 2, "A5 menu rules (motion and reduced motion)");
  for (const rule of menus) {
    assert.match(rule, /:is\(#app,#dialog,body\)/, "menu rule needs id specificity to beat .app .topbar *");
    assert.match(rule, /!important\}$/, "menu animation needs !important");
  }
});

test("iOS sheet is pinned to the bottom edge", () => {
  assert.match(css, /html\.native-ios body #dialog \.dialog\{align-self:end!important\}/);
});

test("reduced-transparency fallback only touches glass bars and comes last", () => {
  const blocks = css.split("@media (prefers-reduced-transparency:reduce),(prefers-contrast:more)");
  assert.equal(blocks.length, 2, "one fallback block");
  const fallback = blocks[1];
  assert.doesNotMatch(fallback, /@media/, "the fallback is the last block in the file");
  assert.doesNotMatch(fallback, /html:is\(\.native-mac,\.native-ios\)/, "Safari-tab iOS bars are not glass");
  assert.match(fallback, /:is\(html\.native-mac,html\.native-ios\.native-standalone\)/);
});

test("hover reads one way: sidebar rows, list rows and metric cards share one state layer (work/app-layout.css)", () => {
  assert.doesNotMatch(css, /\[data-pro-filter\]:hover/, "no separate metric-card hover tint in native.css");
  const layout = fs.readFileSync(path.join(ROOT, "work", "app-layout.css"), "utf8");
  assert.match(layout, /\.sidebar :is\(\.side-nav button,\.nc-nav \.nc-btn\)[^{]*\.invoice-table tbody tr,\[data-pro-filter\]\)\:hover\{background-image:var\(--m-layer-hover\)!important\}/);
});

test("platform detector gives the iPhone look only for more than one touch point (SPEC §2)", () => {
  assert.match(build, /\|\|touch>1\)c\.add\(\\'native-ios\\'\)/);
  assert.doesNotMatch(build, /touch>0/);
});
