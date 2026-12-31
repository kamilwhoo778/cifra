/* Scroll check for the landing motion (run on GitHub Actions; see .github/workflows/motion.yml).
     node scripts/ui/motion-check.cjs                 -> local dist/ (run `npm run build` first), fails on problems
     node scripts/ui/motion-check.cjs --live=<url>     -> a deployed site, report only
   At 1440x900 it scrolls the whole page down and back up in steps and checks that
   - there are no console errors, page errors or failed same-origin requests,
   - the laptop lid frame (data-frame on .notebook) rises on the way down and falls on the way back up,
   - every scroll-revealed block ([data-sr]) is shown on the way down and hidden again once it is
     below the viewport on the way back up,
   - at every stop, all text in the upper 85% of the viewport is fully opaque (nothing half-hidden at rest),
   - with reduced motion everything is in its final state (opacity 1, no transform) and nothing moves. */
const { startServer, launch } = require("./harness.cjs");

const live = (process.argv.find(a => a.startsWith("--live=")) || "").slice(7);
const paths = (process.argv.find(a => a.startsWith("--paths=")) || "--paths=/,/sk/").slice(8).split(",");
const problems = [];
const fail = msg => { problems.push(msg); console.log("FAIL " + msg); };

function snapshot() {
  const vh = innerHeight, n = document.querySelector(".notebook");
  const op = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const skip = el => el.closest('[aria-hidden="true"],[hidden],.hidden,details:not([open]) > :not(summary)') ||
    getComputedStyle(el).visibility === "hidden" || getComputedStyle(el).display === "none";
  const dim = [];
  for (const el of document.querySelectorAll("h1,h2,h3,p,li,summary,a,button,small,strong")) {
    if (!el.textContent.trim() || skip(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height === 0 || r.top < 84 || r.bottom > vh * 0.85) continue;
    const o = op(el);
    if (o < 0.99) dim.push(`${el.tagName.toLowerCase()}.${el.className || ""} "${el.textContent.trim().slice(0, 40)}" opacity ${o.toFixed(2)}`);
  }
  return {
    y: Math.round(scrollY), max: document.documentElement.scrollHeight - vh,
    frame: n ? Number(n.dataset.frame ?? -1) : -1, canvas: (() => { const c = n && n.querySelector(".mbp"); if (!c || c.width < 4) return ""; try { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let a = 0; for (let k = 3; k < d.length; k += 4096) a += d[k]; return String(a); } catch (e) { return "err"; } })(), is3d: !!(n && n.classList.contains("is-3d")),
    lid: document.querySelector(".lid")?.style.transform || "", toggle: !!document.querySelector(".demo-toggle"),
    html: document.documentElement.className,
    sr: [...document.querySelectorAll("[data-sr]")].map(e => [e.dataset.sr, e.classList.contains("sr-in"), Math.round(e.getBoundingClientRect().top)]),
    dim
  };
}

async function run(browser, base, path, reduced) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  if (!live) await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("requestfailed", r => { if (r.url().startsWith(base)) errors.push("requestfailed: " + r.url() + " " + (r.failure()?.errorText || "")); });
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(1600);
  const label = `${path} ${reduced ? "reduced" : "motion"}`;
  const first = await page.evaluate(snapshot);
  console.log(`${label}: html="${first.html}" toggle=${first.toggle} is3d=${first.is3d} frame=${first.frame} sr=${first.sr.length} height=${first.max}`);
  const stops = [];
  for (let y = 0; y < first.max; y += 450) stops.push(y);
  stops.push(first.max);
  const down = [], up = [];
  for (const [list, ys] of [[down, stops], [up, [...stops].reverse()]]) {
    for (const y of ys) {
      await page.evaluate(v => scrollTo(0, v), y);
      await page.waitForTimeout(reduced ? 150 : 1300);
      const s = await page.evaluate(snapshot);
      list.push(s);
      for (const d of s.dim) fail(`${label} y=${s.y}: text not fully visible at rest: ${d}`);
    }
  }
  await page.waitForTimeout(300);
  for (const e of errors) fail(`${label}: ${e}`);
  const frames = s => s.map(x => x.frame);
  console.log(`${label}: frames down ${frames(down).join(",")} | up ${frames(up).join(",")}`);
  console.log(`${label}: canvas alpha down ${down.map(s => s.canvas).join(",")} | up ${up.map(s => s.canvas).join(",")}`);
  if (!reduced) {
    const fd = frames(down), fu = frames(up);
    if (!down.some(s => s.is3d)) fail(`${label}: rendered laptop never loaded`);
    if (Math.max(...fd) <= 0) fail(`${label}: lid never opened on the way down`);
    if (fu[fu.length - 1] !== 0) fail(`${label}: lid did not close again at the top (frame ${fu[fu.length - 1]})`);
    const iMax = fd.indexOf(Math.max(...fd));
    if (!fd.slice(0, iMax + 1).some(f => f > 0 && f < Math.max(...fd))) fail(`${label}: lid jumped open without intermediate frames`);
    if (first.toggle) fail(`${label}: play button still present`);
    // Each revealed block: shown on the way down, hidden again on the way up once below the viewport.
    const n = first.sr.length;
    if (n < 10) fail(`${label}: only ${n} scroll-revealed blocks`);
    for (let i = 0; i < n; i++) {
      const name = first.sr[i][0];
      if (!down.some(s => s.sr[i] && s.sr[i][1])) fail(`${label}: [data-sr=${name}] #${i} never revealed`);
      const below = up.filter(s => s.sr[i] && s.sr[i][2] > 900 + 40);
      if (below.length && below.some(s => s.sr[i][1])) fail(`${label}: [data-sr=${name}] #${i} not reversed when back below the fold`);
      if (!below.length && first.sr[i][2] > 900 + 40) fail(`${label}: [data-sr=${name}] #${i} was never back below the fold`);
    }
  } else {
    const moved = await page.evaluate(() => [...document.querySelectorAll("[data-sr]")].filter(e => {
      const s = getComputedStyle(e); return Number(s.opacity) < 1 || (s.translate !== "none" && s.translate !== "0px") || (s.scale !== "none" && s.scale !== "1");
    }).length);
    if (moved) fail(`${label}: ${moved} blocks are not in their final state under reduced motion`);
    const fs = new Set(frames(down).concat(frames(up)));
    if (fs.size > 1) fail(`${label}: lid frame changed under reduced motion (${[...fs].join(",")})`);
  }
  await ctx.close();
}

(async () => {
  const server = live ? null : await startServer();
  const base = (live || server.host).replace(/\/$/, "");
  const browser = await launch();
  try {
    for (const p of paths) for (const reduced of [false, true]) await run(browser, base, p, reduced);
  } finally { await browser.close(); if (server) await server.close(); }
  console.log(problems.length ? `${problems.length} problem(s)` : "motion check passed");
  if (problems.length && !live) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
