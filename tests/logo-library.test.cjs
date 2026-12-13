const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src=fs.readFileSync('work/logo-library.js','utf8');
const lib=new Function(src+';return {logoPayload, logoDraft, mergeLogoProfile, logoPercent}')();
const logo=n=>'data:image/png;base64,logo'+n;
const entries=Array.from({length:5},(_,i)=>({name:'logo'+i,data:logo(i),scale:60+30*i}));
test('existing profile logo is preserved and starts at 100%',()=>{
  const existing={logo_data:logo(3)};
  assert.deepEqual(lib.logoDraft(existing),{active:0,logos:[{name:'Logo',data:logo(3),scale:100}]});
  const restored=lib.mergeLogoProfile(existing,{logo_data:null,logo_library:null});
  assert.equal(restored.logo_data,logo(3));
});
test('all five logos retain their sizes, order and active selection on reload',()=>{
  for(let active=0;active<entries.length;active++){
    const draft={active,logos:entries};
    const stored=lib.logoPayload(draft);
    assert.equal(stored.logo_data,logo(active));
    assert.equal(stored.logo_library[active].data,null);
    assert.equal(stored.logo_scale,entries[active].scale);
    assert.deepEqual(lib.logoDraft(stored),draft);
  }
  assert.throws(()=>lib.logoPayload({active:0,logos:entries.concat(entries[1])}),RangeError);
  assert.throws(()=>lib.logoPayload({active:5,logos:entries}),RangeError);
  assert.equal(lib.logoPercent(0.1),40);
  assert.equal(lib.logoPercent(400),200);
});
test('a cancelled draft cannot mutate saved entries and deleting all stays deleted',()=>{
  const stored=lib.logoPayload({active:1,logos:entries});
  const draft=lib.logoDraft(stored);
  draft.logos[0].scale=180;
  draft.logos.splice(2,2);
  assert.equal(stored.logo_library[0].scale,60);
  assert.equal(stored.logo_library.length,5);
  const empty=lib.logoPayload({active:-1,logos:[]});
  assert.deepEqual(lib.logoDraft(lib.mergeLogoProfile(stored,empty)),{logos:[],active:-1});
});
test('upgrade from a legacy profile preserves the local library until first sync',()=>{
  const stored=lib.logoPayload({active:1,logos:entries});
  const upgraded=lib.mergeLogoProfile(stored,{logo_data:logo(1),logo_scale:100,logo_library:null});
  assert.deepEqual(lib.logoDraft(upgraded),{active:1,logos:entries});
});
test('public invoices only expose the current image and scale',()=>{
  const sql=fs.readFileSync('supabase/migrations/20261213_invoice_logos.sql','utf8');
  assert.match(sql,/jsonb_array_length\(logo_library\) <= 5/);
  const projection=sql.slice(sql.indexOf('create or replace function public.get_public_invoice'));
  assert.match(projection,/'logo_data', p.logo_data/);
  assert.match(projection,/'logo_scale', p.logo_scale/);
  assert.doesNotMatch(projection,/logo_library/);
});
test('the invoice header and PDF share geometry and settings use the new save label',()=>{
  const source=fs.readFileSync('work/invoice-doc.js','utf8');
  const bounds=new Function('return '+source.slice(source.indexOf('function logoBounds'),source.indexOf('const lab =')))();
  assert.deepEqual(bounds({logo_scale:200}),{width:96,height:32});
  assert.deepEqual(bounds({}),{width:48,height:16});
  assert.equal((source.match(/const bounds = logoBounds\(p\)/g)||[]).length,2);
  const core=fs.readFileSync('work/cifra-core.js','utf8');
  assert.doesNotMatch(core,/Uložiť firemné údaje|Uložit firemní údaje|logo_file/);
  assert.match(core,/saveCompany:"Uložiť zmeny"/);
  assert.match(core,/saveCompany:"Uložit změny"/);
});
