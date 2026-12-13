const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const finance = require('../work/vystav-finance.js');
const src = fs.readFileSync('work/overview.js','utf8');
const lib = new Function('window','invoiceCurrency','contributionCurrency','dateInput','financeText','esc',
  src + ';return {parseContributionDate,contributionShortcut,paymentSeries,quickPaymentButton,convertedMinor,mergePaymentSeries,currencyBuckets,validEuroRate}')(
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

test('mixed totals convert once in minor units, including half-cent boundaries',()=>{
  assert.equal(lib.convertedMinor(10000,2449500,"EUR",24.495),110000);
  assert.equal(lib.convertedMinor(10000,2449500,"CZK",24.495),2694450);
  assert.equal(lib.convertedMinor(1,0,"CZK",24.5),25);
  assert.equal(lib.convertedMinor(-1,0,"CZK",24.5),-25);
  assert.throws(()=>lib.convertedMinor(1,0,"EUR",0),RangeError);
  const invoices=[{currency:"EUR",amount:"100"},{currency:"CZK",amount:"24494.50"},{currency:"CZK",amount:"0.50"}];
  assert.deepEqual(lib.currencyBuckets(invoices,i=>i.currency),{EUR:10000,CZK:2449500});
});
test('mixed annual, monthly and per-client totals keep the underlying EUR and CZK values',()=>{
  const base={customer:"Studio",paid_on:"2025-01-15",status:"paid"};
  const rows=[{...base,currency:"EUR",amount:100},{...base,currency:"CZK",amount:24495}];
  const fees=[{paid_on:"2025-01-08",currency:"CZK",amount:2449.50},{paid_on:"2025-02-01",currency:"EUR",amount:10}];
  const year=c=>lib.paymentSeries(rows,fees,c,"2025-12-31").get(2025);
  const a=year("EUR"),b=year("CZK");
  const sum=lib.mergePaymentSeries(a,b,"EUR",24.495);
  assert.equal(sum.income,110000);
  assert.equal(sum.months[0].income,110000);
  assert.equal(sum.clients.get("studio").amount,110000);
  assert.equal(sum.fees,11000);
  assert.equal(sum.months[0].fees,10000);
  assert.equal(sum.months[1].fees,1000);
  assert.deepEqual(sum.original.map(v=>v.income),[10000,2449500]);
  assert.equal(lib.mergePaymentSeries(a,b,"CZK",24.495).clients.get("studio").amount,2694450);
  assert.deepEqual(rows.map(r=>r.amount),[100,24495]);
});
test('ECB rate rejects missing, stale, future or malformed quotes',async()=>{
  const {readRate}=await import('../functions/api/eur-czk.js');
  const xml=(date,rate)=>`<Cube time='${date}'><Cube currency='CZK' rate='${rate}'/></Cube>`;
  const now=Date.parse('2026-03-04T11:00Z');
  assert.deepEqual(readRate(xml('2026-03-02','24.495'),now),{date:'2026-03-02',czk:24.495});
  for(const s of ['',xml('2026-02-30',23),xml('2026-03-05',23),xml('2026-02-22',21),xml('2026-03-04','NaN'),xml('2026-03-03',0)])
    assert.throws(()=>readRate(s,now));
  assert.equal(lib.validEuroRate({date:'2020-03-03',czk:24.5}),false);
  assert.equal(lib.validEuroRate({date:new Date().toISOString().slice(0,10),czk:24.495}),true);
});
test('currency stays per document and all entry points use the same local fonts',()=>{
  assert.doesNotMatch(fs.readFileSync('app.html','utf8'),/data-pm-cur|data-chart-currency|state\.currency\b/);
  for(const path of ['app.html','404.html',...['','sk/'].flatMap(lang=>['index.html','qr-platba/index.html','vzor-faktury/index.html'].map(p=>lang+p))]){
    const html=fs.readFileSync(path,'utf8');
    for(const font of ['bricolage-v1','hanken-v1'])assert.ok(html.includes('/assets/fonts/'+font+'.woff2'),path+' '+font);
  }
});
