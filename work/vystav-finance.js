(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VystavFinance = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function normalizeDecimal(value) {
    const text = String(value ?? "").trim().replace(/\s+/g, "").replace(",", ".");
    if (!/^-?\d*(?:\.\d*)?$/.test(text) || text === "" || text === "-" || text === ".") return "0";
    return text;
  }

  function scaledInteger(value, scale) {
    const text = normalizeDecimal(value);
    const negative = text.startsWith("-");
    const unsigned = negative ? text.slice(1) : text;
    const [whole = "0", fraction = ""] = unsigned.split(".");
    const kept = (fraction + "0".repeat(scale + 1)).slice(0, scale + 1);
    let result = BigInt(whole || "0") * (10n ** BigInt(scale));
    result += BigInt(kept.slice(0, scale) || "0");
    if (Number(kept[scale] || "0") >= 5) result += 1n;
    return negative ? -result : result;
  }

  function roundDivide(numerator, denominator) {
    const negative = numerator < 0n;
    const absolute = negative ? -numerator : numerator;
    const rounded = (absolute + denominator / 2n) / denominator;
    return negative ? -rounded : rounded;
  }

  function toMinor(value) {
    return Number(scaledInteger(value, 2));
  }

  function fromMinor(value) {
    return Number(value || 0) / 100;
  }

  function calculateInvoice(lines, vatRate) {
    const calculatedLines = (lines || []).map((line) => {
      const quantityMillis = scaledInteger(line.quantity, 3);
      const unitPriceMinor = BigInt(toMinor(line.unit_price));
      const totalMinor = Number(roundDivide(quantityMillis * unitPriceMinor, 1000n));
      return { ...line, totalMinor, total: fromMinor(totalMinor) };
    });
    const subtotalMinor = calculatedLines.reduce((sum, line) => sum + line.totalMinor, 0);
    const vatBasisPoints = scaledInteger(vatRate, 2);
    const vatMinor = Number(roundDivide(BigInt(subtotalMinor) * vatBasisPoints, 10000n));
    const totalMinor = subtotalMinor + vatMinor;
    return {
      lines: calculatedLines,
      subtotalMinor,
      vatMinor,
      totalMinor,
      subtotal: fromMinor(subtotalMinor),
      vat: fromMinor(vatMinor),
      total: fromMinor(totalMinor),
    };
  }

  function validLineNumber(value, quantity=false) {
    const raw=String(value??"").trim().replace(",",".");
    if (!/^(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:\.\d+)?$/.test(raw)) return false;
    const [whole, fraction=""]=raw.replace(/\s/g,"").split(".");
    const maxScale=quantity?3:2;
    return whole.replace(/^0+/,"").length <= (quantity?9:10)
      && fraction.replace(/0+$/,"").length <= maxScale && (!quantity || Number(whole+"."+fraction)>0);
  }

  function invoiceStatus(invoice, today) {
    if(invoice.status==="paid"||invoice.status==="draft")return invoice.status;
    const due=String(invoice.due_on||invoice.due||"").slice(0,10);
    if(/^\d{4}-\d\d-\d\d$/.test(due))return due<today?"late":"waiting";
    return invoice.status==="late"?"late":"waiting";
  }

  function paymentDay(invoice){
    return String(invoice.paid_on||invoice.paid_at||invoice.issued_on||invoice.issued||"").slice(0,10);
  }

  // Use calendar months. Clamp the 29th–31st to February without time zone or DST drift.
  function nextInvoiceDate(issued){
    const text=String(issued||"").slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return "";
    const [y,m,d]=text.split("-").map(Number);
    const date=new Date(Date.UTC(y,m-1,d));
    if(date.toISOString().slice(0,10)!==text)return "";
    const end=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    return new Date(Date.UTC(y,m,Math.min(end,d))).toISOString().slice(0,10);
  }

  function recurringInvoices(invoices,today){
    const all=new Map();
    const linked=new Set(invoices.map(i=>i.recurrence_id).filter(Boolean));
    const issued=i=>String(i.issued_on||i.issued||"").slice(0,10);
    for(const i of invoices){
      if((!i.is_recurring&&!i.recurrence_id)||i.status==="draft")continue;
      // Older records lack an explicit series. Keep unrelated customers,
      // amounts and currencies separate even before the DB migration.
      const legacy=[i.client_id||String(i.customer||"").toLowerCase().trim(),i.currency,toMinor(i.amount)];
      const key=i.recurrence_id||(linked.has(i.id)?i.id:JSON.stringify(legacy));
      const old=all.get(key);
      if(!old||issued(i)>issued(old)||issued(i)===issued(old)&&String(i.created_at)>String(old.created_at))all.set(key,i);
    }
    const due=i=>nextInvoiceDate(issued(i));
    return [...all.values()].filter(i=>i.is_recurring && due(i) && due(i)<=today)
      .sort((a,b)=>issued(a).localeCompare(issued(b)));
  }

  return { toMinor, fromMinor, calculateInvoice, validLineNumber, invoiceStatus, paymentDay, nextInvoiceDate, recurringInvoices };
});
