const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validLineNumber, calculateInvoice, invoiceStatus, paymentDay, nextInvoiceDate, recurringInvoices
}=require('../work/vystav-finance.js');

test('Editing amounts respects local grouping, precision and database size',()=>{
  for (const price of ['0','123.45','1 234,50','1\u00a0234,50','9\u202f999\u202f999\u202f999,99']) {
    assert.equal(validLineNumber(price),true,price);
  }
  for(const price of ['',' ',',','1,234','1e3','1.22.3','2 5','10000000000','-0.01']) {
    assert.equal(validLineNumber(price),false,price);
  }
  for(const qty of ['0,001','2.3','1 500,750','999999999.999'])assert.equal(validLineNumber(qty,true),true,qty);
  for(const qty of ['0','0,0001','1000000000','-1'])assert.equal(validLineNumber(qty,true),false,qty);
});

test('Two identical lines each round to one cent before summing',()=>{
  const item={description:'Práca',quantity:'0,5',unit_price:'0,01'};
  const invoice=calculateInvoice([item,item],23);
  assert.deepEqual(invoice.lines.map(i=>i.totalMinor),[1,1]);
  assert.equal(invoice.totalMinor,2);
  assert.equal(calculateInvoice([{quantity:'1,5',unit_price:'1 240,05'}],23).total,2287.9);
});

test('Due today is still current, payment and draft override the due date',()=>{
  const current='2026-03-30';
  for (const [status,date,expected] of [
    ['waiting','2026-03-29','late'],['late',current,'waiting'],['late','2026-04-01','waiting'],
    ['paid','2026-03-01','paid'],['draft','2026-02-01','draft'],['waiting',null,'waiting']
  ])assert.equal(invoiceStatus({status,due_on:date},current),expected);
});

test('Income stays in the payment period even if the invoice was issued in December',()=>{
  const inv={issued_on:'2025-12-24',paid_on:'2026-01-03',paid_at:'2026-01-04T11:00:00Z'};
  assert.equal(paymentDay(inv),'2026-01-03');
  delete inv.paid_on;
  assert.equal(paymentDay(inv),'2026-01-04');
  delete inv.paid_at;
  assert.equal(paymentDay(inv),'2025-12-24');
});

test('Monthly schedule clamps the date at month end, including leap years',()=>{
  for(const [date,expected] of [
    ['2024-01-31','2024-02-29'],['2026-01-31','2026-02-28'],
    ['2026-03-31','2026-04-30'],['2025-12-15','2026-01-15'],
    ['2024-02-29','2024-03-29'],['2025-02-29',''],[undefined,'']
  ])assert.equal(nextInvoiceDate(date),expected);
});

test('Two independent series for one customer can be renewed or stopped separately',()=>{
  const a={id:'a',client_id:'1',recurrence_id:'a',is_recurring:true,issued_on:'2026-01-31',amount:60,currency:'EUR'};
  const b={...a,id:'b',recurrence_id:'b'};
  const oneTime={...a,id:'other',is_recurring:false,recurrence_id:null,issued_on:'2026-02-05'};
  const list=[a,b,oneTime];
  const due=day=>recurringInvoices(list,day).map(x=>x.id);
  assert.deepEqual(due('2026-02-27'),[]);
  assert.deepEqual(due('2026-02-28'),['a','b']);
  list.push({...a,id:'a2',issued_on:'2026-02-28',amount:70});
  assert.deepEqual(due('2026-02-28'),['b']);
  list.push({...b,id:'b2',issued_on:'2026-03-01',is_recurring:false});
  assert.deepEqual(due('2026-03-28'),['a2']);
  delete a.recurrence_id;
  assert.deepEqual(due('2026-04-01'),['a2']);
});
