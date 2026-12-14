/* Local Playwright fixture, served in place of the Supabase SDK by the test only. */
(() => {
  const params = new URLSearchParams(location.search);
  const preset = params.get("case") || "mixed";
  const user = {id:"test-owner",email:"studio@example.org"};
  const session = {user, access_token:"test-only"};
  const localDay = (delta=0) => {
    const d = new Date();
    d.setDate(d.getDate()+delta);
    return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
  };
  const day = localDay();
  const year = Number(day.slice(0,4));
  const iban = "SK3112000000198742637541";
  const clients = [
    {id:"c1",name:"Ateliér Lipa",email:"lipa@example.org",address:"Jarná 10",zip:"010 01",city:"Žilina",country:"Slovensko",ico:"12345678"},
    {id:"c2",name:"Forma Studio",email:"forma@example.org",city:"Brno",country:"Česko",ico:"89898989"},
    {id:"c3",name:"Ateliér Lipa Plus",email:"plus@example.org",address:"Kvetná 1",city:"Košice",country:"Slovensko"}
  ];
  const invoices=[], invoice_items=[], contributions=[];
  const profile={id:user.id,company_name:"Štúdio Sever",address:"Lúčna 8",country:"Slovensko",city:"Žilina",zip:"010 01",ico:"20202020",email:user.email,iban};
  const items=[{id:"it1",name:"Grafické práce",price:60,unit:"hod."},{id:"it2",name:"Webová prezentácia",price:1850,unit:"ks"}];
  function add(id,client,status,currency,amount,issued_on,due_on,paid_on=null) {
    const number=String(year)+String(142-invoices.length).padStart(4,"0");
    const inv={id,number,customer:client.name,client_id:client.id,customer_email:client.email,
      amount,subtotal:amount,issued_on,due_on,paid_on,delivered_on:issued_on,status,currency,iban,
      qr_enabled:currency==="EUR",variable_symbol:number,vat_rate:0,vat_amount:0,created_at:issued_on+"T10:00:00Z",public_token:"preview-"+id};
    invoices.push(inv);
    invoice_items.push({id:id+"-a",invoice_id:id,description:"Návrh vizuálnej identity",quantity:1,unit:"ks",unit_price:amount,total:amount,created_at:inv.created_at});
    return inv;
  }
  if(preset!=="empty"){
    add("due", clients[0],"waiting","EUR",1240,localDay(-5),localDay(9));
    add("late", clients[0],"waiting","CZK",24495,localDay(-25),localDay(-11));
    add("late2", clients[2],"late","EUR",490,localDay(-24),localDay(-10));
    add("paid", clients[1],"paid","CZK",24495,localDay(-17),day,day);
    add("older", clients[1],"paid","EUR",850,year-1+"-12-01",year-1+"-12-15",year-1+"-12-13");
    if(preset==="settled")Object.assign(invoices[0],{status:"paid",paid_on:day});
    if(preset==="recurring"){
      const old=add("cycle",clients[0],"paid","EUR",220,localDay(-33),localDay(-26),localDay(-26));
      old.is_recurring=true;old.recurrence_id=old.id;
    }
    if (preset==="duplicates") {
      const row = invoice_items[0];
      row.total = row.unit_price = 620;
      invoice_items.push({...row,id:row.id+"-copy"});
    }
    if(preset==="long"){
      clients[0].name="Spoločnosť pre medzinárodnú architektúru a priemyselné inžinierstvo Bratislava, spol. s r. o.";
      clients[0].email="medzinarodna.architektura.a.urbanizmus@example.org";
      profile.company_name="Ateliér architektúry a dizajnu Nové Mesto nad Váhom, s. r. o.";
      invoices[0].number="FA-2026-001234567890AB";
      invoices[0].customer=clients[0].name;
      invoices[0].amount=12345678.91;
      invoices[0].subtotal=invoices[0].amount;
      invoice_items[0].unit_price=invoice_items[0].total=invoices[0].amount;
      invoice_items[0].description="Dlhý názov projektu – "+'reklamnakampan'.repeat(9);
      invoices[1].amount=87654321.65;
      invoices[3].amount=99887766.22;
      invoices[2].customer="Dlhynazovbezmedzier".repeat(4);
      invoices[3].customer=clients[0].name;
      invoices[0].note="Montáž a dodanie vrátane doplnkových prác. ".repeat(9);
      items[0].name="ProjektováDokumentácia".repeat(4);
    }
    if(preset==="studio"||preset==="long"){
      const amounts=[1740,2210,980,3400,2820,3180,3960,2780,4900,3680,4150,2770];
      for(let i=0;i<new Date().getMonth();i++){
        const d=year+"-"+String(i+1).padStart(2,"0")+"-02";
        add("mon"+i,clients[i%3],"paid","EUR",amounts[i],d,d,d);
        contributions.unshift({id:"fee"+i,amount:240+20*i,paid_on:d,kind:"health",currency:"EUR"});
      }
    }
    contributions.unshift({id:"fee",amount:310,paid_on:day,kind:"social",currency:"EUR",note:preset==="long"?"Sociálna poisťovňa – identifikátor "+"23231345".repeat(10):""});
  }
  if(preset==="noEmail"){invoices[1].customer_email="";invoices[0].customer_email=""}
  if(preset==="cz"){
    const row=invoices[0];
    row.iban="CZ6508000000192000145399";row.currency="CZK";
    profile.iban=row.iban;profile.country="Česko";
  }
  const fixture = {invoices,clients,items,invoice_items,contributions,profiles:[profile]};
  if(preset==="empty")Object.keys(fixture).forEach(k=>fixture[k]=[]);
  const db = window.fixture = JSON.parse(sessionStorage.getItem("test:"+preset)||"null") || fixture;
  const persist=()=>sessionStorage.setItem("test:"+preset,JSON.stringify(db));
  const clone=data=>JSON.parse(JSON.stringify(data));
  const api=window.testApi={log:[],reject:{},delay:{},current:params.has("guest")?null:session,authEvent:()=>{}};
  const resolve = async(key, args, handler) => {
    api.log.push({key,args:clone(args)});
    if(api.delay[key])await new Promise(r=>setTimeout(r,api.delay[key]));
    if(api.reject[key])return {data:null,error:{message:"Simulated failure",code:"42501",...api.reject[key]}};
    const data=handler();
    persist();
    return {data:clone(data),error:null};
  };
  window.supabase={createClient:()=>({
    auth:{
      getSession:async()=>({data:{session:api.current}}),
      onAuthStateChange:fn=>{api.authEvent=fn},
      signInWithPassword:()=>resolve("login",{},()=>({session:api.current=session})),
      signUp:()=>resolve("signup",{},()=>({session:null})),
      resetPasswordForEmail:()=>resolve("reset",{},()=>({})),
      updateUser:()=>resolve("updateUser",{},()=>({user})),
      signOut:()=>resolve("logout",{},()=>{api.current=null;api.authEvent("SIGNED_OUT",null);return {}})
    },
    rpc:(fn,args)=>resolve(fn,args,()=>{
      if(fn==="get_public_invoice"){
        if(!db.invoices[0]||args.p_token==="missing")return null;
        const {id,public_token,customer_email,client_id,...invoice}=db.invoices[0];
        const {logo_library,...profile}=db.profiles[0];
        return {invoice,items:db.invoice_items.filter(x=>x.invoice_id===id),profile};
      }
      if(fn!=="save_invoice_with_items")throw new Error("Unexpected RPC "+fn);
      const {p_id:id,p_invoice:payload,p_items:lines}=args;
      const row=db.invoices.find(x=>x.id===id)||{id,created_at:new Date().toISOString(),public_token:"preview-"+id};
      // Production RPC leaves paid_on untouched.
      const {paid_on,...invoiceFields}=clone(payload);
      Object.assign(row,invoiceFields);
      if(!db.invoices.includes(row))db.invoices.unshift(row);
      db.invoice_items=db.invoice_items.filter(x=>x.invoice_id!==id);
      lines.forEach((line,i)=>db.invoice_items.push({...line,id:id+"-"+i,invoice_id:id,created_at:row.created_at,line_position:i+1}));
      return row;
    }),
    from(table){
      let verb="select",row,one=false,start=0,end=999,where={},sorts=[];
      const q={
        select(){return q},
        single(){one=true;return q},
        maybeSingle(){one=true;return q},
        insert(v){verb="insert";row=v;return q},
        upsert(v){verb="upsert";row=v;return q},
        update(v){verb="update";row=v;return q},
        delete(){verb="delete";return q},
        order(field,{ascending=true}={}){sorts.push({field,ascending});return q},
        range(a,b){start=a;end=b;return q},
        eq(k,v){where[k]=v;return q},
        then(ok,fail){return resolve(verb+":"+table,{row,where,start,end},()=>{
          const list=db[table];
          let matches=list.filter(x=>Object.entries(where).every(([k,v])=>k==="user_id"||String(x[k])===String(v)));
          if(verb==="delete"){db[table]=list.filter(x=>!matches.includes(x));if(table==="invoices")db.invoice_items=db.invoice_items.filter(i=>i.invoice_id!==where.id)}
          if(verb==="update")matches.forEach(x=>Object.assign(x,clone(row)));
          if(verb==="upsert"||verb==="insert"){
            const item=list.find(x=>x.id===row.id)||{id:row.id||crypto.randomUUID(),created_at:new Date().toISOString()};
            Object.assign(item,clone(row));if(!list.includes(item))list.unshift(item);
            matches=[item];
          }
          for(const sort of [...sorts].reverse())matches.sort((a,b)=>(sort.ascending?1:-1)*String(a[sort.field]||"").localeCompare(String(b[sort.field]||"")));
          return one?(matches[0]||null):matches.slice(start,end+1)
        }).then(ok,fail)}
      };
      return q;
    }
  })};
})();
