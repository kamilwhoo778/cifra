const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// Invoices leave from the sender's own mailbox: Načas drafts the message with a
// link to the public invoice page, or shares the PDF on devices that support it.
const core = fs.readFileSync('work/cifra-core.js', 'utf8');
const source = core.slice(core.indexOf('function publicInvoiceUrl('), core.indexOf('function canShareFiles('));

function load(locale = 'SK') {
  const globals = {
    state: { locale },
    location: { origin: 'https://nacas.example' },
    profileData: () => ({ company_name: 'Studio Lena' }),
    money: (amount, currency) => `${amount} ${currency}`,
    displayDate: (d) => d,
    pendingIdsV6: () => new Set(),
    invoicePaymentSymbol: (inv) => String(inv.variable_symbol ?? '').trim() || (/^\d{1,10}$/.test(String(inv.number)) ? String(inv.number) : ''),
  };
  return new Function(...Object.keys(globals),
    source + ';return {publicInvoiceUrl,mailDraftUrl,reminderTemplateDefaults,invoiceEmailTemplateDefaults}')(...Object.values(globals));
}

const invoice = { number: '13/25', amount: 1240, currency: 'EUR', variable_symbol: '1325', due_on: '2026-12-20', public_token: 'b3f1c2d4-0000-4000-8000-000000000001' };

test('invoice email links to the public invoice instead of promising an attachment', () => {
  const { invoiceEmailTemplateDefaults } = load('SK');
  const { subject, body } = invoiceEmailTemplateDefaults(invoice);
  assert.equal(subject, 'Faktúra 13/25 · Studio Lena');
  assert.match(body, /https:\/\/nacas\.example\/faktura\/b3f1c2d4-0000-4000-8000-000000000001/);
  assert.doesNotMatch(body, /v prílohe/);
  const cz = load('CZ').invoiceEmailTemplateDefaults(invoice).body;
  assert.match(cz, /Fakturu si můžete prohlédnout a stáhnout zde:\nhttps:\/\/nacas\.example\/faktura\//);
});

test('without a public link yet, the text asks for the PDF to be attached', () => {
  const { invoiceEmailTemplateDefaults, publicInvoiceUrl } = load('SK');
  const unsynced = { ...invoice, public_token: null };
  assert.equal(publicInvoiceUrl(unsynced), '');
  assert.match(invoiceEmailTemplateDefaults(unsynced).body, /v prílohe posielam faktúru 13\/25/);
});

test('payment reminder carries the same link', () => {
  const { body } = load('SK').reminderTemplateDefaults(invoice);
  assert.match(body, /Faktúru nájdete tu:\nhttps:\/\/nacas\.example\/faktura\//);
});

test('mail draft keeps the address readable and encodes subject and body', () => {
  const { mailDraftUrl } = load();
  const url = mailDraftUrl(' klient@firma.sk ', 'Faktúra 13/25 · Studio', 'Riadok 1\nOdkaz: https://x.y/a?b=c&d');
  assert.ok(url.startsWith('mailto:klient@firma.sk?subject='));
  const params = new URLSearchParams(url.split('?')[1]);
  assert.equal(params.get('subject'), 'Faktúra 13/25 · Studio');
  assert.equal(params.get('body'), 'Riadok 1\nOdkaz: https://x.y/a?b=c&d');
});

test('the dialog opens the sender mailbox and offers PDF sharing only where files can be shared', () => {
  assert.match(core, /function canShareFiles\(\)/);
  assert.match(core, /navigator\.share\(\{files:\[pdfFile\]/);
  assert.match(core, /opener\.href=draft/);
  assert.doesNotMatch(core.slice(core.indexOf('function openInvoiceEmailDialog('), core.indexOf('async function sendInvoiceEmail(')), /sendInvoiceEmail\(/);
});
