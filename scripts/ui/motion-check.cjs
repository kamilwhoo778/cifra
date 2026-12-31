/* Scroll check for the landing motion (run on GitHub Actions; see .github/workflows/motion.yml).
     node scripts/ui/motion-check.cjs                 -> local dist/ (run `npm run build` first), fails on problems
     node scripts/ui/motion-check.cjs --live=<url>     -> a deployed site, report only
   At 1440x900 it scrolls the whole page down and back up in steps and checks that
   - there are no console errors, page errors or failed same-origin requests,
   - the laptop lid frame (data-frame on .notebook) rises on the way down and falls on the way back up,
   - every scroll-revealed block ([data-sr]) is shown on the way down and hidden again once it is
     below the viewport on the way back up,
   - at every stop, all text in the upper 85% of the viewport is fully opaque (nothing half-hidden at rest),
   - with reduced motion everything is in its final state (opacity 1, no transform) and nothing moves.
   Send scene (.send, after the three steps): scrolled to each key step down and back up, it checks that the invoice
   moves from the laptop screen into the envelope, the flap closes, the envelope leaves the viewport going down and
   comes back going up, and saves one 1440x900 screenshot per step (motion-shots/, uploaded by motion.yml).
   With reduced motion the scene is the still final state: sealed envelope and the "sent" note.
   Opening: at scroll 0 the whole laptop is in view (1440x900 and a 390x844 phone), the hero has no envelope, the
   lid is closed and part-opens a third of a screen down (shots: hero-rest, hero-mid-open, phone-rest). */
const fs = require("node:fs");
const { startServer, launch } = require("./harness.cjs");
const SHOTS = process.env.MOTION_SHOTS || "motion-shots";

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

function sendSnap() {
  const s = document.querySelector(".send");
  if (!s) return null;
  const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height }; };
  const env = s.querySelector(".env"), card = s.querySelector(".send-card");
  const op = e => Number(getComputedStyle(e).opacity);
  return {
    s: Number(s.dataset.s ?? -1), start: Number(s.dataset.start), len: Number(s.dataset.len), y: Math.round(scrollY),
    open: env.classList.contains("is-open"), styled: env.hasAttribute("style"), env: R(env), card: R(card),
    screen: R(document.querySelector(".workspace-demo")), cardOp: op(card), envOp: op(s.querySelector(".env-front")),
    chipOp: op(s.querySelector(".send-chip")), vw: innerWidth, vh: innerHeight
  };
}
const inView = (r, x) => r.r > 0 && r.l < x.vw && r.b > 0 && r.t < x.vh;
const inside = (p, r) => p.cx > r.l && p.cx < r.r && p.cy > r.t && p.cy < r.b;
const near = (a, b, tol) => Math.hypot(a.cx - b.cx, a.cy - b.cy) < tol;

// Key steps of the send scene as fractions of its scroll range (journey.js sendPose).
const STEPS = [["1-making", -.3], ["2-lift", .12], ["3-in-envelope", .56], ["4-sealed", .74], ["5-flying", .86], ["6-sent", 1.12]];
async function sendScene(page, label, lang, reduced) {
  const first = await page.evaluate(sendSnap);
  if (!first) { fail(`${label}: send scene (.send) missing`); return; }
  if (reduced) {
    await page.evaluate(v => scrollTo(0, v), Math.max(0, first.start + first.len * .5));
    await page.waitForTimeout(300);
    const x = await page.evaluate(sendSnap);
    console.log(`${label}: send still state open=${x.open} styled=${x.styled} chip=${x.chipOp}`);
    if (x.open || x.styled || x.chipOp < .99 || x.envOp < .99) fail(`${label}: send scene is not the still sealed + sent state under reduced motion`);
    return;
  }
  const at = {};
  for (const [dir, list] of [["down", STEPS], ["up", [...STEPS].reverse()]]) {
    for (const [name, f] of list) {
      await page.evaluate(v => scrollTo(0, v), Math.max(0, Math.round(first.start + first.len * f)));
      await page.waitForTimeout(1200);
      const x = await page.evaluate(sendSnap), dim = (await page.evaluate(snapshot)).dim;
      at[dir + name] = x;
      for (const d of dim) fail(`${label} send ${name} ${dir}: text not fully visible at rest: ${d}`);
      console.log(`${label}: send ${dir} ${name} y=${x.y} s=${x.s} open=${x.open} card=(${Math.round(x.card.cx)},${Math.round(x.card.cy)}) op=${x.cardOp.toFixed(2)} env=(${Math.round(x.env.l)},${Math.round(x.env.t)},${Math.round(x.env.r)},${Math.round(x.env.b)}) in=${inView(x.env, x)} chip=${x.chipOp.toFixed(2)}`);
      if (dir === "down" && !live) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: `${SHOTS}/${lang}-${name}.png` });
      }
    }
  }
  for (const dir of ["down", "up"]) {
    const g = n => at[dir + n], tag = `${label} send (${dir})`;
    if (g("1-making").s !== 0 || g("1-making").cardOp > .05 || g("1-making").envOp > .05) fail(`${tag}: scene not at rest before it starts`);
    if (!(g("2-lift").cardOp > .95 && near(g("2-lift").card, g("2-lift").screen, g("2-lift").screen.w * .2))) fail(`${tag}: invoice does not start on the laptop screen`);
    if (!g("2-lift").open || !g("3-in-envelope").open) fail(`${tag}: flap not open while the invoice goes in`);
    if (!inside(g("3-in-envelope").card, g("3-in-envelope").env)) fail(`${tag}: invoice did not move into the envelope`);
    if (g("4-sealed").open) fail(`${tag}: flap did not close`);
    if (!inView(g("4-sealed").env, g("4-sealed")) || g("4-sealed").envOp < .95) fail(`${tag}: sealed envelope not in view`);
    if (inView(g("6-sent").env, g("6-sent"))) fail(`${tag}: envelope did not leave the viewport`);
    if (g("6-sent").chipOp < .95) fail(`${tag}: "sent" note not shown`);
  }
}

// The page opens on the laptop: at scroll 0 the whole laptop is in view below the header, the hero has no
// envelope and the lid is closed; it opens as you start to scroll. Shots: hero at rest and mid-open.
function heroSnap() {
  const n = document.querySelector(".notebook"), r = n.getBoundingClientRect(), nav = document.querySelector(".nav");
  return { y: Math.round(scrollY), top: r.top, bottom: r.bottom, left: r.left, right: r.right, navBottom: nav ? nav.getBoundingClientRect().bottom : 0,
    vw: innerWidth, vh: innerHeight, frame: Number(n.dataset.frame ?? -1), is3d: n.classList.contains("is-3d"),
    lid: document.querySelector(".lid").style.transform, envInHero: !!document.querySelector(".hero .env,.hero-art"), h1: !!document.querySelector(".hero h1") };
}
function laptopInView(label, x) {
  console.log(`${label}: laptop at y=${x.y} (${Math.round(x.left)},${Math.round(x.top)})-(${Math.round(x.right)},${Math.round(x.bottom)}) nav=${Math.round(x.navBottom)} vw=${x.vw} vh=${x.vh} frame=${x.frame}`);
  if (x.top < x.navBottom - 1 || x.bottom > x.vh + 1 || x.left < -1 || x.right > x.vw + 1 || x.bottom - x.top < 40) fail(`${label}: laptop not fully in view at scroll 0`);
  if (x.envInHero) fail(`${label}: envelope still in the hero`);
  if (!x.h1) fail(`${label}: hero headline missing`);
}
async function heroCheck(page, label, lang, reduced) {
  await page.waitForFunction(() => document.querySelector(".notebook.is-3d"), null, { timeout: 10000 }).catch(() => fail(`${label}: rendered laptop not loaded at the top`));
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(reduced ? 300 : 1300);
  const rest = await page.evaluate(heroSnap);
  laptopInView(`${label} 1440x900`, rest);
  if (reduced) return;
  if (rest.frame !== 0) fail(`${label}: lid not closed at scroll 0 (frame ${rest.frame})`);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${lang}-hero-rest.png` });
  await page.evaluate(() => scrollTo(0, Math.round(innerHeight * .31)));
  await page.waitForTimeout(1300);
  const mid = await page.evaluate(heroSnap);
  console.log(`${label}: mid-open y=${mid.y} frame=${mid.frame}`);
  if (!(mid.frame > 0 && mid.frame < 23)) fail(`${label}: lid not part-open at y=${mid.y} (frame ${mid.frame})`);
  await page.screenshot({ path: `${SHOTS}/${lang}-hero-mid-open.png` });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1300);
  const back = await page.evaluate(heroSnap);
  if (back.frame !== 0) fail(`${label}: lid did not close again at scroll 0 (frame ${back.frame})`);
}
async function phoneCheck(browser, base, path) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(1600);
  const label = `${path} phone 390x844`, lang = path === "/" ? "cz" : path.replace(/\//g, "");
  laptopInView(label, await page.evaluate(heroSnap));
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${lang}-phone-rest.png` });
  await page.evaluate(() => scrollTo(0, Math.round(innerHeight * .31)));
  await page.waitForTimeout(1300);
  const mid = await page.evaluate(() => document.querySelector(".lid").style.transform);
  console.log(`${label}: lid at y=${Math.round(844 * .31)} ${mid}`);
  await page.screenshot({ path: `${SHOTS}/${lang}-phone-mid-open.png` });
  for (const e of errors) fail(`${label}: ${e}`);
  await ctx.close();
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
  if (!live) await heroCheck(page, label, path === "/" ? "cz" : path.replace(/\//g, ""), reduced);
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
  await sendScene(page, label, path === "/" ? "cz" : path.replace(/\//g, ""), reduced);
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
    if (!live) for (const p of paths) await phoneCheck(browser, base, p);
  } finally { await browser.close(); if (server) await server.close(); }
  console.log(problems.length ? `${problems.length} problem(s)` : "motion check passed");
  if (problems.length && !live) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
