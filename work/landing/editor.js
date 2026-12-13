import finance from '../vystav-finance.js'

export function mount(host,sk,qr) {
 const dom=host.attachShadow({mode:'open'})
 const client=sk?'Ateliér Lipa s.r.o.':'Ateliér Lípa s.r.o.'
 const description=sk?'Návrh vizuálnej identity':'Návrh vizuální identity'
 const email='studio@example.com'
 const currency=sk?'EUR':'CZK'
 const state={locale:sk?'SK':'CZ',clients:[{name:client}],items:[{name:description}]}
 const inv={currency,number:'20260142',vat_rate:0,iban:sk?'SK•• •••• 7541':'CZ•• •••• 0800',
   due_on:'2026-12-14',issued_on:'2026-12-01'}
 const company={company_name:'Studio Sever',iban:inv.iban}
 const $=(s,r=dom)=>r.querySelector(s), $$=(s,r=dom)=>Array.from(r.querySelectorAll(s))
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const num=Number, identity=v=>v
 const dateInput=identity,displayAccount=identity,storeAccount=identity,paymentIban=identity
 const defaultAccountCountry=()=>state.locale,unpackAccount=()=>({country:state.locale})
 const invoiceCustomer=()=>({}),paymentMeta=()=>({format:sk?'pay':'spd'})
 const money=n=>invoiceMoney(inv,n)
 const window={VystavFinance:finance}
 let invoiceDocument
 /* SHARED */
 let html=invoiceFormMarkup(inv,[])
 if(!sk){
   for(const [a,b] of Object.entries({'Vytvoriť faktúru':'Vytvořit fakturu','Odberateľ':'Odběratel','odberateľa':'odběratele','Dátum splatnosti':'Datum splatnosti','Položky faktúry':'Položky faktury','Uložiť faktúru':'Uložit fakturu','služby alebo produktu':'služby nebo produktu','Jednotková cena':'Cena za kus','Množstvo':'Množství','Spolu':'Celkem','Celkom':'Celkem'}))html=html.replaceAll(a,b)
 }
 dom.innerHTML=`<style>${/* STYLE */}</style><main inert>
   <div class="workspace">${html}
    <aside class="preview"><b>${sk?'Živý náhľad':'Živý náhled'}</b><div class="paper"></div></aside>
    <div class="suggestion">${client}<small>${email}</small></div>
   </div>
   <div class="compose">
     <strong>${sk?'Odoslať faktúru':'Odeslat fakturu'}</strong>
     <div>${email}</div>
     <div><b>PDF</b> ${sk?'Faktúra':'Faktura'} 20260142.pdf</div>
     <span>${sk?'Odoslať':'Odeslat'}</span>
   </div>
   <div class="sent"><i>✓</i><strong>${sk?'Faktúra odoslaná':'Faktura odeslána'}</strong>${email}</div>
   <svg class="cursor" viewBox="0 0 29 32"><path d="M2 2l23 15-10 1.5-5 10Z" fill="#141d33" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg>
 </main>`
 const form=$('form'),fields=form.elements
 form.addEventListener('submit',e=>e.preventDefault())
 form.autocomplete='off'
 fields.due.type='text'
 fields.due.value='14. 12. 2026'
 fields.customer_email.placeholder='—'
 fields.description.placeholder='—'
 const panel=$('.workspace'),save=$('[type=submit]'),popup=$('.suggestion'),compose=$('.compose'),sent=$('.sent'),pointer=$('.cursor')
 const send=$('.compose span'),paper=$('.paper')
 const price=sk?'1240':'31000'
 const limit=t=>Math.max(0,Math.min(t,1))
 const ramp=(t,a,b)=>limit((t-a)/(b-a))
 const curve=x=>x*x*(3-2*x)
 const type=(text,p)=>text.slice(0,Math.round(text.length*p))
 let last=null,lastFrame=-1
 // Screen coordinates are percentages of the LCD. Cursor paths, field contents
 // and preview all depend on the same position, including on reverse scroll.
 const route=[[0,69,87],[.08,17,26],[.17,17,26],[.245,25,40],[.29,25,40],
   [.36,17,60],[.49,26,60],[.55,49,60],[.61,49,60],[.68,71,68],[.73,71,68],[.775,48,91],
   [.80,46,91],[.89,68,72],[.93,68,72],[1,74,78]]
 return t=>{
   if(lastFrame===t)return
   lastFrame=t
   const c=t<.26?type('Ate',ramp(t,.08,.17)):client
   const item=type(description,ramp(t,.36,.49))
   const amount=type(price,ramp(t,.55,.615))
   const key=c+item+amount
   if(key!==last){
     last=key
     fields.customer.value=c
     fields.customer_email.value=c===client?email:''
     fields.description.value=item
     fields.unit_price.value=amount||'0'
     const data=readInvoiceForm(form)
     data.due_on=inv.due_on
     const value=money(data.amount)
     $('#totalValue').textContent=$('.line-total').textContent=value
     paper.innerHTML=invoiceDocument(data,data.items,company)
     if(data.amount){
       const sample=qr.cloneNode(true)
       sample.removeAttribute('style')
       $('.doc-qr').prepend(sample)
     }
   }
   fields.customer.classList.toggle('focus',t>.07&&t<.27)
   fields.description.classList.toggle('focus',t>.35&&t<.515)
   fields.unit_price.classList.toggle('focus',t>.54&&t<.63)
   popup.style.opacity=ramp(t,.1,.15)*(1-ramp(t,.255,.28))
   popup.classList.toggle('pick',t>.216)
   const show=curve(ramp(t,.785,.84)),done=curve(ramp(t,.93,.97))
   panel.style.filter='brightness('+(1-.36*show)+') blur('+show*.3+'cqw)'
   compose.style.opacity=show*(1-done)
   compose.style.transform='translateY('+((1-show)*12)+'%)'
   sent.style.opacity=done
   sent.style.transform='scale('+(.82+.18*done)+')'
   save.style.transform='scale('+(1-.055*Math.max(0,1-Math.abs(t-.78)*63))+')'
   send.style.transform='scale('+(1-.055*Math.max(0,1-Math.abs(t-.923)*63))+')'
   const j=route.findIndex(k=>k[0]>=t)
   const a=route[Math.max(0,j-1)],b=route[j],u=curve(ramp(t,a[0],b[0]||1))
   const edit=curve(ramp(t,.01,.095))*(1-curve(ramp(t,.605,.68)))
   const check=curve(ramp(t,.605,.68))*(1-curve(ramp(t,.71,.772)))
   const zoom=1+.64*edit+1.5*check
   const x=1.5*check
   const y=.64*edit*(.03+.58*curve(ramp(t,.27,.37)))+1.5*check*.765
   panel.style.transform='translate('+(-100*x)+'%,'+(-100*y)+'%) scale('+zoom+')'
   pointer.style.left=(a[1]+(b[1]-a[1])*u)*zoom-x*100+'%'
   pointer.style.top=(a[2]+(b[2]-a[2])*u)*zoom-y*100+'%' 
   pointer.style.opacity=(1-done)*(1-.93*check)
 }
}
