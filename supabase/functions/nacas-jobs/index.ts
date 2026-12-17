// Scheduled worker. Service credentials and bank tokens stay in the Edge runtime.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
const env = (key:string)=>Deno.env.get(key)?.trim()||"";
const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
const mailKey=env("RESEND_API_KEY"),from=env("REMINDER_FROM_EMAIL");
const day=(now:Date)=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Prague",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
const stamp=()=>new Date().toISOString();
type Rule={id:string,owner_id:string,version:number,payload:Record<string,string|number|boolean>};
async function allowed(raw:string){
 const key=env("NACAS_CRON_SECRET");
 if(key.length<32||raw.length>512)return false;
 const bytes=(s:string)=>new TextEncoder().encode(s);
 const digest=async(s:string)=>new Uint8Array(await crypto.subtle.digest("SHA-256",bytes(s)));
 const a=await digest(raw),b=await digest(key);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
 return diff===0;
}
async function status(job_key:string,result:string,owner_id:string|null=null){
 const {error}=await db.from("nacas_jobs").upsert({job_key,result,owner_id,updated_at:stamp()});
 if(error)throw Error("status");
}
async function complete(r:Rule,result:string){
 const {error}=await db.from("nacas_books").update({
   payload:{...r.payload,enabled:false,result},version:r.version+1,updated_at:stamp()
 }).eq("owner_id",r.owner_id).eq("id",r.id).eq("version",r.version);
 if(error)throw Error("update");
}
async function reminder(r:Rule,today:string){
 const rule=r.payload,owner=r.owner_id;
 const {data:invoice,error}=await db.from("invoices")
  .select("id,number,status,customer_email,amount,currency,due_on,reminder_sent_at")
  .eq("user_id",owner).eq("id",rule.invoice).maybeSingle();
 if(error)throw Error("invoice");
 if(!invoice||!invoice.due_on||!["waiting","late"].includes(invoice.status)||invoice.amount<=0||
    !invoice.customer_email||invoice.customer_email!==rule.recipient||!(/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/).test(invoice.customer_email))
    return complete(r,"Zastavené");
 if(invoice.reminder_sent_at)return complete(r,"Odoslané");
 if(Date.parse(today)-Date.parse(invoice.due_on)<Number(rule.days)*86400000)return;
 const {data:active,error:check}=await db.from("nacas_books").select("version").eq("id",r.id).eq("owner_id",owner).eq("version",r.version).maybeSingle();
 if(check)throw Error("rule");
 if(!active)return;
 // One durable claim per invoice. A timeout is ambiguous, never resend blindly.
 const job_key="reminder:"+invoice.id;
 const {error:claim}=await db.from("nacas_jobs").insert({job_key,owner_id:owner,result:"pending"});
 if(claim){
  if(claim.code!=="23505")throw Error("claim");
  const {data:log,error:read}=await db.from("nacas_jobs").select("updated_at,result").eq("job_key",job_key).single();
  if(read)throw Error("log");
  if(log.result==="pending"&&Date.now()-Date.parse(log.updated_at)<600000)return;
  return complete(r,log.result==="sent"?"Odoslané":"Skontrolovať");
 }
 const cz=invoice.currency==="CZK";
 const number=String(invoice.number).replace(/[\r\n]/g," ").slice(0,70);
 const amount=new Intl.NumberFormat(cz?"cs-CZ":"sk-SK",{style:"currency",currency:invoice.currency}).format(invoice.amount);
 const due=invoice.due_on.split("-").reverse().join(". ");
 const text=cz?"Dobrý den,\n\nu faktury "+number+" na "+amount+" se splatností "+due+" zatím neevidujeme úhradu. Pokud jste už zaplatili, tuto zprávu prosím ignorujte.\n\nDěkujeme."
  :"Dobrý deň,\n\npri faktúre "+number+" na "+amount+" so splatnosťou "+due+" zatiaľ neevidujeme úhradu. Ak ste už zaplatili, túto správu prosím ignorujte.\n\nĎakujeme.";
 const sent=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(13000),
   headers:{Authorization:"Bearer "+mailKey,"Content-Type":"application/json","Idempotency-Key":job_key},
   body:JSON.stringify({from,to:[invoice.customer_email],subject:(cz?"Připomenutí platby · ":"Pripomenutie platby · ")+number,text})});
 await sent.body?.cancel();
 await status(job_key,sent.ok?"sent":"failed",owner);
 if(sent.ok){
   const {error}=await db.from("invoices").update({reminder_sent_at:stamp()}).eq("user_id",owner).eq("id",invoice.id);
   if(error)throw Error("mark");
 }
 await complete(r,sent.ok?"Odoslané":"Skontrolovať");
}
async function bank(owner:string,token:string,today:string){
 if(!/^[a-f0-9-]{36}$/i.test(owner)||typeof token!=="string"||!/^[a-z0-9_-]{20,128}$/i.test(token))throw Error("config");
 const since=day(new Date(Date.now()-7*86400000));
 const response=await fetch("https://fioapi.fio.cz/v1/rest/periods/"+token+"/"+since+"/"+today+"/transactions.json",
   {redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("bank");
 const statement=(await response.json()).accountStatement;
 if(!statement?.info)throw Error("statement");
 const rows=[];
 for(const t of statement.transactionList?.transaction||[]){
  const field=(n:number)=>String(t["column"+n]?.value??"").trim();
  const id=field(22),currency=field(14)||statement.info.currency,date=field(0).slice(0,10),amount=Number(field(1));
  if(!/^\d+$/.test(id)||!["CZK","EUR"].includes(currency)||!Number.isFinite(amount)||!amount||!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
  const party=(field(10)||field(16)||field(2)||"Fio").slice(0,180);
  rows.push({owner_id:owner,id:"fio-"+id,kind:"bank",payload:{provider:"Fio",date,amount,currency,party,vs:field(5)}});
 }
 for(let i=0;i<rows.length;i+=100){
  const {error}=await db.from("nacas_books").upsert(rows.slice(i,i+100),{onConflict:"owner_id,id",ignoreDuplicates:true});
  if(error)throw Error("bank save");
 }
}
Deno.serve(async req=>{
 if(req.method!=="POST"||!await allowed(req.headers.get("x-nacas-secret")||""))return new Response(null,{status:403});
 try{
  const today=day(new Date());let failed=0,processed=0;
  // Read before changing the due-date index to avoid skipping rows.
  const due:Rule[]=[];
  for(let offset=0;;offset+=100){
   const {data,error}=await db.from("nacas_books").select("id,owner_id,version,payload")
    .eq("kind","rule").eq("removed",false).eq("payload->>enabled","true").lte("payload->>next",today)
    .order("owner_id").order("id").range(offset,offset+99);
   if(error)throw Error("query");
   due.push(...data);if(data.length<100)break;
  }
  for(const r of due){
   try{
    if(r.payload.job==="auto"){
     const {error}=await db.rpc("nacas_run_series",{p_owner:r.owner_id,p_id:r.id,p_version:r.version});
     if(error)throw Error("series");
    }else if(mailKey&&from)await reminder(r,today);else continue;
    processed++;
   }catch{failed++}
  }
  await status("heartbeat:auto","ok");
  await status("heartbeat:reminders",mailKey&&from?"ok":"off");
  const accounts=JSON.parse(env("FIO_ACCOUNTS")||"{}") as Record<string,string>;
  for(const [owner,token] of Object.entries(accounts)){
   try{await bank(owner,token,today);await status("bank:"+owner,"ok",owner)}catch{failed++;await status("bank:"+owner,"error",owner)}
  }
  return Response.json({processed,failed},{status:failed?502:200});
 }catch{return Response.json({error:"job unavailable"},{status:503})}
});
