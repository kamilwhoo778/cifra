const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {transformSync} = require('esbuild');
const edge = fs.readFileSync('supabase/functions/send-reminder/index.ts','utf8');
const code = transformSync(edge.replace(/^import .*$/m,''),{loader:'ts'}).code;

// Run the shipped handler without network access, user data or real secrets.
function service({status='late',provider=200,trackingError=false,receipt=true}={}) {
  const calls = [], writes = [];
  let handler;
  const invoice = {id:'test',user_id:'owner',customer_email:'studio@example.org',number:'13/25',status,currency:'EUR',amount:1240,due_on:null};
  const Deno = {serve:fn=>{handler=fn},env:{get:name=>name==='REMINDER_FROM_EMAIL'?'sender@example.org':'fixture'}};
  const createClient = (url,key,options)=>{
    assert.equal(options.global.headers.Authorization,'Bearer demo');
    return {from:table=>{
      let write=false;
      return {
        select(){return this},eq(){return this},
        update(value){write=true;writes.push(value);return this},
        async maybeSingle(){
          if(write&&trackingError)throw Error('offline');
          return {data:table==='invoices'?invoice:{company_name:'Studio'}};
        }
      };
    }};
  };
  const fetch = async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails');
    calls.push({body:JSON.parse(init.body),headers:init.headers});
    return Response.json(receipt?{id:'accepted'}:{},{status:provider});
  };
  new Function('Deno','createClient','fetch',code)(Deno,createClient,fetch);
  return {calls,writes,send:async(body={})=>{
    const res=await handler(new Request('https://example.org/',{
      method:'POST',headers:{Authorization:'Bearer demo'},
      body:JSON.stringify({invoiceId:'test',kind:'invoice',...body})
    }));
    return {status:res.status,...await res.json()};
  }};
}
test('invoice with no due date keeps the PDF and does not record a reminder',async()=>{
  const {send,calls,writes}=service({status:'paid'});
  const requestId='12345678-4321-1234-9876-123456789abc';
  const result=await send({attachPdf:true,pdfBase64:'JVBERi0xLjQK',requestId,body:'Tu je faktúra.',subject:'Faktúra'});
  assert.equal(result.ok,true);
  assert.deepEqual(calls[0].body.to,['studio@example.org']);
  assert.equal(calls[0].body.text,'Tu je faktúra.');
  assert.equal(calls[0].body.attachments[0].filename,'faktura-13-25.pdf');
  assert.equal(calls[0].headers['Idempotency-Key'],'invoice/test/'+requestId);
  assert.equal(writes.length,0);
});
test('stale address, missing attachment and paid reminder all stop before the provider',async()=>{
  const {send,calls}=service({status:'paid'});
  assert.equal((await send({expectedRecipient:'other@example.org'})).status,409);
  assert.equal((await send({attachPdf:true})).code,'pdf');
  assert.equal((await send({kind:'reminder'})).status,400);
  assert.equal(calls.length,0);
});
test('a failed tracking update is not a failed send',async()=>{
  const {send,calls,writes}=service({trackingError:true});
  const result=await send({kind:'reminder'});
  assert.equal(result.ok,true);
  assert.equal(result.trackingSaved,false);
  assert.equal(calls.length,1);
  assert.equal(writes[0].reminder_sent_at,result.sentAt);
});
test('distinguish sender settings, rate limits and missing receipts without tracking a send',async()=>{
  for(const [provider,code] of [[403,'mail_sender'],[429,'rate_limit'],[200,'mail_unknown']]){
    const {send,writes}=service({provider,receipt:false});
    assert.equal((await send({kind:'reminder'})).code,code);
    assert.equal(writes.length,0);
  }
});

const core = fs.readFileSync('work/cifra-core.js','utf8');
const sendSource = core.slice(core.indexOf('async function sendInvoiceEmail('),core.indexOf('function renderUser()'));
function browserSender({pdf,receipt,session=true}) {
  const calls=[],reports=[];
  const supabaseClient={auth:{getSession:async()=>({data:{session:session?{access_token:'demo'}:null}})}};
  const globals={
    state:{locale:'SK'},supabaseClient,crypto,SUPABASE_URL:'https://example.org',
    plain:String,downloadInvoicePdf:async()=>pdf,
    timedFetch:async(url,init)=>{calls.push(JSON.parse(init.body));return Response.json(receipt)},
    t:key=>key,notify:text=>reports.push(text)
  };
  const submit=new Function(...Object.keys(globals),sendSource+';return sendInvoiceEmail')(...Object.values(globals));
  const inv={id:'1',customer_email:'studio@example.org',number:'13'};
  return {calls,reports,send:()=>submit(inv,{kind:'invoice',attachPdf:true})};
}
test('missing PDF or sign-in blocks submission rather than sending without the requested file',async()=>{
  for(const session of [true,false]){
    const client=browserSender({session});
    assert.equal(await client.send(),false);
    assert.equal(client.calls.length,0);
    assert.equal(client.reports.length,1);
  }
});
test('client only signals success with an explicit positive receipt',async()=>{
  for(const ok of [true,false]){
    const client=browserSender({pdf:'data:application/pdf;base64,JVBERi0xLjQK',receipt:ok?{ok:true}:{}});
    assert.equal(await client.send(),ok);
    assert.equal(client.calls[0].expectedRecipient,'studio@example.org');
    assert.equal(client.calls[0].pdfBase64,'JVBERi0xLjQK');
    assert.equal(client.reports.includes('emailSent'),ok);
  }
});
