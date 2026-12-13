const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const finance = require('../work/vystav-finance.js');
const src = fs.readFileSync('work/overview.js','utf8');
const lib = new Function('window','invoiceCurrency','contributionCurrency','dateInput','financeText','esc',
  src + ';return {parseContributionDate,contributionShortcut,paymentSeries,quickPaymentButton}')(
  {VystavFinance:finance}, i=>i.currency||'EUR', c=>c.currency||'CZK',
  d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),
  sk=>sk, input=>String(input).replaceAll('"','&quot;'));

test('manual dates accept local and numeric input and reject invalid and future days',()=>{
  const parse=v=>lib.parseContributionDate(v,'2026-03-01');
  for(const s of ['29. 2. 2024','29022024','29/02/2024','2024-02-29'])assert.equal(parse(s),'2024-02-29');
  for(const s of ['31.04.2025','29.02.2025','02032026','', '00.00.2024','1.13.2024','not a date'])assert.equal(parse(s),'');
  assert.equal(parse('1.3.2026'),'2026-03-01');
});
test('date shortcuts handle month ends and year boundaries',()=>{
  assert.equal(lib.contributionShortcut('previous','2024-03-31'),'2024-02-29');
  assert.equal(lib.contributionShortcut('previous','2026-01-31'),'2025-12-31');
  assert.equal(lib.contributionShortcut('yesterday','2026-01-01'),'2025-12-31');
});
test('charts separate currencies and years, include only payments, and total minor units exactly',()=>{
  const row={customer:'Studio',amount:'0.10',issued_on:'2024-12-31',paid_on:'2025-01-01',status:'paid'};
  const invoices=[row,{...row,amount:'0.20'},{...row,paid_on:'2026-02-01',amount:3},
    {...row,paid_on:null,amount:7},{...row,status:'waiting'},{...row,status:'late'},
    {...row,amount:10,currency:'CZK'},{...row,paid_on:'2026-05-01',amount:4}];
  const fees=[{amount:'1,09',paid_on:'2025-03-01',currency:'EUR'},{amount:100,paid_on:'2025-03-01'}];
  const series=c=>lib.paymentSeries(invoices,fees,c,'2026-03-01');
  const eur=series('EUR'), czk=series('CZK');
  assert.equal(eur.get(2025).months[0].income,30);
  assert.equal(eur.get(2025).months[2].fees,109);
  assert.equal(eur.get(2025).clients.get('studio').amount,30);
  assert.equal(eur.get(2026).income,300);
  assert.equal(eur.get(2024).income,700);
  assert.equal(czk.get(2025).income,1000);
  assert.equal(czk.get(2025).fees,10000);
  assert.equal(czk.get(2026).income,0);
});
test('only unpaid invoices have a separate, named control for marking payment',()=>{
  for(const status of ['paid','draft'])assert.equal(lib.quickPaymentButton({status}),'');
  for(const status of ['waiting','late']){
    const html=lib.quickPaymentButton({status,id:'a',number:'123'});
    assert.match(html,/data-quick-pay="a"/);
    assert.match(html,/aria-label="Označiť faktúru 123 ako uhradenú"/);
    assert.doesNotMatch(html,/<span>/);
  }
});
