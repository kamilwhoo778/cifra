const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');

test('both home pages ship the invoice journey without adding it to the QR tool', () => {
  for (const page of ['index.html','sk/index.html']) {
    const html = read(page);
    assert.match(html,/class="opening"/);
    assert.doesNotMatch(html,/\.journey\.pinned/);
    assert.match(html,/data-chapter=/);
    assert.doesNotMatch(html,/class="(?:hero-note|audience|doc-status|stage|journey)"/);
    assert.match(html,/aria-current/);
    assert.doesNotMatch(html,/class="dial"|#ffda50/);
    assert.match(html,/requestAnimationFrame\(render\)/);
    assert.match(html,/addEventListener\(["']scroll["'],queue/);
    assert.match(html,/class="notebook"/);
    assert.match(html,/class="workspace-demo"/);
    assert.doesNotMatch(html, /#cena|id="cena"|cena-title/);
    assert.match(html, /href="\/(?:sk\/)?qr-platba\/"/);
    assert.doesNotMatch(html,/data-qr-demo|class="playback"/);
    assert.match(html,/<div class="send" aria-hidden="true">/);
    const heroPart = html.slice(html.indexOf('class="hero"'), html.indexOf('id="funkcie"'));
    // The page opens on the laptop: no envelope in the hero, the hero copy shares the walkthrough grid.
    assert.doesNotMatch(heroPart,/hero-art|class="env"/);
    assert.ok(html.indexOf('class="wrap chapters"') > 0 && html.indexOf('class="wrap chapters"') < html.indexOf('class="hero"') && html.indexOf('class="hero"') < html.indexOf('class="notebook"'));
    assert.equal((html.match(/class="env"/g)||[]).length,1);
    assert.doesNotMatch(heroPart,/sheet-doc/);
    assert.match(html,/visibilitychange/);
    assert.match(html,/class="payment-art"/);
  }
  assert.doesNotMatch(read('qr-platba/index.html'),/class="opening"/);
});

test('app ships the responsive preview controls and their styles', () => {
  const app = read('app.html');
  for (const name of ['preview-toggle','show-paper','paper-large']) {
    assert.ok(app.includes('.'+name));
    assert.ok(app.includes('"'+name+'"'));
  }
  assert.ok(read('.gitignore').includes('!work/app-surfaces.css'));
});

test('laptop uses the shared editor and document renderer without persistence', () => {
  const bundle = read('assets/editor-demo.js');
  assert.match(bundle,/invoiceForm/);
  assert.match(bundle,/invoiceDocument/);
  assert.match(bundle,/calculateInvoice/);
  assert.doesNotMatch(bundle,/supabase|localStorage|fetch\(|XMLHttpRequest/);
});

test('landing keeps the opening and chapter controls free of decorative markers', () => {
  const css = read('assets/journey.css');
  assert.doesNotMatch(css,/\.stage:|\.anchors button:before|\.instructions:before|\.awake|\.chip-waiting/);
  for (const page of ['index.html','sk/index.html']) {
    const html = read(page);
    assert.ok(html.includes('id="funkcie"'));
    assert.equal((html.match(/<button type="button" data-chapter=/g)||[]).length,3);
    assert.doesNotMatch(html, /class="(?:audience|hero-note|chip chip-waiting|qr-card)"/);
  }
});

test('laptop switches opaque faces on the same lid without cross-fading', () => {
  for (const page of ['index.html','sk/index.html']) {
    const html = read(page);
    assert.match(html, /class="lid"><div class="cover">.*?<\/div><div class="screen">/);
    assert.doesNotMatch(html, /(?:lid|cover)\.style\.opacity/);
  }
  assert.match(read('assets/journey.css'), /\.back-facing \.screen\{visibility:hidden\}/);
});

test('the walkthrough follows scroll with no play button, and stays still for reduced motion', () => {
  for (const page of ['index.html', 'sk/index.html']) assert.doesNotMatch(read(page), /class="demo-toggle"/);
  assert.doesNotMatch(read('assets/journey.css'), /\.demo-toggle/);
  const journey = read('work/landing/journey.js');
  assert.match(journey, /if\(motion\.matches\)\{\s*playhead=target=/);
  assert.match(journey, /if\(document\.hidden\)return/);
  assert.match(journey, /target=scrubAt\(y\)/);
  assert.match(read('assets/journey.css'), /\.sr-on \[data-sr\]:not\(\.sr-in\)\{opacity:0/);
});

test('envelope and chapter controls stay in normal flow on both landing pages', () => {
  const css = read('assets/journey.css');
  assert.doesNotMatch(css,/\.rolling \.(?:opening|walkthrough):after|\.(?:hero|chapters)\{position:sticky/);
  for (const page of ['index.html','sk/index.html']) {
    const html = read(page);
    assert.match(html,/class="postmark"/);
    assert.match(html,/class="pin" aria-hidden="true" inert/);
    assert.match(html,/class="try-invoice"/);
  }
});

test('landing motion is still under reduced motion and the feature beats wait for JS', () => {
  const css = read('assets/journey.css');
  const block = css.slice(css.indexOf('/* Motion pass'));
  assert.match(block, /@media \(prefers-reduced-motion:no-preference\)\{\s*\.hero-copy>\*\{animation:/);
  assert.match(block, /\.m-on :is\(\.tile,\.tool\) :is\(/);
  const journey = read('work/landing/journey.js');
  assert.match(journey, /if\(!motion\.matches\)\{root\.classList\.add\('sr-on','m-on'\)/);
});

test('sign-in sits in a landing-style header and stage with the same controls', () => {
  const html = read('app.html');
  const auth = html.slice(html.indexOf('id="auth"'), html.indexOf('</section>', html.indexOf('id="auth"')));
  assert.match(auth, /<header class="auth-nav">.*class="brand auth-card-brand" href="\/".*data-language="SK".*data-language="CZ".*<\/header><div class="auth-stage"><div class="auth-card">/s);
  for (const id of ['authTitle', 'authForm', 'authSubmit', 'forgotPassword', 'googleAuth']) assert.ok(auth.includes(`id="${id}"`), id);
  assert.match(auth, /data-auth-tab="login".*data-auth-tab="register"/s);
  assert.match(auth, /class="auth-back" data-back/);
  assert.match(auth, /<figure class="auth-art" aria-hidden="true">/);
});

test('privacy and terms pages exist in both languages and the footer links to them', () => {
  for (const [page, lang] of [['ochrana-udajov/index.html','cs'],['podmienky/index.html','cs'],['sk/ochrana-udajov/index.html','sk'],['sk/podmienky/index.html','sk']]) {
    const html = read(page);
    assert.match(html, new RegExp(`<html lang="${lang}" class="legal">`));
    assert.match(html, /<meta name="color-scheme" content="light dark">/);
    assert.match(html, /mailto:kamil\.hortik@gmail\.com/);
  }
  for (const [page, base] of [['index.html',''],['sk/index.html','/sk']]) {
    const html = read(page);
    assert.ok(html.includes(`href="${base}/ochrana-udajov/"`) && html.includes(`href="${base}/podmienky/"`), page);
    assert.match(html, /<details class="privacy" id="ochrana-udajov">/);
    assert.match(html, /<meta name="color-scheme" content="light">/);
  }
  const keep = read('work/build.js');
  assert.match(keep, /'ochrana-udajov','podmienky'/);
});

test('rendered MacBook frames ship with their screen rectangle and keep the CSS laptop as fallback', () => {
  const meta = JSON.parse(read('assets/3d/macbook.json'));
  assert.ok(meta.frames >= 12 && meta.width > 0 && meta.height > 0);
  for (const k of ['x', 'y', 'w', 'h']) assert.ok(meta.screen[k] > 0 && meta.screen[k] < 1, k);
  for (let i = 0; i < meta.frames; i++) assert.ok(fs.existsSync('assets/3d/' + meta.path.replace('###', String(i).padStart(3, '0'))), 'frame ' + i);
  assert.ok(fs.existsSync('assets/3d/macbook.py') && fs.existsSync('assets/3d/macbook.blend'));
  for (const page of ['index.html', 'sk/index.html']) assert.match(read(page), /<div class="notebook"><canvas class="mbp"/);
  const journey = read('work/landing/journey.js');
  assert.match(journey, /if\(mbp\.loading\|\|mbp\.ready\|\|phone\.matches\)return/);
  assert.match(journey, /ids=motion\.matches\?\[last\]/);
});
