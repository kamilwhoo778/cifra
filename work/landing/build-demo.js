/* Compile only the form, document renderer and decimal arithmetic. The demo has
   no auth client, saved draft, storage, network requests or submit handlers. */
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
module.exports = function buildDemo(root) {
  const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
  function between(source, first, after) {
    const start=source.indexOf(first), end=source.indexOf(after,start+1);
    if(start<0 || end<0) throw new Error('Missing shared editor code: '+first);
    return source.slice(start,end);
  }
  const core=read('../cifra-core.js');
  const shared=[
    between(core,'function invoicePaymentSymbol(', 'function paymentMeta('),
    between(core,'function lineValue(','function recalcForm('),
    between(core,'function invoiceLocale(','function invoiceCustomer('),
    between(read('../invoice-doc.js'),'const L10N =','/* ---------- PDF')
  ].join('\n');
  const code=read('editor.js').replace('/* SHARED */',()=>shared)
    .replace('/* STYLE */',()=>JSON.stringify(read('editor.css')));
  esbuild.buildSync({
    stdin:{contents:code,resolveDir:__dirname,sourcefile:'editor.js'},
    outfile:path.join(root,'assets/editor-demo.js'),bundle:true,format:'esm',
    charset:'utf8',target:'es2020',minify:true
  });
};
