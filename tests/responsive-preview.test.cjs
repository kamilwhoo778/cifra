const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');

test('both home pages ship the invoice journey without adding it to the QR tool', () => {
  for (const page of ['index.html','sk/index.html']) {
    const html = read(page);
    assert.match(html,/journey\.className/);
    assert.doesNotMatch(html,/\.journey\.pinned/);
    assert.match(html,/btn\.onclick=\(\)=>select/);
    assert.match(html,/aria-current/);
    assert.doesNotMatch(html,/class="dial"|#ffda50/);
    assert.match(html,/requestAnimationFrame\(step\)/);
    assert.match(html,/if\(motion.matches\)select\(2\)/);
    assert.match(html,/visibilitychange/);
    assert.match(html,/class="payment-art"/);
  }
  assert.doesNotMatch(read('qr-platba/index.html'),/journey\.className/);
});

test('app ships the responsive preview controls and their styles', () => {
  const app = read('app.html');
  for (const name of ['preview-toggle','show-paper','paper-large']) {
    assert.ok(app.includes('.'+name));
    assert.ok(app.includes('"'+name+'"'));
  }
  assert.ok(read('.gitignore').includes('!work/app-surfaces.css'));
});
