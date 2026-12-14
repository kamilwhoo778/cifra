/* Ephemeral Postgres. Never connects to an external project or uses production keys.
   Optional dependency: npm i --no-save --package-lock=false @electric-sql/pglite@0.6.3 */
const { PGlite } = require('@electric-sql/pglite');
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto');
const { readFileSync, readdirSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const db = new PGlite({ extensions:{ pgcrypto } });
const runFile = file => db.exec(readFileSync(file, 'utf8'));
async function main(){
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email text,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $uid$
      select nullif(current_setting('app.owner', true), '')::uuid
    $uid$;
    grant usage on schema auth to authenticated, anon;`);
  await runFile('supabase/schema.sql');
  const files = readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort();
  for(const name of files)await runFile('supabase/migrations/'+name);
  await runFile('supabase/migrations/20261214_invoice_consistency.sql');
  console.log('PASS schema, '+files.length+' migrations and repeated upgrade');
  const id=randomUUID(), owner=randomUUID(), other=randomUUID();
  await db.query("insert into auth.users (id,email) values ($1,'studio@example.org'),($2,'client@example.org')",[owner,other]);
  const user=async uid=>db.exec(`set role authenticated; set app.owner='${uid}'`);
  await user(owner);
  const fields={number:'20260001',customer:'Ateliér',customer_email:'a@example.org',amount:66,subtotal:66,
    issued_on:'2026-03-01',due_on:'2026-03-15',currency:'EUR',status:'waiting',is_recurring:true};
  const items=['Dizajn','Audit','Audit','Balenie'].map(description=>({description,quantity:'1.5',unit:'h',unit_price:11,total:16.5}));
  const save=async (changes={},lines=items)=> (await db.query(
    'select * from public.save_invoice_with_items($1,$2::jsonb,$3::jsonb)',[id,JSON.stringify({...fields,...changes}),JSON.stringify(lines)]
  )).rows[0];
  const inv=await save({status:'paid',paid_on:'2026-03-20'});
  assert.equal(inv.paid_on.toISOString().slice(0,10),'2026-03-20');
  assert.equal(inv.recurrence_id,id);
  const edited=await save({note:'Nová poznámka'});
  assert.equal(edited.status,'paid');
  assert.equal(edited.paid_on.toISOString().slice(0,10),'2026-03-20');
  const undone=await save({status:'waiting',paid_on:null});
  assert.equal(undone.status,'waiting');assert.equal(undone.paid_on,null);
  assert.equal(inv.public_token,undone.public_token);
  const ordered=async()=> (await db.query('select description from public.invoice_items where invoice_id=$1 order by line_position',[id])).rows.map(x=>x.description);
  assert.deepEqual(await ordered(),items.map(x=>x.description));
  console.log('PASS payment date, edits, payment correction and ordered duplicate lines');
  await assert.rejects(save({note:'Do not commit'},[{...items[0],quantity:'invalid'}]));
  assert.deepEqual(await ordered(),items.map(x=>x.description));
  assert.equal((await db.query('select note from invoices where id=$1',[id])).rows[0].note,null);
  console.log('PASS atomic rollback of header and items');
  await user(other);
  assert.deepEqual(await ordered(),[]);
  assert.equal((await db.query('select * from invoices where id=$1',[id])).rows.length,0);
  await db.exec("reset role; set app.owner=''; set role anon");
  const shared=(await db.query('select public.get_public_invoice($1) as data',[inv.public_token])).rows[0].data;
  assert.deepEqual(shared.items.map(x=>x.description),items.map(x=>x.description));
  for(const attr of ['id','user_id','public_token','customer_email','recurrence_id','client_id'])assert.ok(!(attr in shared.invoice),attr);
  assert.ok(!('logo_library' in shared.profile));
  assert.ok(!('line_position' in shared.items[0]));
  console.log('PASS account isolation and public projection');
}
main().catch(e=>{ console.error(e.message,e.detail||'',e.where||'',e.stack?.split('\n')[1]);process.exitCode=1; }).finally(()=>db.close());
