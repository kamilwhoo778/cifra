/* Načas billing runtime: invoice workflow, QR, PDF, exports and company profile. */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const landing=$("#landing"),contact=$("#contact"),auth=$("#auth"),app=$("#app"),publicInvoice=$("#publicInvoice"),dialog=$("#dialog"),toast=$("#toast");
const SUPABASE_URL="https://qgmqnlanawwlhfnouofr.supabase.co",SUPABASE_KEY="sb_publishable_Bv4K1XCFvBBNz_m4d4uDVg_RsisVjhq",NETWORK_TIMEOUT=18000;
function timedFetch(input,init={}){const controller=new AbortController(),sourceSignal=init.signal||input?.signal;let sourceAbort=null;if(sourceSignal){if(sourceSignal.aborted)controller.abort(sourceSignal.reason);else{sourceAbort=()=>controller.abort(sourceSignal.reason);sourceSignal.addEventListener("abort",sourceAbort,{once:true})}}const timer=setTimeout(()=>controller.abort(new DOMException("Network timeout","TimeoutError")),NETWORK_TIMEOUT);return fetch(input,{...init,signal:controller.signal}).finally(()=>{clearTimeout(timer);if(sourceAbort)sourceSignal.removeEventListener("abort",sourceAbort)})}
const initialUrl=new URL(location.href);
const supabaseClient=window.supabase?.createClient?.(SUPABASE_URL,SUPABASE_KEY,{global:{fetch:timedFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
function readPreference(key){
  try{return localStorage.getItem(key)}catch{return null}
}
const defaultLocale=["SK","CZ"].includes(readPreference("cifra-locale"))?readPreference("cifra-locale"):(/^sk/i.test(navigator.language||"")?"SK":"CZ");const state={locale:defaultLocale,session:null,invoices:[],clients:[],items:[],contributions:[],contributionsError:false,profile:null,activeInvoice:null,syncing:false};
const dashboardMarkup=$( ".page" )?.innerHTML||"";let toastTimer,dialogTrigger=null;
const copy={SK:{empty:"Zatiaľ tu nemáš žiadne faktúry.",emptyClients:"Zatiaľ nemáš žiadnych klientov.",emptyItems:"Zatiaľ nemáš žiadne položky.",saved:"Záznam bol uložený.",deleted:"Záznam bol odstránený.",error:"Niečo sa nepodarilo. Skús to znova.",signed:"Vitaj v pracovnom priestore.",manual:"Manuál: nastav firmu, pridaj klienta, vytvor položku, vystav faktúru a odošli ju.",newInvoice:"Nová faktúra",newClient:"Nový klient",newItem:"Nová položka",back:"Späť na faktúry",pdf:"Stiahnuť PDF",email:"Odoslať e-mail",remind:"Poslať pripomienku",reminderSending:"Odosielam pripomienku…",reminderSent:"Pripomienka odoslaná",reminderNoEmail:"Klient nemá zadaný e-mail.",reminderFailed:"Pripomienku sa nepodarilo odoslať.",copyLink:"Kopírovať verejný odkaz",copyLinkDone:"Odkaz skopírovaný.",copyLinkFailed:"Odkaz sa nepodarilo skopírovať.",emailSending:"Odosielam e-mail…",emailSent:"E-mail odoslaný.",emailFailed:"E-mail sa nepodarilo odoslať."},CZ:{empty:"Zatím tu nemáš žádné faktury.",emptyClients:"Zatím nemáš žádné odběratele.",emptyItems:"Zatím nemáš žádné položky.",saved:"Záznam byl uložen.",deleted:"Záznam byl odstraněn.",error:"Něco se nepodařilo. Zkus to znovu.",signed:"Vítej v pracovním prostoru.",manual:"Manuál: nastav firmu, přidej odběratele, vytvoř položku, vystav fakturu a odešli ji.",newInvoice:"Nová faktura",newClient:"Nový odběratel",newItem:"Nová položka",back:"Zpět na faktury",pdf:"Stáhnout PDF",email:"Odeslat e-mail",remind:"Poslat připomínku",reminderSending:"Odesílám připomínku…",reminderSent:"Připomínka odeslána",reminderNoEmail:"Klient nemá zadaný e-mail.",reminderFailed:"Připomínku se nepodařilo odeslat.",copyLink:"Kopírovat veřejný odkaz",copyLinkDone:"Odkaz zkopírován.",copyLinkFailed:"Odkaz se nepodařilo zkopírovat.",emailSending:"Odesílám e-mail…",emailSent:"E-mail odeslán.",emailFailed:"E-mail se nepodařilo odeslat."}};
const appPhrases=[['Platba a ďalšie údaje','Platba a další údaje'],
  ['Pracovný priestor','Pracovní prostor'],['Prehľad','Přehled'],['Nástroje','Nástroje'],['Centrum pomoci','Centrum nápovědy'],['Tvoj profil','Tvůj profil'],['Odhlásiť sa','Odhlásit se'],['Notifikácie','Oznámení'],['Vitaj vo svojom priestore','Vítej ve svém prostoru'],['Tu začneš vystavovať faktúry, spravovať klientov a mať prehľad o platbách.','Tady začneš vystavovat faktury, spravovat odběratele a mít přehled o platbách.'],['Nová faktúra','Nová faktura'],['Príjmy tento mesiac','Příjmy tento měsíc'],['Čaká na úhradu','Čeká na úhradu'],['Po splatnosti','Po splatnosti'],['Úspešnosť úhrad','Úspěšnost úhrad'],['Zatiaľ bez faktúr','Zatím bez faktur'],['Žiadne neuhradené faktúry','Žádné neuhrazené faktury'],['Žiadne faktúry po splatnosti','Žádné faktury po splatnosti'],['Po vystavení faktúr sa tu zobrazí prehľad','Po vystavení faktur se zde zobrazí přehled'],['Prehľad príjmov','Přehled příjmů'],['Po vystavení prvej faktúry sa tu zobrazí vývoj príjmov.','Po vystavení první faktury se zde zobrazí vývoj příjmů.'],['Posledných 6 mesiacov','Posledních 6 měsíců'],['Začni tu','Začni tady'],['Vyber si, čo chceš urobiť.','Vyber si, co chceš udělat.'],['Vyplň odberateľa a položky.','Vyplň odběratele a položky.'],['Ulož si fakturačné údaje klienta.','Ulož si fakturační údaje odběratele.'],['Priprav si produkt alebo službu.','Připrav si produkt nebo službu.'],['Posledné faktúry','Poslední faktury'],['Naposledy vystavené doklady.','Naposledy vystavené doklady.'],['Hľadať faktúru','Hledat fakturu'],['Hladat faktúru','Hledat fakturu'],['Zobraziť všetky','Zobrazit všechny'],['Číslo faktúry','Číslo faktury'],['Klient','Odběratel'],['Splatnosť','Splatnost'],['Suma','Částka'],['Faktúry','Faktury'],['Doklady, ktoré máš vystavené a sleduješ.','Doklady, které máš vystavené a sleduješ.'],['Všetky doklady','Všechny doklady'],['Kontakty','Kontakty'],['Kontakty pre automatické dopĺňanie faktúr.','Kontakty pro automatické doplňování faktur.'],['Katalóg','Katalog'],['Produkty a služby pre rýchle faktúry.','Produkty a služby pro rychlé faktury.'],['Položky','Položky'],['Štatistiky','Statistiky'],['Nastavenia','Nastavení'],['Firemné údaje','Firemní údaje'],['Tieto údaje sa použijú v náhľade, PDF a QR platbe.','Tyto údaje se použijí v náhledu, PDF a QR platbě.'],['Základné údaje','Základní údaje'],['Názov firmy','Název firmy'],['Meno kontaktnej osoby','Jméno kontaktní osoby'],['Telefón','Telefon'],['Krajina','Země'],['Ulica a číslo','Ulice a číslo'],['Mesto','Město'],['Krajina bankového účtu','Země bankovního účtu'],['Uložiť zmeny','Uložit změny'],['Vytvoriť faktúru','Vytvořit fakturu'],['Upraviť faktúru','Upravit fakturu'],['Vyplň údaje raz. Súčet, DPH a QR platba sa dopočítajú automaticky.','Vyplň údaje jednou. Součet, DPH a QR platba se dopočítají automaticky.'],['Odberateľ','Odběratel'],['E-mail odberateľa','E-mail odběratele'],['Variabilný symbol','Variabilní symbol'],['Dátum vystavenia','Datum vystavení'],['Dátum splatnosti','Datum splatnosti'],['Mena','Měna'],['Bez DPH · 0 %','Bez DPH · 0 %'],['Položky faktúry','Položky faktury'],['Množstvo','Množství'],['Jednotka','Jednotka'],['Jednotková cena','Jednotková cena'],['Spolu','Celkem'],['Zobraziť QR kód','Zobrazit QR kód'],['Bez QR kódu','Bez QR kódu'],['Poznámka','Poznámka'],['Ďakujeme za spoluprácu.','Děkujeme za spolupráci.'],['Zrušiť','Zrušit'],['Uložiť faktúru','Uložit fakturu'],['Uložiť zmeny','Uložit změny'],['Pridať položku','Přidat položku'],['Odstrániť položku','Odstranit položku'],['Medzisúčet','Mezisoučet'],['Celkom','Celkem'],['Pridať klienta','Přidat odběratele'],['Upraviť','Upravit'],['Odstrániť','Odstranit'],['Uhradená','Uhrazená'],['Bez e-mailu','Bez e-mailu'],['Bez IBANu','Bez IBANu'],['Popis služby alebo produktu','Popis služby nebo produktu'],['Heslo','Heslo'],['E-mail','E-mail'],['Stiahnuť PDF','Stáhnout PDF'],['Odoslať e-mail','Odeslat e-mail'],['Stav faktúry','Stav faktury'],['Stav','Stav'],['QR kód obsahuje IBAN, sumu, menu a variabilný symbol.','QR kód obsahuje IBAN, částku, měnu a variabilní symbol.'],['Vystavená','Vystavená'],['Splatná','Splatná'],['Vystavené doklady','Vystavené doklady'],['Uhradené','Uhrazené'],['Čaká na úhradu','Čeká na úhradu'],['Vývoj príjmov','Vývoj příjmů'],['Posledných šesť mesiacov podľa dátumu vystavenia.','Posledních šest měsíců podle data vystavení.'],['Celkom vystavené','Celkem vystavené'],['Dokladov','Dokladů'],['Vytvoriť prvú','Vytvořit první'],['Zavrieť','Zavřít'],['Uložiť','Uložit'],['Údaje sa použijú pri autocomplete faktúr.','Údaje se použijí při automatickém doplňování faktur.'],['Položka sa ponúkne pri tvorbe faktúry.','Položka se nabídne při tvorbě faktury.'],['Bankový účet','Bankovní účet'],['Krajina účtu','Země účtu'],['Krajina bankového účtu','Země bankovního účtu'],['Načas overí účet a automaticky použije českú QR Platbu alebo slovenský PAY by square.','Načas ověří účet a automaticky použije českou QR Platbu nebo slovenský PAY by square.'],['Vytvor prvú','Vytvořit první']
];
function localizeDom(){const toCz=state.locale==='CZ',map=new Map(appPhrases.map(([sk,cz])=>[toCz?sk:cz,toCz?cz:sk]));const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(node=>{if(node.parentElement?.closest("script,style,textarea,.invoice-paper,.user-row,.profile-menu-head,[data-open-invoice],.client-main,.record-copy,.cust-pop,[data-no-translate]"))return;const raw=node.nodeValue||'',trimmed=raw.trim();if(map.has(trimmed))node.nodeValue=raw.replace(trimmed,map.get(trimmed));else if(toCz)node.nodeValue=raw.replace(/^(\d+) faktúr v pracovnom priestore\.$/,(m,n)=>`${n} faktur v pracovním prostoru.`).replace(/^(\d+) dokladov$/,(m,n)=>`${n} dokladů`).replace(/^Zatiaľ tu nemáš žiadne faktúry\./,'Zatím tu nemáš žádné faktury.');else node.nodeValue=raw.replace(/^(\d+) faktur v pracovním prostoru\.$/,(m,n)=>`${n} faktúr v pracovnom priestore.`).replace(/^(\d+) dokladů$/,(m,n)=>`${n} dokladov`).replace(/^Zatím tu nemáš žádné faktury\./,'Zatiaľ tu nemáš žiadne faktúry.')});document.querySelectorAll('[placeholder],[aria-label]').forEach(el=>['placeholder','aria-label'].forEach(attr=>{const value=el.getAttribute(attr);if(value&&map.has(value))el.setAttribute(attr,map.get(value))}))}
const t=k=>copy[state.locale]?.[k]||k;
const SUPPORT_EMAIL="kamil.hortik@gmail.com";
function pageTitle(){return state.locale==="CZ"?"Načas | Faktury pro mal\u00e9 firmy":"Načas | Fakt\u00fary pre mal\u00e9 firmy"}
function syncDocumentTitle(){document.title=contact&&!contact.classList.contains("hidden")?(supportCopy[state.locale]||supportCopy.SK).contactPageTitle:pageTitle()}
const supportCopy={SK:{contact:"Kontakt",cookieTitle:"Cookies bez prekvapení",cookieCopy:"Používame iba nevyhnutné cookies a lokálne úložisko pre prihlásenie, jazyk a bezpečný chod aplikácie.",cookieAccept:"Rozumiem",supportTitle:"Niečo nefunguje?",supportText:"Napíš priamo podpore Načas.",supportPageText:"Napíš mi, čo sa stalo. Pozriem sa na problém a pomôžem ti pokračovať.",supportHint:"Do správy pridaj, čo si robil, čo sa zobrazilo a prípadne snímku obrazovky.",supportAction:"Napísať e-mail",backHome:"Späť na úvod",contactLabel:"Podpora Načas",emailLabel:"E-mail podpory",contactPageTitle:"Kontakt | Načas",close:"Zavrieť"},CZ:{contact:"Kontakt",cookieTitle:"Cookies bez překvapení",cookieCopy:"Používáme pouze nezbytné cookies a lokální úložiště pro přihlášení, jazyk a bezpečný chod aplikace.",cookieAccept:"Rozumím",supportTitle:"Něco nefunguje?",supportText:"Napiš přímo podpoře Načas.",supportPageText:"Napiš mi, co se stalo. Podívám se na problém a pomůžu ti pokračovat.",supportHint:"Do zprávy přidej, co jsi dělal, co se zobrazilo a případně snímek obrazovky.",supportAction:"Napsat e-mail",backHome:"Zpět na úvod",contactLabel:"Podpora Načas",emailLabel:"E-mail podpory",contactPageTitle:"Kontakt | Načas",close:"Zavřít"}};
function syncSupportCopy(){const c=supportCopy[state.locale]||supportCopy.SK;$$('[data-support-copy]').forEach(el=>{if(c[el.dataset.supportCopy])el.textContent=c[el.dataset.supportCopy]})}
const iconPaths={dashboard:'<path d="M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z"/>',invoice:'<path d="M72,104a8,8,0,0,1,8-8h96a8,8,0,0,1,0,16H80A8,8,0,0,1,72,104Zm8,40h96a8,8,0,0,0,0-16H80a8,8,0,0,0,0,16ZM232,56V208a8,8,0,0,1-11.58,7.15L192,200.94l-28.42,14.21a8,8,0,0,1-7.16,0L128,200.94,99.58,215.15a8,8,0,0,1-7.16,0L64,200.94,35.58,215.15A8,8,0,0,1,24,208V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56Zm-16,0H40V195.06l20.42-10.22a8,8,0,0,1,7.16,0L96,199.06l28.42-14.22a8,8,0,0,1,7.16,0L160,199.06l28.42-14.22a8,8,0,0,1,7.16,0L216,195.06Z"/>',users:'<path d="M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z"/>',package:'<path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z"/>',chart:'<path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V48a8,8,0,0,1,16,0v94.37L90.73,98a8,8,0,0,1,10.07-.38l58.81,44.11L218.73,90a8,8,0,1,1,10.54,12l-64,56a8,8,0,0,1-10.07.38L96.39,114.29,40,163.63V200H224A8,8,0,0,1,232,208Z"/>',settings:'<path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm88-29.84q.06-2.16,0-4.32l14.92-18.64a8,8,0,0,0,1.48-7.06,107.21,107.21,0,0,0-10.88-26.25,8,8,0,0,0-6-3.93l-23.72-2.64q-1.48-1.56-3-3L186,40.54a8,8,0,0,0-3.94-6,107.71,107.71,0,0,0-26.25-10.87,8,8,0,0,0-7.06,1.49L130.16,40Q128,40,125.84,40L107.2,25.11a8,8,0,0,0-7.06-1.48A107.6,107.6,0,0,0,73.89,34.51a8,8,0,0,0-3.93,6L67.32,64.27q-1.56,1.49-3,3L40.54,70a8,8,0,0,0-6,3.94,107.71,107.71,0,0,0-10.87,26.25,8,8,0,0,0,1.49,7.06L40,125.84Q40,128,40,130.16L25.11,148.8a8,8,0,0,0-1.48,7.06,107.21,107.21,0,0,0,10.88,26.25,8,8,0,0,0,6,3.93l23.72,2.64q1.49,1.56,3,3L70,215.46a8,8,0,0,0,3.94,6,107.71,107.71,0,0,0,26.25,10.87,8,8,0,0,0,7.06-1.49L125.84,216q2.16.06,4.32,0l18.64,14.92a8,8,0,0,0,7.06,1.48,107.21,107.21,0,0,0,26.25-10.88,8,8,0,0,0,3.93-6l2.64-23.72q1.56-1.48,3-3L215.46,186a8,8,0,0,0,6-3.94,107.71,107.71,0,0,0,10.87-26.25,8,8,0,0,0-1.49-7.06Zm-16.1-6.5a73.93,73.93,0,0,1,0,8.68,8,8,0,0,0,1.74,5.48l14.19,17.73a91.57,91.57,0,0,1-6.23,15L187,173.11a8,8,0,0,0-5.1,2.64,74.11,74.11,0,0,1-6.14,6.14,8,8,0,0,0-2.64,5.1l-2.51,22.58a91.32,91.32,0,0,1-15,6.23l-17.74-14.19a8,8,0,0,0-5-1.75h-.48a73.93,73.93,0,0,1-8.68,0,8,8,0,0,0-5.48,1.74L100.45,215.8a91.57,91.57,0,0,1-15-6.23L82.89,187a8,8,0,0,0-2.64-5.1,74.11,74.11,0,0,1-6.14-6.14,8,8,0,0,0-5.1-2.64L46.43,170.6a91.32,91.32,0,0,1-6.23-15l14.19-17.74a8,8,0,0,0,1.74-5.48,73.93,73.93,0,0,1,0-8.68,8,8,0,0,0-1.74-5.48L40.2,100.45a91.57,91.57,0,0,1,6.23-15L69,82.89a8,8,0,0,0,5.1-2.64,74.11,74.11,0,0,1,6.14-6.14A8,8,0,0,0,82.89,69L85.4,46.43a91.32,91.32,0,0,1,15-6.23l17.74,14.19a8,8,0,0,0,5.48,1.74,73.93,73.93,0,0,1,8.68,0,8,8,0,0,0,5.48-1.74L155.55,40.2a91.57,91.57,0,0,1,15,6.23L173.11,69a8,8,0,0,0,2.64,5.1,74.11,74.11,0,0,1,6.14,6.14,8,8,0,0,0,5.1,2.64l22.58,2.51a91.32,91.32,0,0,1,6.23,15l-14.19,17.74A8,8,0,0,0,199.87,123.66Z"/>',more:'<path d="M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128Zm56-12a12,12,0,1,0,12,12A12,12,0,0,0,196,116ZM60,116a12,12,0,1,0,12,12A12,12,0,0,0,60,116Z"/>',help:'<path d="M140,180a12,12,0,1,1-12-12A12,12,0,0,1,140,180ZM128,72c-22.06,0-40,16.15-40,36v4a8,8,0,0,0,16,0v-4c0-11,10.77-20,24-20s24,9,24,20-10.77,20-24,20a8,8,0,0,0-8,8v8a8,8,0,0,0,16,0v-.72c18.24-3.35,32-17.9,32-35.28C168,88.15,150.06,72,128,72Zm104,56A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"/>',arrow:'<path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z"/>',plus:'<path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z"/>',download:'<path d="M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z"/>',edit:'<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"/>',trash:'<path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"/>',mail:'<path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/>',close:'<path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/>',trend:'<path d="M240,56v64a8,8,0,0,1-16,0V75.31l-82.34,82.35a8,8,0,0,1-11.32,0L96,123.31,29.66,189.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0L136,140.69,212.69,64H168a8,8,0,0,1,0-16h64A8,8,0,0,1,240,56Z"/>',clock:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm64-88a8,8,0,0,1-8,8H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48A8,8,0,0,1,192,128Z"/>',alert:'<path d="M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z"/>',check:'<path d="M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z"/>'};
function vIcon(name){return `<span class="ui-icon" aria-hidden="true"><svg viewBox="0 0 256 256" fill="currentColor">${iconPaths[name]||iconPaths.help}</svg></span>`}
function addButtonIcon(button,name){if(button&&!button.querySelector(':scope > .ui-icon'))button.insertAdjacentHTML('afterbegin',vIcon(name))}
function decorateUiIcons(){const nav={dashboard:'dashboard',invoices:'invoice',clients:'users',items:'package',reports:'chart',settings:'settings'};$$('[data-nav]',app).forEach(button=>addButtonIcon(button,nav[button.dataset.nav]||'more'));const more=$('.mobile-nav-more',app);addButtonIcon(more,'more');$$('.quick-item',app).forEach(item=>{const type=item.querySelector('[data-quick]')?.dataset.quick||'invoice';if(!item.querySelector(':scope > .ui-icon'))item.insertAdjacentHTML('afterbegin',vIcon(type==='client'?'users':type==='item'?'package':'invoice'));const action=item.querySelector('[data-quick]');if(action&&!action.querySelector('.ui-icon'))action.innerHTML=vIcon('arrow')});$$('.metric-icon',app).forEach((node,index)=>{if(!node.querySelector('.ui-icon'))node.innerHTML=vIcon(['trend','clock','alert','check'][index]||'trend')});$$('[data-create="invoice"],#newInvoice').forEach(button=>addButtonIcon(button,'plus'));$$('[data-create="client"]').forEach(button=>addButtonIcon(button,'users'));$$('[data-create="item"]').forEach(button=>addButtonIcon(button,'package'));$$('[data-export], [data-invoice-pdf], [data-pdf-detail]').forEach(button=>addButtonIcon(button,'download'));$$('[data-edit-invoice], [data-edit-detail], [data-edit-client], [data-edit-item]').forEach(button=>addButtonIcon(button,'edit'));$$('[data-email-detail]').forEach(button=>addButtonIcon(button,'mail'));$$('[data-delete]').forEach(button=>addButtonIcon(button,'trash'));$$('.line-remove').forEach(button=>{if(!button.querySelector('.ui-icon'))button.innerHTML=vIcon('trash')});$$('.close-button').forEach(button=>{if(!button.querySelector('.ui-icon'))button.innerHTML=vIcon('close')});$$('[data-help]').forEach(button=>{const old=button.querySelector(':scope > span[aria-hidden="true"]:not(.ui-icon)');if(old)old.remove();addButtonIcon(button,'help')})}
function animateAppView(){const page=$('.app .page');if(!page)return;page.classList.remove('view-enter');page.classList.add('view-enter');requestAnimationFrame(()=>page.classList.remove('view-enter'))}
function initIconObserver(){decorateUiIcons();if(!window.MutationObserver)return;const observer=new MutationObserver(()=>requestAnimationFrame(decorateUiIcons));if(app)observer.observe(app,{childList:true,subtree:true});if(dialog)observer.observe(dialog,{childList:true,subtree:true})}
function initCookieNotice(){const notice=$('#cookieNotice');syncSupportCopy();if(notice)notice.remove();return;if(localStorage.getItem('vystav-cookie-notice')==='acknowledged'){notice.hidden=true;return}notice.hidden=false;requestAnimationFrame(()=>notice.classList.add('is-visible'));$('[data-cookie-accept]',notice)?.addEventListener('click',()=>{localStorage.setItem('vystav-cookie-notice','acknowledged');notice.classList.remove('is-visible');setTimeout(()=>notice.hidden=true,280)})}
let supportTrigger=null;
function closeSupport(){const backdrop=$(".support-backdrop");if(!backdrop)return;backdrop.classList.remove("open");setTimeout(()=>{backdrop.remove();unlockPageScroll();supportTrigger?.focus?.();supportTrigger=null},220)}
function openSupport(event){supportTrigger=event?.currentTarget||document.activeElement;const c=supportCopy[state.locale]||supportCopy.SK;let backdrop=$(".support-backdrop");if(!backdrop){document.body.insertAdjacentHTML("beforeend",`<div class="support-backdrop" role="presentation"><section class="support-sheet" role="dialog" aria-modal="true" aria-labelledby="supportTitle"><div class="support-sheet-head"><span class="support-sheet-icon">${vIcon("help")}</span><button class="support-sheet-close" type="button" aria-label="${esc(c.close)}">${vIcon("close")}</button></div><h2 id="supportTitle" data-support-copy="supportTitle">${esc(c.supportTitle)}</h2><p data-support-copy="supportText">${esc(c.supportText)}</p><a class="support-sheet-email" href="mailto:${SUPPORT_EMAIL}?subject=Načas%20-%20podpora">${vIcon("mail")}<span>${SUPPORT_EMAIL}</span></a></section></div>`);backdrop=$(".support-backdrop");lockPageScroll();setupDialogA11y(backdrop,closeSupport);backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeSupport()});$(".support-sheet-close",backdrop).addEventListener("click",closeSupport);requestAnimationFrame(()=>{backdrop.classList.add("open");$(".support-sheet-close",backdrop)?.focus()})}syncSupportCopy()}const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const money=(v,currency=domesticCurrency())=>new Intl.NumberFormat(currency==="CZK"?"cs-CZ":"sk-SK",{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(v)||0)+(currency==="CZK"?" "+String.fromCodePoint(75,269):" "+String.fromCodePoint(8364));
const num=v=>Number(String(v??"").replace(/[^0-9,.-]/g,"").replace(",","."))||0;
const today=()=>dateInput(new Date());
const dateInput=v=>{if(v instanceof Date&&!Number.isNaN(v.valueOf()))return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,"0")}-${String(v.getDate()).padStart(2,"0")}`;const s=String(v||"");if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const m=s.match(/(\d{1,2})\D+(\d{1,2})\D+(\d{4})/);if(m)return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;const parsed=new Date(s);return Number.isNaN(parsed.valueOf())?today():`${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,"0")}-${String(parsed.getDate()).padStart(2,"0")}`};
const displayDate=v=>!v?"—":new Intl.DateTimeFormat(state.locale==="CZ"?"cs-CZ":"sk-SK").format(new Date(`${dateInput(v)}T12:00:00`));
const localKey=k=>`vystav-${state.session?.user?.id||"anonymous"}-${k}`;
const memoryCache=new Map();
function readLocal(key){
  const k=localKey(key);
  if(memoryCache.has(k))return memoryCache.get(k);
  try{const rows=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(rows)?rows:[]}catch{return []}
}
function writeLocal(key,value){
  const k=localKey(key);
  try{localStorage.setItem(k,JSON.stringify(value));memoryCache.delete(k);return true}
  catch{memoryCache.set(k,value);return false}
}
const outboxKey=()=>`vystav-outbox-${state.session?.user?.id||"anonymous"}`;
const mutationKey=op=>`${op.table}:${op.id}`;
const activeRemovals=new Set(),activePayments=new Set();
const ownerRecord=(table,id)=>localKey(table)+":"+id;
function readOutbox(){
  try{
    const rows=JSON.parse(localStorage.getItem(outboxKey())||"[]");
    if(Array.isArray(rows))return rows;
  }catch{}
  return [];
}
function writeOutbox(list){
  try{localStorage.setItem(outboxKey(),JSON.stringify(list));return true}
  catch{
    notify(financeText("Úložisko zariadenia je plné alebo nedostupné. Zmena sa neuložila.","Úložiště zařízení je plné nebo nedostupné. Změna se neuložila."),6000);
    return false;
  }
}
function queueMutation(operation){
  const queue=readOutbox(),index=queue.findIndex(item=>mutationKey(item)===mutationKey(operation));
  const previous=queue[index];
  const op={...operation,queued_at:Math.max(Date.now(),(previous?.queued_at||0)+1),revision:uuid()};
  if(!previous)queue.push(op);
  else if(op.kind==="delete")queue[index]=op;
  else if(previous.kind==="delete")return false;
  else queue[index]={...previous,...op,payload:{...previous.payload,...op.payload},items:op.items??previous.items,mode:previous.mode==="upsert"?"upsert":op.mode};
  if(!writeOutbox(queue))return false;
  updateNetworkState("pending");
  return true;
}
let flushOutbox;

const uuid=()=>crypto.randomUUID?.()||"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));
function notify(message,ms=3600){if(!toast)return;toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),ms)}
let scrollLockDepth=0,lockedScrollY=0,dialogHistoryActive=false;
function lockPageScroll(){scrollLockDepth+=1;if(scrollLockDepth>1)return;lockedScrollY=window.scrollY||0;document.body.style.top=`-${lockedScrollY}px`;document.body.classList.add("app-scroll-locked")}
function unlockPageScroll(){if(scrollLockDepth===0)return;scrollLockDepth=Math.max(0,scrollLockDepth-1);if(scrollLockDepth)return;document.body.classList.remove("app-scroll-locked");document.body.style.top="";window.scrollTo({top:lockedScrollY,behavior:"auto"})}
function setFormBusy(form,busy,label){if(!form||busy&&form.dataset.submitting==="true")return false;form.dataset.submitting=String(busy);form.setAttribute("aria-busy",String(busy));const submit=form.querySelector('[type="submit"]');if(submit){if(busy){submit.dataset.idleLabel=submit.textContent;submit.disabled=true;submit.textContent=label||(state.locale==="CZ"?"Ukládám…":"Ukladám…")}else{submit.disabled=false;submit.textContent=submit.dataset.idleLabel||submit.textContent;delete submit.dataset.idleLabel}}return true}
function setupDialogA11y(container,onClose){if(!container)return;enhanceMobileForms(container);container._dialogClose=onClose;if(container.dataset.dialogA11yBound)return;container.dataset.dialogA11yBound="true";container.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();container._dialogClose?.();return}if(event.key!=="Tab")return;const focusable=$$('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',container).filter(node=>!node.hidden&&node.offsetParent!==null);if(!focusable.length)return;const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}})}
function presentDialog(){if(!dialog)return;const wasOpen=dialog.classList.contains("open");if(!wasOpen)dialogTrigger=document.activeElement;dialog.classList.add("open");dialog.setAttribute("aria-hidden","false");if(!wasOpen){app.inert=true;lockPageScroll()}setupDialogA11y(dialog,()=>closeDialog());requestAnimationFrame(()=>{
    if(!dialog.classList.contains("open")||dialog.contains(document.activeElement))return;
    const field=window.matchMedia("(pointer:fine)").matches&&$("input:not([type=hidden]):not(:disabled)",dialog);
    ($("[autofocus]",dialog)||field||$(".close-button,button",dialog))?.focus({preventScroll:true});
  });if(location.protocol!=="file:"&&!dialogHistoryActive){history.pushState({...history.state,vystavOverlay:"dialog"},"");dialogHistoryActive=true}}
function syncMobileViewport(){const viewport=window.visualViewport,height=Math.round(viewport?.height||window.innerHeight),keyboardInset=Math.max(0,Math.round(window.innerHeight-height-(viewport?.offsetTop||0)));document.documentElement.style.setProperty("--app-viewport-height",`${height}px`);document.documentElement.style.setProperty("--keyboard-inset",`${keyboardInset}px`);document.documentElement.classList.toggle("keyboard-open",keyboardInset>120)}
function enhanceMobileForms(root=document){const autocomplete={email:"email",customer_email:"email",phone:"tel",website:"url",address:"street-address",city:"address-level2",zip:"postal-code",country:"country-name",company_name:"organization",full_name:"name",iban:"off"},controls=$$("input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled])",root);controls.forEach((control,index)=>{const name=control.name||"";if(!control.getAttribute("autocomplete")&&autocomplete[name])control.setAttribute("autocomplete",autocomplete[name]);if(!control.getAttribute("inputmode")){if(/email/.test(name))control.inputMode="email";else if(/phone/.test(name))control.inputMode="tel";else if(/price|amount|quantity/.test(name))control.inputMode="decimal";else if(/number|symbol|ico|dic|zip/.test(name))control.inputMode="numeric";else if(/website/.test(name))control.inputMode="url"}control.setAttribute("enterkeyhint",index===controls.length-1?"done":"next")});const formEventRoot=root===document?document.documentElement:root;if(formEventRoot.dataset.mobileFormsBound)return;formEventRoot.dataset.mobileFormsBound="true";root.addEventListener("focusin",event=>{if(!event.target.matches?.("input,select,textarea"))return;setTimeout(()=>event.target.scrollIntoView({block:"center",inline:"nearest",behavior:"smooth"}),220)})}
function renderAppLoading(){const page=$(".app .page");if(!page)return;app?.setAttribute("aria-busy","true");page.innerHTML='<section class="mobile-skeleton" role="status" aria-live="polite" aria-label="'+appLoadingLabel()+'"><span></span><span></span><div class="mobile-skeleton-grid"><i></i><i></i><i></i><i></i></div><b></b><b></b><b></b></section>'}
function appLoadingLabel(){return state.locale==="CZ"?"Na\u010d\u00edt\u00e1m pracovn\u00ed prostor":"Na\u010d\u00edtavam pracovn\u00fd priestor"}
function networkText(kind){
  const choices={
    offline:["Si offline. Zmeny zostanú v tomto zariadení do pripojenia.","Jsi offline. Změny zůstanou v tomto zařízení do připojení."],
    stale:["Údaje sa nepodarilo obnoviť. Vidíš poslednú uloženú verziu.","Údaje se nepodařilo obnovit. Vidíš poslední uloženou verzi."],
    syncing:["Synchronizujem zmeny…","Synchronizuji změny…"],
    pending:["Zmeny čakajú na synchronizáciu.","Změny čekají na synchronizaci."],
    online:["Zmeny sú synchronizované.","Změny jsou synchronizované."]
  };
  return (choices[kind]||choices.online)[state.locale==="CZ"?1:0];
}
function updateNetworkState(kind=navigator.onLine?"online":"offline"){
  if(!app)return;
  if(!navigator.onLine)kind="offline";
  else if(kind==="online")kind=readOutbox().length?"pending":state.staleData?"stale":"online";
  let banner=$("#networkStatus");
  if(!banner){
    $(".topbar",app).insertAdjacentHTML("afterend",'<div class="network-status" id="networkStatus" role="status" aria-live="polite" hidden></div>');
    banner=$("#networkStatus");
  }
  banner.dataset.state=kind;
  banner.textContent=networkText(kind);
  banner.hidden=kind==="online";
  if(kind==="pending"||kind==="stale"){
    const button=document.createElement("button");
    button.type="button";
    button.textContent=state.locale==="CZ"?"Zkusit znovu":"Skúsiť znova";
    button.onclick=async()=>{
      if(dialog.classList.contains("open"))return;
      if(kind==="pending")await flushOutbox();
      else location.reload();
    };
    banner.append(" ",button);
  }
}

function initMobileRuntime(){syncMobileViewport();enhanceMobileForms(document);updateNetworkState(navigator.onLine?"online":"offline");window.visualViewport?.addEventListener("resize",syncMobileViewport,{passive:true});window.visualViewport?.addEventListener("scroll",syncMobileViewport,{passive:true});window.addEventListener("orientationchange",()=>setTimeout(syncMobileViewport,120),{passive:true});window.addEventListener("online",()=>{updateNetworkState("syncing");flushOutbox()});window.addEventListener("offline",()=>updateNetworkState("offline"));window.addEventListener("pageshow",()=>{syncMobileViewport();if(navigator.onLine)flushOutbox()});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){syncMobileViewport();if(navigator.onLine)flushOutbox()}})}
function show(which){[landing,contact,auth,app,publicInvoice].forEach(x=>x?.classList.add("hidden"));which?.classList.remove("hidden");if(which===app)app.classList.add("is-visible")}let screenBeforeContact=landing;const isContactRoute=()=>/\/kontakt\/?$/.test(location.pathname);function currentScreen(){return [app,auth,landing].find(screen=>screen&&!screen.classList.contains("hidden"))||landing}function showContact(event){
  event?.preventDefault();
  if(isContactRoute())return;
  screenBeforeContact=currentScreen();
  if(location.protocol!=="file:")history.pushState({vystavRoute:"contact",returnTo:location.pathname+location.search+location.hash},"","/kontakt");
  show(contact);syncDocumentTitle();window.scrollTo(0,0);
}
function leaveContact(event,{fromPop=false}={}){
  event?.preventDefault();
  const target=screenBeforeContact===app&&state.session?app:screenBeforeContact===auth?auth:landing;
  if(!fromPop&&isContactRoute()&&history.state?.returnTo&&target!==landing){history.back();return}
  show(target);
  syncDocumentTitle();window.scrollTo(0,0);
}

let screenBeforePublicInvoice=landing;const invoiceRouteMatch=()=>location.pathname.match(/\/faktura\/([\w-]+)\/?$/);const isInvoiceRoute=()=>Boolean(invoiceRouteMatch());
async function showPublicInvoice(token,{fromPop=false}={}){screenBeforePublicInvoice=fromPop?screenBeforePublicInvoice:currentScreen();if(!fromPop&&location.protocol!=="file:")history.pushState({vystavRoute:"invoice"},"","/faktura/"+token);show(publicInvoice);window.scrollTo({top:0,behavior:"auto"});await renderPublicInvoice(token)}
function leavePublicInvoice({fromPop=false}={}){if(!fromPop&&location.protocol!=="file:"&&isInvoiceRoute())history.replaceState({vystavRoute:"home"},"","/");const target=screenBeforePublicInvoice===app&&state.session?app:screenBeforePublicInvoice===auth?auth:landing;show(target);document.title="Načas | Faktúry pre malé firmy";window.scrollTo({top:0,behavior:"auto"})}
function syncRoute(){const invoiceMatch=invoiceRouteMatch();if(isContactRoute()){show(contact);document.title=(supportCopy[state.locale]||supportCopy.SK).contactPageTitle;window.scrollTo({top:0,behavior:"auto"})}else if(invoiceMatch){showPublicInvoice(invoiceMatch[1],{fromPop:true})}else if(contact&&!contact.classList.contains("hidden"))leaveContact(null,{fromPop:true});else if(publicInvoice&&!publicInvoice.classList.contains("hidden"))leavePublicInvoice({fromPop:true})}
const uiCopy={SK:{feature:"Ako to funguje",login:"Prihl\u00e1senie",register:"Registr\u00e1cia",start:"Za\u010da\u0165",tryFree:"Vysk\u00fa\u0161a\u0165 zdarma",loginCta:"Prihl\u00e1si\u0165 sa",note:"Bez karty \u00b7 pripraven\u00e9 za 2 min\u00faty",eyebrow:"Jednoduch\u00e1 faktur\u00e1cia pre mal\u00e9 firmy",heroTitle:"Fakt\u00fary bez zbyto\u010dn\u00e9ho papierovania.",heroCopy:"Vytvor fakt\u00faru, pridaj QR platbu a odo\u0161li ju klientovi. V\u0161etko preh\u013eadne na jednom mieste \u2014 bez \u00fa\u010dtovn\u00edckeho chaosu.",authTitle:"Vitaj sp\u00e4\u0165",authDescription:"Prihl\u00e1s sa do svojho pracovn\u00e9ho priestoru.",authRegisterTitle:"Vytvor si \u00fa\u010det",authRegisterDescription:"Za\u010dni vystavova\u0165 fakt\u00fary bez zbyto\u010dnej administrat\u00edvy.",loginSubmit:"Prihl\u00e1si\u0165 sa",registerSubmit:"Vytvori\u0165 \u00fa\u010det",google:"Pokra\u010dova\u0165 s Google",back:"\u2190 Sp\u00e4\u0165 na \u00favod",footer:"Jednoduch\u0161ia administrat\u00edva pre ka\u017ed\u00fd de\u0148"},CZ:{feature:"Jak to funguje",login:"P\u0159ihl\u00e1\u0161en\u00ed",register:"Registrace",start:"Za\u010d\u00edt",tryFree:"Vyzkou\u0161et zdarma",loginCta:"P\u0159ihl\u00e1sit se",note:"Bez karty \u00b7 p\u0159ipraveno za 2 minuty",eyebrow:"Jednoduch\u00e1 fakturace pro mal\u00e9 firmy",heroTitle:"Faktury bez zbyte\u010dn\u00e9ho pap\u00edrov\u00e1n\u00ed.",heroCopy:"Vytvo\u0159 fakturu, p\u0159idej QR platbu a ode\u0161li ji klientovi. V\u0161e p\u0159ehledn\u011b na jednom m\u00edst\u011b \u2014 bez \u00fa\u010detn\u00edho chaosu.",authTitle:"V\u00edtej zp\u011bt",authDescription:"P\u0159ihlas se do sv\u00e9ho pracovn\u00edho prostoru.",authRegisterTitle:"Vytvo\u0159 si \u00fa\u010det",authRegisterDescription:"Za\u010dni vystavovat faktury bez zbyte\u010dn\u00e9 administrativy.",loginSubmit:"P\u0159ihl\u00e1sit se",registerSubmit:"Vytvo\u0159it \u00fa\u010det",google:"Pokra\u010dovat s Google",back:"\u2190 Zp\u011bt na \u00favod",footer:"Jednodu\u0161\u0161\u00ed administrativa pro ka\u017ed\u00fd den"}};
const landingCopy={SK:{heroTitle:"Vystav. Pošli. Maj zaplatené.",heroCopy:"Vystavíš profesionálny doklad, pridáš bankový QR kód a odošleš ho klientovi. V slovenčine alebo češtine.",note:"Pre živnostníkov a malé firmy v Česku a na Slovensku.",humanLabel:"Pre ľudí, ktorí podnikajú.",humanTitle:"Faktúry majú podporiť prácu. Nie ju brzdiť.",humanCopy:"Klienti, položky, QR platba aj PDF zostávajú pripravené na jednom mieste, keď ich potrebuješ.",floatInvoice:"Ateliér Lipa s.r.o.",floatStatus:"QR platba pripravená",navProduct:"Produkt",navWorkflow:"Ako to funguje",navCapabilities:"Funkcie",demoLabel:"Náhľad aplikácie",demoOverview:"Prehľad",demoInvoice:"Faktúra",demoPayment:"QR platba",overviewTitle:"Prehľad",newInvoiceDemo:"Nová faktúra",monthIncome:"Príjmy tento mesiac",waitingPayment:"Čaká na úhradu",paidDemo:"Uhradené",waitingShort:"Čaká na úhradu",sentDemo:"Odoslané",invoiceDemoTitle:"Faktúra 20260024",fictionalData:"Ukážkové údaje, bez uloženia",totalDemo:"Celkom",customerDemo:"Odberateľ",dueDemo:"Splatnosť",serviceDemo:"Brand konzultácia",showQrDemo:"Zobraziť QR platbu",paymentReady:"Platba je pripravená.",scanCopy:"Klient naskenuje kód v bankovej aplikácii. Číslo účtu, suma aj variabilný symbol sa vyplnia automaticky.",amountDemo:"Suma",variableDemo:"Variabilný symbol",demoCaption:"Ukážka používa fiktívne údaje. Po registrácii pracuješ so svojimi klientmi a faktúrami.",cloudData:"Dáta v cloude",workflowTitle:"Od údajov k platbe, bez obchádzok.",workflowIntro:"Načas nerobí účtovníctvo zložitejšie. Vedie ťa iba cez kroky, ktoré potrebuješ dokončiť.",stepOneTitle:"Vyber klienta a položky.",stepOneCopy:"Uložené kontakty a služby doplníš bez opakovaného prepisovania.",stepTwoTitle:"Skontroluj doklad.",stepTwoCopy:"DPH, splatnosť, variabilný symbol, logo aj pečiatka zostanú na jednom náhľade.",brandAssets:"Logo a pečiatka",stepThreeTitle:"Pošli a sleduj úhradu.",stepThreeCopy:"Klient dostane faktúru s QR platbou a ty vidíš jej stav v prehľade.",statusDemo:"Stav úhrady",capabilitiesTitle:"Od údajov k úhrade. Bez odbočiek.",capabilitiesIntro:"Klienti, položky, doklady aj platby zostanú v jednom pokojnom pracovnom priestore.",featureClients:"Klienti a položky",featureClientsCopy:"Uložené firemné údaje, kontakty, služby a ceny pripravené pre ďalší doklad.",featureInvoice:"Kompletná faktúra",featureInvoiceCopy:"DPH, meny, IBAN, variabilný symbol, logo firmy, pečiatka a profesionálny PDF výstup.",featureControl:"Prehľad a export",featureControlCopy:"Stavy úhrad, vyhľadávanie, štatistiky a export do CSV alebo Excelu.",featureCloud:"Účet a cloud",featureCloudCopy:"Prihlásenie e-mailom alebo cez Google a bezpečné dáta dostupné medzi zariadeniami.",closingTitle:"Prvá faktúra môže byť hotová dnes.",closingCopy:"Vytvor si účet, doplň firemné údaje a Načas ťa prevedie zvyškom.",startFree:"Vystaviť prvú faktúru",footerStatement:"Menej času vo formulároch. Viac pokoja v platbách."},CZ:{heroTitle:"Vystav. Pošli. Měj zaplaceno.",heroCopy:"Vystavíš profesionální doklad, přidáš bankovní QR kód a odešleš ho klientovi. V češtině nebo slovenštině.",note:"Pro živnostníky a malé firmy v Česku a na Slovensku.",humanLabel:"Pro lidi, kteří podnikají.",humanTitle:"Faktury mají podporovat práci. Ne ji brzdit.",humanCopy:"Klienti, položky, QR platba i PDF zůstávají připravené na jednom místě, když je potřebuješ.",floatInvoice:"Ateliér Lipa s.r.o.",floatStatus:"QR platba připravena",navProduct:"Produkt",navWorkflow:"Jak to funguje",navCapabilities:"Funkce",demoLabel:"Náhled aplikace",demoOverview:"Přehled",demoInvoice:"Faktura",demoPayment:"QR platba",overviewTitle:"Přehled",newInvoiceDemo:"Nová faktura",monthIncome:"Příjmy tento měsíc",waitingPayment:"Čeká na úhradu",paidDemo:"Uhrazeno",waitingShort:"Čeká na úhradu",sentDemo:"Odesláno",invoiceDemoTitle:"Faktura 20260024",fictionalData:"Ukázkové údaje, bez uložení",totalDemo:"Celkem",customerDemo:"Odběratel",dueDemo:"Splatnost",serviceDemo:"Konzultace značky",showQrDemo:"Zobrazit QR platbu",paymentReady:"Platba je připravená.",scanCopy:"Klient naskenuje kód v bankovní aplikaci. Číslo účtu, částka i variabilní symbol se vyplní automaticky.",amountDemo:"Částka",variableDemo:"Variabilní symbol",demoCaption:"Ukázka používá fiktivní údaje. Po registraci pracuješ se svými klienty a fakturami.",cloudData:"Data v cloudu",workflowTitle:"Od údajů k platbě, bez oklik.",workflowIntro:"Načas nedělá fakturaci složitější. Vede tě jen přes kroky, které potřebuješ dokončit.",stepOneTitle:"Vyber klienta a položky.",stepOneCopy:"Uložené kontakty a služby doplníš bez opakovaného přepisování.",stepTwoTitle:"Zkontroluj doklad.",stepTwoCopy:"DPH, splatnost, variabilní symbol, logo i razítko zůstanou v jednom náhledu.",brandAssets:"Logo a razítko",stepThreeTitle:"Odešli a sleduj úhradu.",stepThreeCopy:"Klient dostane fakturu s QR platbou a ty vidíš její stav v přehledu.",statusDemo:"Stav úhrady",capabilitiesTitle:"Od údajů k úhradě. Bez oklik.",capabilitiesIntro:"Klienti, položky, doklady i platby zůstanou v jednom klidném pracovním prostoru.",featureClients:"Klienti a položky",featureClientsCopy:"Uložené firemní údaje, kontakty, služby a ceny připravené pro další doklad.",featureInvoice:"Kompletní faktura",featureInvoiceCopy:"DPH, měny, IBAN, variabilní symbol, logo firmy, razítko a profesionální PDF výstup.",featureControl:"Přehled a export",featureControlCopy:"Stavy úhrad, vyhledávání, statistiky a export do CSV nebo Excelu.",featureCloud:"Účet a cloud",featureCloudCopy:"Přihlášení e-mailem nebo přes Google a bezpečná data dostupná mezi zařízeními.",closingTitle:"První faktura může být hotová dnes.",closingCopy:"Vytvoř si účet, doplň firemní údaje a Načas tě provede zbytkem.",startFree:"Vystavit první fakturu",footerStatement:"Méně času ve formulářích. Více klidu v platbách."}};
Object.assign(uiCopy.SK,landingCopy.SK);Object.assign(uiCopy.CZ,landingCopy.CZ);function applyLocale(){const c=uiCopy[state.locale]||uiCopy.SK;syncSupportCopy();$$('[data-copy]').forEach(el=>{const value=c[el.dataset.copy];if(value)el.textContent=value});document.documentElement.lang=state.locale==="CZ"?"cs":"sk";$$('[data-language]').forEach(button=>{const active=button.dataset.language===state.locale;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});const set=(selector,value)=>{const el=$(selector);if(el)el.textContent=value};set('[data-scroll=features]',c.feature);$$('[data-auth="login"]').forEach(button=>button.textContent=c.loginCta);$$('[data-auth="register"]').forEach(button=>button.textContent=button.closest(".nav-actions,.v4-actions")?c.start:(button.dataset.copy?c[button.dataset.copy]:c.tryFree));set('.hero-copy h1',c.heroTitle);const heroLead=$('.hero-copy .v3-lede')||$('.hero-copy .v2-lede')||$('.hero-copy p');if(heroLead)heroLead.textContent=c.heroCopy;set('.hero-actions [data-auth="register"]',c.tryFree);set('.hero-actions [data-auth="login"]',c.loginCta);set('.auth-tabs [data-auth-tab="login"]',c.login);set('.auth-tabs [data-auth-tab="register"]',c.register);set('#googleAuthLabel',c.google);set('.auth-divider span',state.locale==="CZ"?"nebo":"alebo");set('#forgotPassword',state.locale==="CZ"?"Zapomenut\u00e9 heslo?":"Zabudnut\u00e9 heslo?");set('[data-back]',c.back);const regionLabels=state.locale==="CZ"?{nav:"Hlavn\u00ed navigace",preview:"Interaktivn\u00ed n\u00e1hled aplikace",tabs:"Uk\u00e1zka produktu",features:"Dostupn\u00e9 funkce",cookies:"Informace o cookies"}:{nav:"Hlavn\u00e1 navig\u00e1cia",preview:"Interakt\u00edvny n\u00e1h\u013ead aplik\u00e1cie",tabs:"Uk\u00e1\u017eka produktu",features:"Dostupn\u00e9 funkcie",cookies:"Inform\u00e1cie o cookies"};$$('nav[aria-label]').forEach(el=>el.setAttribute("aria-label",regionLabels.nav));$('.v6-hero-demo')?.setAttribute("aria-label",regionLabels.preview);$('.v6-demo-tabs')?.setAttribute("aria-label",regionLabels.tabs);$('.v6-trust')?.setAttribute("aria-label",regionLabels.features);$('#cookieNotice')?.setAttribute("aria-label",regionLabels.cookies);const notification=$('[data-notification]');if(notification){const label=state.locale==="CZ"?"Upozornění":"Notifikácie";notification.setAttribute("aria-label",label);notification.setAttribute("title",label)}setMode($('.auth-tabs [data-auth-tab].active')?.dataset.authTab||'login');localizeDom()}function setMode(mode){const c=uiCopy[state.locale]||uiCopy.SK;const register=mode==="register";$("#authTitle").textContent=register?c.authRegisterTitle:c.authTitle;$("#authDescription").textContent=register?c.authRegisterDescription:c.authDescription;$("#authSubmit").textContent=register?c.registerSubmit:c.loginSubmit;$("#authForm").dataset.mode=mode;const password=$("#authForm [name=password]");if(password)password.autocomplete=register?"new-password":"current-password";const reset=$("#forgotPassword");if(reset)reset.hidden=register;$$('.auth-tabs [data-auth-tab]').forEach(x=>x.classList.toggle('active',x.dataset.authTab===mode))}
async function query(table){const local=readLocal(table);if(!state.session||!supabaseClient)return local;try{const {data,error}=await supabaseClient.from(table).select("*").order("created_at",{ascending:false});if(error)throw error;const remote=data||[];if(table==="profiles")return remote;const key=item=>table==="invoice_items"?[item.invoice_id,item.description,item.quantity,item.unit,item.unit_price,item.total].join("|"):String(item.id),merged=new Map(local.map(item=>[key(item),item]));remote.forEach(item=>merged.set(key(item),{...merged.get(key(item)),...item}));const list=[...merged.values()].sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));writeLocal(table,list);return list}catch(error){console.error(`query ${table}`,error);updateNetworkState(navigator.onLine?"pending":"offline");return local}}
function upsertLocal(table,item){const list=readLocal(table).filter(x=>String(x.id)!==String(item.id));list.unshift(item);writeLocal(table,list);return item}
function removeLocal(table,id){writeLocal(table,readLocal(table).filter(x=>String(x.id)!==String(id)))}
async function saveInvoiceRemoteAtomic(id,payload,items){if(!state.session||!supabaseClient)throw new Error("Authentication required");const rpc=await supabaseClient.rpc("save_invoice_with_items",{p_id:id,p_invoice:payload,p_items:items||[]});if(rpc.error)throw rpc.error;return rpc.data}async function saveRemote(table,payload,id){if(!state.session||!supabaseClient)return null;const result=id?await supabaseClient.from(table).update(payload).eq("id",id).select().single():await supabaseClient.from(table).insert({...payload,user_id:state.session.user.id}).select().single();if(result.error)throw result.error;return result.data}
function isRetryableSyncError(error){const status=Number(error?.status||error?.statusCode||0),message=String(error?.message||error||"");return !navigator.onLine||status===408||status===429||status>=500||message==="offline"||/AbortError|TimeoutError|Network timeout|Failed to fetch|Load failed|NetworkError/i.test(String(error?.name||"")+" "+message)}function schemaNotice(error){if(!navigator.onLine)return networkText("pending");if(/AbortError|TimeoutError|Network timeout|Failed to fetch/i.test(String(error?.name||"")+" "+String(error?.message||error)))return state.locale==="CZ"?"P\u0159ipojen\u00ed je pomal\u00e9. Zm\u011bna je ulo\u017een\u00e1 a synchronizuje se pozd\u011bji.":"Pripojenie je pomal\u00e9. Zmena je ulo\u017een\u00e1 a zosynchronizuje sa nesk\u00f4r.";if(/column|schema cache|does not exist/i.test(String(error?.message||error)))return state.locale==="CZ"?"Datab\u00e1ze pot\u0159ebuje aktualizaci. Spus\u0165 nejnov\u011bj\u0161\u00ed SQL migraci ze slo\u017eky supabase/migrations.":"Datab\u00e1za potrebuje aktualiz\u00e1ciu. Spusti najnov\u0161iu SQL migr\u00e1ciu z prie\u010dinka supabase/migrations.";return t("error")}const profileData=()=>state.profile||{};
function nextNumber(){
  const year=String(new Date().getFullYear());
  // Manual references and other years must not push the sequence out of range.
  let highest=0;
  for(const inv of state.invoices){
    const value=String(inv.number||"").trim();
    if(value.startsWith(year) && /^\d{8,10}$/.test(value))highest=Math.max(highest,Number(value.slice(4)));
  }
  return year+String(highest+1).padStart(4,"0");
}
function mod97(value){let remainder=0;for(let i=0;i<value.length;i+=7)remainder=Number(String(remainder)+value.slice(i,i+7))%97;return remainder}
function ibanChecksumValid(value){const iban=String(value||"").replace(/\s/g,"").toUpperCase();if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban))return false;const rearranged=iban.slice(4)+iban.slice(0,4),digits=[...rearranged].map(char=>/[A-Z]/.test(char)?String(char.charCodeAt(0)-55):char).join("");return mod97(digits)===1}
function ibanFromBban(country,bban){const letters=[...country].map(char=>String(char.charCodeAt(0)-55)).join(""),check=String(98-mod97(bban+letters+"00")).padStart(2,"0");return country+check+bban}
function countryCode(value,fallback=""){const normalized=String(value||"").trim().toUpperCase();if(/^(CZ|ČES|CES|CZECH)/.test(normalized))return "CZ";if(/^(SK|SLOVAK|SLOVENSK)/.test(normalized))return "SK";return /^(CZ|SK)$/.test(fallback)?fallback:""}
function defaultAccountCountry(currency=""){return countryCode(profileData().country)||countryCode(currency==="CZK"?"CZ":currency==="EUR"?"SK":"")||countryCode(state.locale)||"SK"}
function unpackAccount(value,fallbackCountry=""){const source=String(value||"").trim(),tagged=source.match(/^(CZ|SK)\|(.+)$/i),input=(tagged?.[2]||source).trim(),compact=input.replace(/\s/g,"").toUpperCase(),country=countryCode(tagged?.[1])||countryCode(compact.slice(0,2))||countryCode(fallbackCountry)||defaultAccountCountry();return {input,compact,country}}
function displayAccount(value){return unpackAccount(value).input}
function domesticAccount(value){const raw=String(value||"").replace(/\s/g,""),match=raw.match(/^(?:(\d{1,6})-)?(\d{1,10})\/(\d{4})$/);if(!match)return null;const prefix=(match[1]||"").padStart(6,"0"),account=match[2].padStart(10,"0"),bank=match[3],display=(match[1]?String(Number(match[1]))+"-":"")+String(Number(match[2]))+"/"+bank;return {prefix,account,bank,display}}
function domesticAccountChecksumValid(parts){if(!parts)return false;const checksum=(digits,weights)=>[...digits].reduce((sum,digit,index)=>sum+Number(digit)*weights[index],0)%11===0;return checksum(parts.prefix,[10,5,8,4,2,1])&&checksum(parts.account,[6,3,7,9,10,5,8,4,2,1])}
function paymentIban(value,country=""){const account=unpackAccount(value,country),raw=account.compact;if(/^(CZ|SK)/.test(raw))return ibanChecksumValid(raw)?raw:"";const domestic=domesticAccount(account.input);if(!domestic||!domesticAccountChecksumValid(domestic)||!/^(CZ|SK)$/.test(account.country))return "";return ibanFromBban(account.country,domestic.bank+domestic.prefix+domestic.account)}
function storeAccount(value,country=""){const account=unpackAccount(value,country),iban=paymentIban(account.input,account.country);if(iban&&/^(CZ|SK)/.test(account.compact))return iban;const domestic=domesticAccount(account.input);return domestic&&domesticAccountChecksumValid(domestic)?account.country+"|"+domestic.display:account.input}
function invoicePaymentSymbol(inv){
  const explicit=String(inv.variable_symbol??"").trim();
  if(explicit)return explicit;
  const number=String(inv.number??"").trim();
  return /^\d{1,10}$/.test(number)?number:"";
}
function paymentMeta(inv,p=profileData()){const stored=inv.iban||p.iban||"",country=unpackAccount(stored,countryCode(p.country)||countryCode(inv.currency==="CZK"?"CZ":"SK")).country,iban=paymentIban(stored,country),currency=inv.currency||(country==="CZ"?"CZK":"EUR"),amount=Number(inv.amount),format=country==="CZ"?"spayd":"pay";if(!iban)return {ok:false,code:"account",country,currency,format,iban:""};if(!Number.isFinite(amount)||amount<=0||amount>9999999.99)return {ok:false,code:"amount",country,currency,format,iban};if(country==="CZ"&&currency!=="CZK")return {ok:false,code:"currency-cz",country,currency,format,iban};if(country==="SK"&&currency!=="EUR")return {ok:false,code:"currency-sk",country,currency,format,iban};if(!/^\d{0,10}$/.test(invoicePaymentSymbol(inv)))return {ok:false,code:"variable-symbol",country,currency,format,iban};return {ok:true,code:"",country,currency,format,iban}}
function qrIssueText(code){const cz=state.locale==="CZ";return {"variable-symbol":cz?"Variabilní symbol musí mít 1 až 10 číslic.":"Variabilný symbol musí mať 1 až 10 číslic.",account:cz?"Zadej platný IBAN nebo domácí číslo účtu včetně kódu banky.":"Zadaj platný IBAN alebo domáce číslo účtu vrátane kódu banky.",amount:cz?"Pro QR platbu zadej částku od 0,01 do 9 999 999,99.":"Pre QR platbu zadaj sumu od 0,01 do 9 999 999,99.","currency-cz":cz?"Pro českou QR Platbu použij účet CZ a měnu CZK.":"Pre českú QR Platbu použi účet CZ a menu CZK.","currency-sk":cz?"Pro PAY by square použij účet SK a měnu EUR.":"Pre PAY by square použi účet SK a menu EUR.",encoder:cz?"Modul PAY by square se nenačetl. Obnov stránku a zkus to znovu.":"Modul PAY by square sa nenačítal. Obnov stránku a skús to znova.",encode:cz?"Platební QR se nepodařilo bezpečně vytvořit. Zkontroluj údaje.":"Platobný QR sa nepodarilo bezpečne vytvoriť. Skontroluj údaje."}[code]||(cz?"Zkontroluj platební údaje.":"Skontroluj platobné údaje.")}
let qrLastIssue="";
function spdPayload(inv,meta=paymentMeta(inv)){
  if(!meta.ok||meta.format!=="spayd")return "";
  const vs=invoicePaymentSymbol(inv);
  return ["SPD","1.0","ACC:"+meta.iban,"AM:"+Number(inv.amount).toFixed(2),"CC:CZK",vs&&"X-VS:"+vs].filter(Boolean).join("*");
}
const bySquareReady=typeof window!=="undefined"?new Promise(resolve=>{if(window.bySquare)return resolve(window.bySquare);const done=()=>resolve(window.bySquare||null);window.addEventListener("bysquare-ready",done,{once:true});setTimeout(done,1800)}):Promise.resolve(null);
async function qrPayload(inv,p=profileData()){qrLastIssue="";const meta=paymentMeta(inv,p);if(!meta.ok){qrLastIssue=meta.code;return ""}if(meta.format==="spayd")return spdPayload(inv,meta);const encoder=window.bySquare||await bySquareReady;if(!encoder?.encode){qrLastIssue="encoder";return ""}try{const type=encoder.PaymentOptions?.PaymentOrder||"paymentorder",payload=encoder.encode({payments:[{type,amount:Number(inv.amount),currencyCode:encoder.CurrencyCode?.EUR||"EUR",paymentDueDate:inv.due_on?dateInput(inv.due_on).replaceAll("-",""):undefined,variableSymbol:invoicePaymentSymbol(inv),paymentNote:String(inv.note||inv.number||"Platba").slice(0,140),beneficiary:{name:p.company_name||"Príjemca"},bankAccounts:[{iban:meta.iban}]}]});if(!payload)throw new Error("Empty PAY by square payload");return payload}catch(error){qrLastIssue="encode";console.error("PAY by square",error);return ""}}
async function qrMatrix(inv,p=profileData()){const payload=await qrPayload(inv,p);if(!payload||!window.qrcode)return null;try{const model=window.qrcode(0,"M");model.addData(payload);model.make();return model}catch(error){qrLastIssue="encode";console.error("qr matrix",error);return null}}
async function qrData(inv,p=profileData()){const model=await qrMatrix(inv,p);if(model)try{const svg=model.createSvgTag({cellSize:6,margin:24,scalable:true,alt:"QR platba",title:paymentMeta(inv,p).format==="pay"?"PAY by square":"QR Platba"});return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg.replace("<svg ","<svg shape-rendering=\"crispEdges\" "))}catch(error){console.error("qr image",error)}const payload=await qrPayload(inv,p);if(!payload||!window.QRCode?.toDataURL)return null;try{return await new Promise((resolve,reject)=>window.QRCode.toDataURL(payload,{width:360,margin:4,errorCorrectionLevel:"M",color:{dark:"#000000",light:"#ffffff"}},(e,url)=>e?reject(e):resolve(url)))}catch(error){qrLastIssue="encode";console.error("qr",error);return null}}
function lineValue(item={},currency){return `<div class="line-row" data-line><label class="line-cell line-cell-description"><span>Popis</span><input name="description" list="itemOptions" value="${esc(item.description||"")}" placeholder="Popis služby alebo produktu" autocomplete="off" required></label><label class="line-cell"><span>Množstvo</span><input type="text" name="quantity" inputmode="decimal" maxlength="16" value="${esc(item.quantity??1)}" aria-label="Množstvo" required></label><label class="line-cell"><span>Jednotka</span><input name="unit" value="${esc(item.unit||"ks")}" aria-label="Jednotka" required></label><label class="line-cell line-cell-price"><span>Jednotková cena</span><input type="text" name="unit_price" inputmode="decimal" maxlength="18" value="${esc(item.unit_price??0)}" aria-label="Jednotková cena" required></label><strong class="line-total">${money(item.total??0,currency)}</strong><button type="button" class="line-remove" aria-label="Odstrániť položku">×</button></div>`}
function invoiceFormMarkup(inv,items){const edit=Boolean(inv?.id),defVat=inv&&inv.vat_rate!=null&&inv.vat_rate!==""?Number(inv.vat_rate):(profileData().ic_dph?(defaultAccountCountry()==="CZ"?21:23):0),storedAccount=inv?.iban||profileData().iban||"",accountCountry=unpackAccount(storedAccount,defaultAccountCountry()).country,currency=inv?.currency||(accountCountry==="CZ"?"CZK":"EUR"),rows=items?.length?items:[{}],accountValue=displayAccount(storedAccount),needsPayment=!accountValue;return `<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle"><header class="dialog-head"><div><h2 id="dialogTitle">${edit?"Upraviť faktúru":"Vytvoriť faktúru"}</h2><p>Vyplň údaje raz. Súčet, DPH a QR platba sa dopočítajú automaticky.</p></div><button class="close-button" type="button" id="closeDialog" aria-label="Zavrieť">×</button></header><form id="invoiceForm" data-series="${esc(inv?.recurrence_id||"")}" data-edit-id="${esc(inv?.id||"")}" data-status="${esc(edit?inv.status||"waiting":"waiting")}"><div class="form-body"><div class="form-grid"><div class="field"><label>Odberateľ<input name="customer" list="clientOptions" value="${esc(inv?.customer||"")}" autocomplete="off" required><input type="hidden" name="client_id" value="${esc(inv?.client_id||"")}"></label><datalist id="clientOptions">${state.clients.map(c=>`<option value="${esc(c.name)}">`).join("")}</datalist></div><div class="field"><label>E-mail odberateľa<input type="email" name="customer_email" value="${esc(inv?.customer_email||"")}" placeholder="klient@firma.sk"></label></div><div class="field"><label>Dátum splatnosti<input type="date" name="due" value="${dateInput(inv?.due_on||new Date(Date.now()+14*86400000))}" required></label></div><div class="field"><label>DPH<select name="vat_rate"><option value="0" ${defVat===0?"selected":""}>Bez DPH · 0 %</option>${Number.isFinite(defVat)&&![0,23,19,5,21,12].includes(defVat)?`<option value="${defVat}" selected>${defVat} %</option>`:""}<optgroup label="Slovensko">${[23,19,5].map(r=>`<option value="${r}" ${defVat===r?"selected":""}>${r} %</option>`).join("")}</optgroup><optgroup label="Česko">${[21,12].map(r=>`<option value="${r}" ${defVat===r?"selected":""}>${r} %</option>`).join("")}</optgroup></select></label></div><div class="field full"><div class="line-group" role="group" aria-labelledby="lineLabel"><span id="lineLabel">Položky faktúry</span><div class="line-items"><div class="line-head"><span>Popis</span><span>Množstvo</span><span>Jednotka</span><span>Jednotková cena</span><span>Spolu</span><span></span></div><div id="lineRows">${rows.map(x=>lineValue(x,currency)).join("")}</div><datalist id="itemOptions">${state.items.map(x=>`<option value="${esc(x.name)}">`).join("")}</datalist><button type="button" class="text-button" id="addLine">Pridať položku</button></div></div></div><details class="form-more field full"${needsPayment?" open":""}><summary><span>Platba a ďalšie údaje</span><small>Číslo, účet, QR a poznámka</small></summary><div class="form-grid form-more-grid"><div class="field"><label>Číslo faktúry<input name="number" value="${esc(inv?.number||nextNumber())}" required></label></div><div class="field"><label>Variabilný symbol<input name="variable_symbol" inputmode="numeric" pattern="[0-9]{1,10}" maxlength="10" value="${esc(inv?.variable_symbol||(/^\d{1,10}$/.test(inv?.number||"")?inv.number:inv?"":nextNumber()))}"></label></div><div class="field"><label>Dátum vystavenia<input type="date" name="issued" value="${dateInput(inv?.issued_on||today())}" required></label></div><div class="field"><label>${state.locale==="CZ"?"Datum zdan. plnění":"Dátum dodania"}<input type="date" name="delivered" value="${dateInput(inv?.delivered_on||inv?.issued_on||today())}"></label></div><div class="field account-field"><label>Bankový účet<input name="iban" value="${esc(accountValue)}" placeholder="${accountCountry==="CZ"?"123456789/0100 · CZ…":"123456789/1100 · SK…"}" aria-describedby="accountHint" required></label><small id="accountHint" class="account-hint" aria-live="polite"></small></div><div class="field"><label>Krajina účtu<select name="account_country"><option value="CZ" ${accountCountry==="CZ"?"selected":""}>Česko</option><option value="SK" ${accountCountry==="SK"?"selected":""}>Slovensko</option></select></label></div><div class="field"><label>Mena<select name="currency"><option value="EUR" ${currency==="EUR"?"selected":""}>EUR (€)</option><option value="CZK" ${currency==="CZK"?"selected":""}>CZK (Kč)</option></select></label></div><div class="field"><label>QR platba<select name="qr_enabled"><option value="true" ${inv?.qr_enabled!==false?"selected":""}>Zobraziť QR kód</option><option value="false" ${inv?.qr_enabled===false?"selected":""}>Bez QR kódu</option></select></label></div><div class="field"><label class="field-checkbox"><input type="checkbox" name="is_recurring" ${inv?.is_recurring?"checked":""}> <span>${state.locale==="CZ"?"Připomenout vystavení za měsíc":"Pripomenúť vystavenie o mesiac"}</span></label></div><div class="field full"><label>Poznámka<input name="note" value="${esc(inv?.note||"")}" placeholder="Ďakujeme za spoluprácu."></label></div></div></details></div><aside class="invoice-totals" aria-live="polite"><div><span>Medzisúčet</span><strong id="subtotalValue">${money(inv?.subtotal||0,currency)}</strong></div><div><span>DPH</span><strong id="vatValue">${money(inv?.vat_amount||0,currency)}</strong></div><div class="total"><span>Celkom</span><strong id="totalValue">${money(inv?.amount||0,currency)}</strong></div></aside></div><footer class="dialog-foot"><button class="btn btn-light" type="button" id="cancelDialog">Zrušiť</button><button class="btn btn-primary" type="submit">${edit?"Uložiť zmeny":"Uložiť faktúru"}</button></footer></form></section>`}
function invoiceCalculation(form){
  const read=(row,key)=>$(`[name="${key}"]`,row).value.trim();
  const lines=$$("[data-line]",form).map(row=>({
    description:read(row,"description"),quantity:read(row,"quantity")||"0",
    unit:read(row,"unit")||"ks",unit_price:read(row,"unit_price")||"0"
  }));
  return window.VystavFinance.calculateInvoice(lines,form.elements.vat_rate.value);
}
function readInvoiceForm(form){
  const f=form.elements, calculation=invoiceCalculation(form);
  const items=calculation.lines.map(({totalMinor,...line})=>({...line,quantity:num(line.quantity),unit_price:num(line.unit_price)}));
  return {number:f.number.value.trim(),customer:f.customer.value.trim(),customer_email:f.customer_email.value.trim(),
    client_id:f.client_id?.value||null,issued_on:dateInput(f.issued.value),
    delivered_on:dateInput(f.delivered?.value||f.issued.value),due_on:dateInput(f.due.value),
    variable_symbol:f.variable_symbol.value.trim(),currency:f.currency.value,vat_rate:num(f.vat_rate.value),
    subtotal:calculation.subtotal,vat_amount:calculation.vat,amount:calculation.total,
    iban:storeAccount(f.iban.value,f.account_country.value),note:f.note.value.trim(),
    qr_enabled:f.qr_enabled.value==="true",is_recurring:Boolean(f.is_recurring?.checked),
    status:form.dataset.status||"waiting",items};
}
function recalcForm(form){
  const currency=form.elements.currency.value, result=invoiceCalculation(form);
  const rows=$$("[data-line]",form);
  rows.forEach((row,i)=>{
    $(".line-total",row).textContent=money(result.lines[i].total,currency);
    const remove=$(".line-remove",row);
    remove.disabled=rows.length===1;
    remove.setAttribute("aria-label",financeText("Odstrániť položku ","Odstranit položku ")+(i+1));
  });
  for(const [id,value] of Object.entries({subtotalValue:result.subtotal,vatValue:result.vat,totalValue:result.total})){
    const el=$("#"+id,form);
    if(el)el.textContent=money(value,currency);
  }
}
// A catalogue price is in the company's domestic currency. Never copy the
// same number under another currency symbol without an explicit decision.
function setCatalogPrice(form,row,item){
  const field=$('[name="unit_price"]',row);
  const from=item.currency||domesticCurrency(),to=form.elements.currency.value;
  $(".catalog-quote",row)?.remove();
  field.placeholder="";
  if(from===to||!Number(item.price)){field.value=item.price??0;return}
  field.value="";field.placeholder=financeText("Cena v ","Cena v ")+to;
  const quote=document.createElement("div");
  quote.className="catalog-quote";
  quote.textContent=financeText("V cenníku ","V ceníku ")+money(item.price,from);
  row.appendChild(quote);
  loadEuroRate().then(rate=>{
    if(!quote.isConnected||form.elements.currency.value!==to)return;
    if(!rate){
      quote.append(financeText(". Kurz nie je dostupný. Zadaj cenu ručne.",". Kurz není dostupný. Zadej cenu ručně."));
      return;
    }
    const minor=window.VystavFinance.toMinor(item.price);
    const value=convertedMinor(from==="EUR"?minor:0,from==="CZK"?minor:0,to,rate.czk)/100;
    const apply=document.createElement("button");
    apply.type="button";apply.className="text-button";
    apply.textContent=financeText("Použiť ","Použít ")+money(value,to)+" (ECB)";
    apply.title=rateNote(rate);
    apply.onclick=()=>{
      field.value=value.toFixed(2).replace(".",",");
      field.dispatchEvent(new Event("input",{bubbles:true}));field.focus({preventScroll:true});
    };
    quote.append(apply);
  });
}
function updateAccountHint(form){if(!form?.elements?.iban)return;const typed=form.elements.iban.value.replace(/\s/g,"").toUpperCase(),prefix=typed.slice(0,2);if(/^(CZ|SK)\d{2}/.test(typed)&&form.elements.account_country&&form.elements.account_country.value!==prefix){form.elements.account_country.value=prefix;if(form.id==="invoiceForm")recalcForm(form)}const country=form.elements.account_country?.value||defaultAccountCountry(form.elements.currency?.value),stored=storeAccount(form.elements.iban.value,country),iban=paymentIban(stored,country),hint=$(".account-hint",form),format=country==="CZ"?"QR Platba":"PAY by square";if(hint){hint.classList.toggle("is-valid",Boolean(iban));hint.classList.toggle("is-error",Boolean(form.elements.iban.value)&&!iban);hint.textContent=iban?(state.locale==="CZ"?"Pro QR použijeme ":"Pre QR použijeme ")+iban.replace(/(.{4})/g,"$1 ").trim()+" · "+format:(state.locale==="CZ"?"Zadej IBAN nebo účet ve formátu 123456789/0100.":"Zadaj IBAN alebo účet vo formáte 123456789/1100.");const cur=form.elements.currency?.value,mismatch=iban&&cur?(country==="CZ"&&cur!=="CZK"?"currency-cz":country==="SK"&&cur!=="EUR"?"currency-sk":""):"";if(mismatch && form.elements.qr_enabled?.value!=="false"){hint.classList.remove("is-valid");hint.classList.add("is-error");hint.textContent=qrIssueText(mismatch)}}}function bindInvoiceForm(form){
  const tax=form.elements.vat_rate.closest(".field"),currency=form.elements.currency.closest(".field");
  const pair=document.createElement("div");
  pair.className="invoice-tax-currency";
  tax.before(pair);pair.append(tax,currency);
  const mismatch=document.createElement("div");
  mismatch.className="invoice-currency-warning";
  mismatch.setAttribute("role","status");
  mismatch.hidden=true;
  mismatch.innerHTML=`<span></span><button type="button">${financeText("Pokračovať bez QR kódu","Pokračovat bez QR kódu")}</button>`;
  pair.after(mismatch);
  function syncPaymentChoice(){
    const {currency,account_country,qr_enabled}=form.elements;
    const czech=account_country.value==="CZ";
    mismatch.hidden=qr_enabled.value!=="true"||currency.value===(czech?"CZK":"EUR");
    if(!mismatch.hidden)$("span",mismatch).textContent=czech
      ?financeText("QR platba pre český účet vyžaduje CZK.","QR platba pro český účet vyžaduje CZK.")
      :financeText("QR platba pre slovenský účet vyžaduje EUR.","QR platba pro slovenský účet vyžaduje EUR.");
  }
  $("button",mismatch).onclick=()=>{
    form.elements.qr_enabled.value="false";
    form.elements.qr_enabled.dispatchEvent(new Event("input",{bubbles:true}));
    form.elements.qr_enabled.dispatchEvent(new Event("change",{bubbles:true}));
    form.elements.currency.focus({preventScroll:true});
  };
  form.addEventListener("change",syncPaymentChoice);
  form.addEventListener("input",()=>queueMicrotask(syncPaymentChoice));
  queueMicrotask(syncPaymentChoice);
  enhanceMobileForms(form);
  const f=form.elements, rows=$("#lineRows",form);
  const openField=input=>{
    const details=input.closest("details");
    if(details)details.open=true;
    input.focus();
  };
  const problem=(input,message)=>{
    openField(input);
    input.setCustomValidity(message);
    input.reportValidity();
  };
  form.addEventListener("invalid",e=>{
    const details=e.target.closest?.("details.form-more");
    if(details)details.open=true;
  },true);
  form.addEventListener("input",e=>{
    e.target.setCustomValidity?.("");
    if(e.target.name==="unit_price"){
      const row=e.target.closest("[data-line]");
      if(row){
        delete row.dataset.catalogId;
        $(".catalog-quote",row)?.remove();
        e.target.placeholder="";
      }
    }
    if(e.target.name==="number"){
      const vs=f.variable_symbol;
      if(!vs.dataset.edited)vs.value=/^\d{1,10}$/.test(e.target.value.trim())?e.target.value.trim():"";
    }
    if(e.target.name==="variable_symbol")f.variable_symbol.dataset.edited="1";
    if(e.target.name==="issued" && !f.delivered.dataset.edited)f.delivered.value=f.issued.value;
    if(e.target.name==="delivered")f.delivered.dataset.edited="1";
    recalcForm(form);
    updateAccountHint(form);
  });
  if(f.variable_symbol.value!==f.number.value)f.variable_symbol.dataset.edited="1";
  if(f.delivered.value!==f.issued.value)f.delivered.dataset.edited="1";
  form.addEventListener("change",e=>{
    if(e.target.name==="description"){
      const line=e.target.closest("[data-line]");
      const matches=desk.catalog().filter(i=>String(i.name).trim().toLowerCase()===e.target.value.trim().toLowerCase());
      if(matches.length===1){
        const item=matches[0];
        const unit=$('[name="unit"]',line),price=$('[name="unit_price"]',line);
        unit.value=item.unit||"ks";price.setCustomValidity("");
        line.dataset.catalogId=item.id;
        setCatalogPrice(form,line,item);
      }else delete line.dataset.catalogId;
    }
    if(e.target.name==="currency"){
      for(const row of $$("[data-catalog-id]",form)){
        const item=desk.catalog().find(x=>String(x.id)===row.dataset.catalogId);
        if(item)setCatalogPrice(form,row,item);
      }
    }
    recalcForm(form);
    updateAccountHint(form);
    syncPaymentChoice();
  });
  $("#addLine",form).onclick=()=>{
    rows.insertAdjacentHTML("beforeend",lineValue({},f.currency.value));
    const last=rows.lastElementChild;
    localizeDom();enhanceMobileForms(last);
    form.dispatchEvent(new Event("input",{bubbles:true}));
    $('[name="description"]',last).focus();
  };
  form.addEventListener("click",e=>{
    const remove=e.target.closest(".line-remove");
    if(!remove||rows.children.length<=1)return;
    const line=remove.closest("[data-line]"), next=line.nextElementSibling||line.previousElementSibling;
    line.remove();
    form.dispatchEvent(new Event("input",{bubbles:true}));
    $('[name="description"]',next).focus({preventScroll:true});
  });
  $("#closeDialog",dialog).onclick=$("#cancelDialog",dialog).onclick=()=>closeDialog();
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.dataset.submitting==="true")return;
    for(const input of $$("input[required]",form)){
      if(!input.value.trim())return problem(input,financeText("Vyplň toto pole.","Vyplň toto pole."));
      if(input.name==="quantity" || input.name==="unit_price"){
        const quantity=input.name==="quantity";
        if(!window.VystavFinance.validLineNumber(input.value,quantity))
          return problem(input,quantity?financeText("Zadaj množstvo väčšie ako nula, najviac na 3 desatinné miesta.","Zadej množství větší než nula, nejvýše na 3 desetinná místa."):financeText("Zadaj nezápornú cenu, najviac na 2 desatinné miesta.","Zadej nezápornou cenu, nejvýše na 2 desetinná místa."));
      }
    }
    const invoice=readInvoiceForm(form);
    if(invoice.due_on<invoice.issued_on){
      notify(financeText("Dátum splatnosti nesmie byť pred dátumom vystavenia.","Datum splatnosti nesmí být před datem vystavení."),5200);
      openField(f.due);return;
    }
    if(!invoice.items.length){notify(financeText("Pridaj aspoň jednu položku.","Přidej alespoň jednu položku."));return;}
    if(invoice.amount>9999999999.99){
      notify(financeText("Suma faktúry presahuje povolený limit 9 999 999 999,99.","Částka faktury přesahuje povolený limit 9 999 999 999,99."),5600);
      openField($('[name="unit_price"]',form));return;
    }
    if(invoice.qr_enabled){
      const meta=paymentMeta(invoice);
      if(!meta.ok){
        notify(qrIssueText(meta.code),5600);
        const field={"variable-symbol":"variable_symbol",amount:"unit_price","currency-cz":"currency","currency-sk":"currency"}[meta.code]||"iban";
        openField($(`[name="${field}"]`,form));return;
      }
    }
    setFormBusy(form,true);
    try{await saveInvoice(invoice,form.dataset.editId||null)}
    catch(error){reportBackendErrorV6("save invoice",error)}
    finally{if(form.isConnected)setFormBusy(form,false)}
  };
  recalcForm(form);
  updateAccountHint(form);
}
async function openDialog(id=null){
  const inv=id?state.invoices.find(x=>String(x.id)===String(id)):null;
  const origin=location.href;
  let items=[];
  if(inv){
    try{items=await invoiceLines(inv.id)}catch{lineLoadError();return}
    if(location.href!==origin||!state.invoices.includes(inv)||dialog.classList.contains("open"))return;
  }
  dialog.innerHTML=invoiceFormMarkup(inv,items);
  const form=$("#invoiceForm",dialog);
  if(!inv){
    form.elements.currency.value=unpackAccount(profileData().iban,defaultAccountCountry()).country==="CZ"?"CZK":"EUR";
    if(!profileData().iban && !profileData().country)form.elements.account_country.value=domesticCurrency()==="CZK"?"CZ":"SK";
    recalcForm(form);
  }
  presentDialog();
  bindInvoiceForm(form);
  localizeDom();

}
let dialogBack=Promise.resolve();
function waitForDialogBack(){return dialogBack}
function closeDialog({fromHistory=false}={}){if(!dialog?.classList.contains("open"))return;$("#invoiceForm",dialog)?.dispatchEvent(new Event("invoice-close"));
const restoreTarget=dialogTrigger;dialogTrigger=null;app.inert=false;dialog.classList.remove("open");dialog.setAttribute("aria-hidden","true");dialog.innerHTML="";unlockPageScroll();const shouldBack=dialogHistoryActive&&!fromHistory;dialogHistoryActive=false;if(shouldBack&&location.protocol!=="file:"){
  dialogBack=new Promise(resolve=>{
    const finish=()=>{clearTimeout(timer);removeEventListener("popstate",finish);resolve()};
    const timer=setTimeout(finish,500);
    addEventListener("popstate",finish);history.back();
  });
}requestAnimationFrame(()=>{if(restoreTarget?.isConnected&&!dialog.classList.contains("open"))restoreTarget.focus?.({preventScroll:true})})}
async function saveInvoice(inv,id=null){if(state.invoices.some(x=>String(x.number).trim()===String(inv.number).trim()&&String(x.id)!==String(id))){notify(state.locale==="CZ"?"Číslo faktury už existuje.":"Číslo faktúry už existuje.");return}let remoteError=null,remoteSaved=false;const item={id:id||uuid(),...inv,created_at:new Date().toISOString()},payload={number:inv.number,customer:inv.customer,client_id:inv.client_id||null,issued_on:inv.issued_on,delivered_on:inv.delivered_on||inv.issued_on,due_on:inv.due_on,amount:inv.amount,subtotal:inv.subtotal,vat_rate:inv.vat_rate,vat_amount:inv.vat_amount,variable_symbol:inv.variable_symbol,currency:inv.currency,customer_email:inv.customer_email||null,iban:inv.iban||null,note:inv.note||null,qr_enabled:inv.qr_enabled,is_recurring:Boolean(inv.is_recurring),status:inv.status};try{if(state.session&&supabaseClient&&navigator.onLine){const saved=await saveRemote("invoices",payload,id);item.id=saved.id;item.created_at=saved.created_at||item.created_at;const removed=await supabaseClient.from("invoice_items").delete().eq("invoice_id",item.id);if(removed.error)throw removed.error;if(inv.items.length){const inserted=await supabaseClient.from("invoice_items").insert(inv.items.map(x=>({...x,invoice_id:item.id,user_id:state.session.user.id})));if(inserted.error)throw inserted.error}remoteSaved=true}else if(state.session)throw new Error("offline")}catch(error){remoteError=error;console.error(error);if(state.session&&isRetryableSyncError(error))queueMutation({table:"invoices",id:item.id,kind:"upsert",mode:"upsert",payload,items:inv.items});else if(state.session){notify(schemaNotice(error),5600);return}}upsertLocal("invoices",item);removeLocal("invoice_items",item.id);inv.items.forEach(x=>upsertLocal("invoice_items",{id:uuid(),invoice_id:item.id,...x,created_at:item.created_at}));state.invoices=remoteSaved?await query("invoices"):readLocal("invoices");syncAppNavigation("invoices");closeDialog();renderView("invoices");notify(remoteError?schemaNotice(remoteError):t("saved"))}
function invoiceRows(list){return list.length?list.map(i=>`<tr><td><button class="table-link" data-open-invoice="${esc(i.id)}">${esc(i.number)}</button><small>${displayDate(i.issued_on||i.issued)}</small></td><td>${esc(i.customer)}</td><td>${displayDate(i.due_on||i.due)}</td><td class="amount">${money(i.amount,i.currency)}</td><td><span class="status status-${i.status==='paid'?'paid':i.status==='late'?'late':'waiting'}">${i.status==='paid'?'Uhradená':i.status==='late'?'Po splatnosti':'Čaká na úhradu'}</span></td><td class="row-actions"><button class="row-menu" data-edit-invoice="${esc(i.id)}" aria-label="Upraviť faktúru">✎</button><button class="row-menu" data-invoice-pdf="${esc(i.id)}" aria-label="Stiahnuť PDF">↓</button></td></tr>`).join(""):"<tr><td colspan=\"6\" class=\"data-empty\">"+t("empty")+" <button class=\"text-button\" data-create=\"invoice\">Vytvoriť prvú</button></td></tr>"}
function bindInvoiceRows(scope=document){$$("[data-open-invoice]",scope).forEach(b=>b.onclick=()=>openInvoiceDetail(b.dataset.openInvoice));$$("[data-edit-invoice]",scope).forEach(b=>b.onclick=()=>openDialog(b.dataset.editInvoice));$$("[data-invoice-pdf]",scope).forEach(b=>b.onclick=()=>downloadInvoicePdf(b.dataset.invoicePdf));$$("[data-create=invoice]",scope).forEach(b=>b.onclick=()=>openDialog())}
function renderMetrics(){const total=state.invoices.reduce((n,x)=>n+Number(x.amount||0),0),pending=state.invoices.filter(x=>x.status!=="paid").reduce((n,x)=>n+Number(x.amount||0),0),late=state.invoices.filter(x=>x.status==="late").reduce((n,x)=>n+Number(x.amount||0),0),paid=state.invoices.filter(x=>x.status==="paid").length;[$('.metric strong'),...$$('.metric strong').slice(1)].forEach((x,i)=>x.textContent=[money(total),money(pending),money(late),state.invoices.length?Math.round(paid/state.invoices.length*100)+" %":"0 %"][i]);const c=$("[data-nav=\"invoices\"] .count");if(c)c.textContent=String(state.invoices.length)}
function syncAppNavigation(kind){const navKind=kind==="detail"?"invoices":kind;$$('[data-nav]').forEach(button=>{const active=button.dataset.nav===navKind;button.classList.toggle("active",active);if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current")});const count=$('[data-nav="invoices"] .count');if(count)count.textContent=String(state.invoices.length)}
function pageHead(k,title,desc,actions=""){return `<section class="page-intro"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="page-actions">${actions}</div></section>`}
function currencySummary(list){return originalSums(list,invoiceCurrency)};renderMetrics=function(){const pending=state.invoices.filter(x=>x.status!=="paid"),late=state.invoices.filter(x=>x.status==="late"),paid=state.invoices.filter(x=>x.status==="paid").length,metrics=$$('.metric strong');[currencySummary(state.invoices),currencySummary(pending),currencySummary(late),state.invoices.length?Math.round(paid/state.invoices.length*100)+" %":"0 %"].forEach((value,index)=>{if(metrics[index])metrics[index].textContent=value});const count=$('[data-nav="invoices"] .count');if(count)count.textContent=String(state.invoices.length)};function renderDashboard(){const rows=$("#invoiceRows");if(!rows)return;rows.innerHTML=invoiceRows(state.invoices.slice(0,8));renderMetrics();const tools=$(".invoice-panel .table-tools");if(tools)tools.innerHTML=`<input class="search" id="search" placeholder="Hľadať faktúru"><button class="btn btn-light btn-small" data-export="csv">CSV</button><button class="btn btn-light btn-small" data-export="xlsx">Excel</button><button class="text-button" id="showAll">Zobraziť všetky →</button>`;bindInvoiceRows();bindExports();localizeDom();$("#search")?.addEventListener("input",e=>$$(".invoice-table tbody tr").forEach(r=>r.hidden=!r.innerText.toLowerCase().includes(e.target.value.toLowerCase())));$("#showAll")?.addEventListener("click",()=>showInvoiceList())}
let detailRevision=0;
function renderView(kind){const page=$(".page");if(!page)return;requestAnimationFrame(animateAppView);syncAppNavigation(kind);if(kind==="dashboard"){page.innerHTML=dashboardMarkup;renderDashboard();bindDashboard();return}if(kind==="invoices"){page.innerHTML=pageHead("Faktúry","Faktúry","Doklady, ktoré máš vystavené a sleduješ.",`<button class="btn btn-primary" data-create="invoice">Nová faktúra</button>`)+`<section class="panel app-data-panel"><div class="panel-head"><div><h2>Všetky doklady</h2><p>${state.invoices.length} faktúr v pracovnom priestore.</p></div><div class="table-tools"><input class="search" id="invoiceSearch" placeholder="Hľadať podľa čísla alebo klienta"><button class="btn btn-light btn-small" data-export="csv">CSV</button><button class="btn btn-light btn-small" data-export="xlsx">Excel</button></div></div><div class="table-wrap"><table class="invoice-table"><thead><tr><th>Číslo faktúry</th><th>Klient</th><th>Splatnosť</th><th class="amount">Suma</th><th>Stav</th><th></th></tr></thead><tbody>${invoiceRows(state.invoices)}</tbody></table></div></section>`;bindInvoiceRows(page);bindExports(page);bindView("invoices");return}if(kind==="clients"){page.innerHTML=pageHead("Kontakty",state.locale==="CZ"?"Odběratelé":"Klienti","Kontakty pre automatické dopĺňanie faktúr.",`<button class="btn btn-primary" data-create="client">${t("newClient")}</button>`)+`<section class="panel app-data-panel"><div class="data-grid">${state.clients.length?state.clients.map(x=>`<article class="data-card"><strong>${esc(x.name)}</strong><p>${esc(x.email||"Bez e-mailu")}<br>${esc(x.iban||"Bez IBANu")}</p><div class="card-actions"><button class="text-button" data-edit-client="${esc(x.id)}">Upraviť</button><button class="text-button danger" data-delete="clients" data-id="${esc(x.id)}">Odstrániť</button></div></article>`).join(""):`<p class="data-empty">${t("emptyClients")} Pridaj prvého klienta.</p>`}</div></section>`;bindView(kind);return}if(kind==="items"){page.innerHTML=pageHead("Katalóg","Položky","Produkty a služby pre rýchle faktúry.",`<button class="btn btn-primary" data-create="item">${t("newItem")}</button>`)+`<section class="panel app-data-panel"><div class="data-grid">${state.items.length?state.items.map(x=>`<article class="data-card"><strong>${esc(x.name)}</strong><p>${esc(x.unit||"ks")} · ${money(x.price)}</p><div class="card-actions"><button class="text-button" data-edit-item="${esc(x.id)}">Upraviť</button><button class="text-button danger" data-delete="items" data-id="${esc(x.id)}">Odstrániť</button></div></article>`).join(""):`<p class="data-empty">${t("emptyItems")} Pridaj prvú položku.</p>`}</div></section>`;bindView(kind);return}if(kind==="reports"){renderReports(page);return}if(kind==="settings"){renderSettings(page);return}if(kind==="detail")openInvoiceDetail(state.activeInvoice?.id)}
function bindDashboard(){$("#newInvoice")?.addEventListener("click",()=>openDialog());$$(".quick-item").forEach(item=>item.addEventListener("click",event=>{if(event.target.closest("button"))return;item.querySelector("button")?.click()}));$("[data-quick=invoice]")?.addEventListener("click",()=>openDialog());$("[data-quick=client]")?.addEventListener("click",()=>openRecordDialog("clients"));$("[data-quick=item]")?.addEventListener("click",()=>openRecordDialog("items"));bindInvoiceRows();bindExports()}
function bindView(kind){$$("[data-create=invoice]").forEach(button=>button.onclick=()=>openDialog());$$("[data-create=client]").forEach(button=>button.onclick=()=>openRecordDialog("clients"));$$("[data-create=item]").forEach(button=>button.onclick=()=>openRecordDialog("items"));$$("[data-edit-client]").forEach(b=>b.onclick=()=>openRecordDialog("clients",b.dataset.editClient));$$("[data-edit-item]").forEach(b=>b.onclick=()=>openRecordDialog("items",b.dataset.editItem));$$("[data-delete]").forEach(b=>b.onclick=()=>removeRecord(b.dataset.delete,b.dataset.id));if(kind==="settings")bindSettings();localizeDom()}
async function openRecordDialog(table,id=null){
  const record=id?(state[table]||[]).find(x=>String(x.id)===String(id)):null;
  const title=record?financeText("Upraviť položku","Upravit položku"):financeText("Nová položka","Nová položka");
  dialog.innerHTML=`<section class="dialog compact-dialog item-dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
    <header class="dialog-head"><h2 id="dialogTitle">${title}</h2><button class="close-button" type="button" id="closeDialog" aria-label="${financeText("Zavrieť","Zavřít")}">×</button></header>
    <form id="recordForm" data-table="items">
    <div class="form-body"><div class="form-grid">
      <div class="field full"><label>${financeText("Názov položky","Název položky")}<input name="name" value="${esc(record?.name||"")}" required></label></div>
      <div class="field"><label>${financeText("Jednotka","Jednotka")}<input name="unit" value="${esc(record?.unit||"ks")}" required></label></div>
      <div class="field"><label>${financeText("Jednotková cena","Jednotková cena")} (${domesticCurrency()})<input name="price" inputmode="decimal" placeholder="0,00" value="${esc(record?.price??"")}" required></label></div>
    </div></div>
    <footer class="dialog-foot"><button class="btn btn-light" type="button" id="cancelDialog">${financeText("Zrušiť","Zrušit")}</button><button class="btn btn-primary" type="submit">${financeText("Uložiť","Uložit")}</button></footer>
    </form></section>`;
  presentDialog();
  $("#closeDialog",dialog).onclick=$("#cancelDialog",dialog).onclick=()=>closeDialog();
  const form=$("#recordForm",dialog),f=form.elements;
  form.oninput=event=>event.target.setCustomValidity("");
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.dataset.submitting==="true")return;
    if(!f.name.value.trim()||!f.unit.value.trim()){
      const input=f.name.value.trim()?f.unit:f.name;
      input.setCustomValidity(financeText("Vyplň toto pole.","Vyplň toto pole."));input.reportValidity();return;
    }
    if(!window.VystavFinance.validLineNumber(f.price.value)){
      f.price.setCustomValidity(financeText("Zadaj nezápornú cenu, najviac na 2 desatinné miesta.","Zadej nezápornou cenu, nejvýše na 2 desetinná místa."));
      f.price.reportValidity();return;
    }
    const name=f.name.value.trim();
    if(state.items.some(item=>String(item.id)!==String(id)&&name.toLowerCase()===item.name.trim().toLowerCase())){
      f.name.setCustomValidity(financeText("Položka s týmto názvom už existuje.","Položka s tímto názvem už existuje."));f.name.reportValidity();return;
    }
    setFormBusy(form,true);
    try{await saveRecord(table,{name,unit:f.unit.value.trim(),price:num(f.price.value)},id)}
    finally{if(form.isConnected)setFormBusy(form,false)}
  };
}
async function saveRecord(table,payload,id=null){let remoteError=null,remoteSaved=false;const item={id:id||uuid(),...payload,created_at:new Date().toISOString()};try{if(state.session&&!navigator.onLine)throw new Error("offline");const saved=await saveRemote(table,payload,id);if(saved){item.id=saved.id;item.created_at=saved.created_at||item.created_at;remoteSaved=true}}catch(error){remoteError=error;console.error(error);if(state.session)queueMutation({table,id:item.id,kind:"upsert",mode:"upsert",payload})}upsertLocal(table,item);state[table]=remoteSaved?await query(table):readLocal(table);closeDialog();renderView(table);notify(remoteError?schemaNotice(remoteError):t("saved"))}
let removeRecord;
function renderReports(page){const now=new Date(),months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;months.push({key,label:new Intl.DateTimeFormat(state.locale==="CZ"?"cs-CZ":"sk-SK",{month:"short"}).format(d),value:state.invoices.filter(x=>String(x.issued_on||"").slice(0,7)===key).reduce((n,x)=>n+Number(x.amount||0),0)})}const max=Math.max(...months.map(x=>x.value),1),total=state.invoices.reduce((n,x)=>n+Number(x.amount||0),0),paid=state.invoices.filter(x=>x.status==="paid").reduce((n,x)=>n+Number(x.amount||0),0),waiting=total-paid;page.innerHTML=pageHead("Prehľad","Štatistiky","Vývoj vystavených dokladov a prijatých platieb.",`<button class="btn btn-light" data-export="csv">Export CSV</button><button class="btn btn-light" data-export="xlsx">Export Excel</button>`)+`<section class="report-grid"><div class="report-card"><span>Celkom vystavené</span><strong>${money(total)}</strong><small>${state.invoices.length} dokladov</small></div><div class="report-card"><span>Uhradené</span><strong>${money(paid)}</strong><small>${state.invoices.filter(x=>x.status==="paid").length} faktúr</small></div><div class="report-card"><span>Čaká na úhradu</span><strong>${money(waiting)}</strong><small>${state.invoices.filter(x=>x.status!=="paid").length} faktúr</small></div></section><section class="panel app-data-panel report-panel"><div class="panel-head"><div><h2>Vývoj príjmov</h2><p>Posledných šesť mesiacov podľa dátumu vystavenia.</p></div></div><div class="report-bars">${months.map(x=>`<div class="report-bar"><strong>${money(x.value)}</strong><i style="height:${Math.max(6,x.value/max*100)}%"></i><span>${esc(x.label)}</span></div>`).join("")}</div></section>`;bindExports(page);localizeDom()}
const invoiceTemplateOptions=[{value:"classic",label:"Klasická",desc:"Tenké linky, jemne modrý akcent."},{value:"modern",label:"Moderná",desc:"Farebný pás v hlavičke, zvýraznený súčet."},{value:"minimal",label:"Minimalistická",desc:"Len čiary, žiadna farba okrem textu."}];
function invoiceTemplateSwatch(kind){if(kind==="modern")return `<span class="tpl-swatch tpl-swatch-modern" aria-hidden="true"><i class="tpl-band"></i><i class="tpl-row"></i><i class="tpl-row short"></i><i class="tpl-row"></i><i class="tpl-total"></i></span>`;if(kind==="minimal")return `<span class="tpl-swatch tpl-swatch-minimal" aria-hidden="true"><i class="tpl-mark"></i><i class="tpl-rule"></i><i class="tpl-row short"></i><i class="tpl-row"></i><i class="tpl-rule"></i><i class="tpl-row short"></i></span>`;return `<span class="tpl-swatch tpl-swatch-classic" aria-hidden="true"><i class="tpl-mark accent"></i><i class="tpl-row"></i><i class="tpl-row short"></i><i class="tpl-row"></i><i class="tpl-total accent"></i></span>`}
function renderSettings(page){const p=profileData(),storedAccount=p.iban||"",accountCountry=unpackAccount(storedAccount,defaultAccountCountry()).country,accountValue=displayAccount(storedAccount),activeTemplate=p.invoice_template||"classic";page.innerHTML=pageHead("Nastavenia","Firemné údaje","Tieto údaje sa použijú v náhľade, PDF a QR platbe.")+`<section class="panel app-data-panel"><form class="settings-form brand-settings" id="settingsForm"><div class="settings-section"><h2>Základné údaje</h2><div class="settings-grid"><label>Názov firmy<input name="company_name" value="${esc(p.company_name||"")}" required></label><label>Meno kontaktnej osoby<input name="full_name" value="${esc(p.full_name||"")}"></label><label>IČO<input name="ico" value="${esc(p.ico||"")}"></label><label>DIČ<input name="dic" value="${esc(p.dic||"")}"></label><label>IČ DPH<input name="ic_dph" value="${esc(p.ic_dph||"")}"></label><label>E-mail<input type="email" name="email" value="${esc(p.email||state.session?.user?.email||"")}"></label><label>Telefón<input name="phone" value="${esc(p.phone||"")}"></label><label>Web<input name="website" value="${esc(p.website||"")}"></label><label class="wide">${state.locale==="CZ"?"Zápis v rejstříku":"Zápis v registri"}<input name="registry" value="${esc(p.registry||"")}" placeholder="${state.locale==="CZ"?"Např. KS v Praze, oddíl C, vložka 12345":"Napr. OR OS Bratislava I, odd. Sro, vl. č. 12345/B"}"></label><label class="wide">Ulica a číslo<input name="address" value="${esc(p.address||"")}"></label><label>Mesto<input name="city" value="${esc(p.city||"")}"></label><label>PSČ<input name="zip" value="${esc(p.zip||"")}"></label><label>Krajina<input name="country" value="${esc(p.country|| (state.locale==="CZ"?"Česko":"Slovensko"))}"></label><label>Krajina bankového účtu<select name="account_country"><option value="CZ" ${accountCountry==="CZ"?"selected":""}>Česko</option><option value="SK" ${accountCountry==="SK"?"selected":""}>Slovensko</option></select></label><label class="wide account-field">Bankový účet<input name="iban" value="${esc(accountValue)}" placeholder="${accountCountry==="CZ"?"123456789/0100 · CZ…":"123456789/1100 · SK…"}" aria-describedby="settingsAccountHint"><small id="settingsAccountHint" class="account-hint" aria-live="polite"></small></label></div></div><div class="settings-section"><h2>${state.locale==="CZ"?"Logo a razítko":"Logo a pečiatka"}</h2><div data-logo-library></div><div class="settings-grid"><label>${state.locale==="CZ"?"Razítko / podpis":"Pečiatka / podpis"}<input type="file" name="stamp_file" accept="image/png,image/jpeg,image/svg+xml"><small>${state.locale==="CZ"?"Volitelný obrázek do spodní části dokumentu.":"Voliteľný obrázok do spodnej časti dokumentu."}</small></label></div><div class="asset-preview" ${p.stamp_data?"":"hidden"}>${p.stamp_data?`<img src="${esc(p.stamp_data)}" alt="Pečiatka firmy">`:""}</div></div><div class="settings-section"><h2>${state.locale==="CZ"?"Vzhled faktury":"Vzhľad faktúry"}</h2><div class="template-picker" role="radiogroup" aria-label="${state.locale==="CZ"?"Vzhled faktury":"Vzhľad faktúry"}">${invoiceTemplateOptions.map(opt=>`<label class="tpl-option${activeTemplate===opt.value?" is-active":""}"><input type="radio" name="invoice_template" value="${opt.value}" ${activeTemplate===opt.value?"checked":""}>${invoiceTemplateSwatch(opt.value)}<strong>${opt.label}</strong><span>${opt.desc}</span></label>`).join("")}</div></div><button class="btn btn-primary" type="submit">Uložiť zmeny</button></form></section>`;bindView("settings");$$('input[name="invoice_template"]',page).forEach(input=>input.addEventListener("change",()=>{$$(".tpl-option",page).forEach(label=>label.classList.toggle("is-active",label.contains(input)&&input.checked))}))}
function readFile(file){return new Promise((resolve,reject)=>{if(!file)return resolve("");const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file)})}
function imageToPng(data,maxWidth=900,maxHeight=450){if(!data)return Promise.resolve("");return new Promise(resolve=>{const image=new Image();image.onload=()=>{try{const scale=Math.min(1,maxWidth/(image.naturalWidth||maxWidth),maxHeight/(image.naturalHeight||maxHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round((image.naturalWidth||maxWidth)*scale));canvas.height=Math.max(1,Math.round((image.naturalHeight||maxHeight)*scale));canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/png"))}catch{resolve(data)}};image.onerror=()=>resolve(data);image.src=data})}
async function readImageFile(file,maxWidth,maxHeight){return imageToPng(await readFile(file),maxWidth,maxHeight)}
function invoiceDocument(inv,items){const p=profileData(),storedAccount=inv.iban||p.iban||"",meta=paymentMeta(inv),account=meta.iban||paymentIban(storedAccount),accountDisplay=displayAccount(storedAccount),qrName=meta.format==="pay"?"PAY by square":"QR Platba";return `<article class="invoice-paper" id="invoiceDocument"><header class="invoice-paper-head"><div>${p.logo_data?`<img class="invoice-logo" src="${esc(p.logo_data)}" alt="Logo">`:""}<span>${esc([p.address,p.zip,p.city,p.country].filter(Boolean).join(", "))}</span><span>${esc([p.ico&&`IČO: ${p.ico}`,p.dic&&`DIČ: ${p.dic}`,p.ic_dph&&`IČ DPH: ${p.ic_dph}`].filter(Boolean).join(" · "))}</span></div><div class="invoice-paper-meta"><span>FAKTÚRA</span><strong>${esc(inv.number)}</strong><small>Vystavená ${displayDate(inv.issued_on)}</small><small>Splatná ${displayDate(inv.due_on)}</small></div></header><div class="invoice-parties"><div><small>DODÁVATEĽ</small><strong>${esc(p.company_name||"")}</strong><span>${esc(p.email||"")}</span><span>${esc(accountDisplay)}</span></div><div><small>ODBERATEĽ</small><strong>${esc(inv.customer)}</strong><span>${esc(inv.customer_email||"")}</span></div></div><table class="invoice-paper-table"><thead><tr><th>Popis</th><th>Množstvo</th><th>Jednotka</th><th>Cena</th><th>Spolu</th></tr></thead><tbody>${items.map(x=>`<tr><td data-label="Popis">${esc(x.description)}</td><td data-label="Množstvo">${esc(x.quantity)}</td><td data-label="Jednotka">${esc(x.unit)}</td><td data-label="Cena">${money(x.unit_price,inv.currency)}</td><td data-label="Spolu">${money(x.total,inv.currency)}</td></tr>`).join("")}</tbody></table><div class="invoice-paper-bottom"><div class="invoice-payment"><strong>Platobné údaje</strong><span>Variabilný symbol: ${esc(inv.variable_symbol||inv.number)}</span><span>Účet: ${esc(accountDisplay||"neuvedené")}</span><span>IBAN: ${esc(account||"neuvedené")}</span>${inv.note?`<span>${esc(inv.note)}</span>`:""}</div><div class="invoice-sums"><span>Medzisúčet <strong>${money(inv.subtotal||inv.amount,inv.currency)}</strong></span><span>DPH ${esc(inv.vat_rate||0)} % <strong>${money(inv.vat_amount||0,inv.currency)}</strong></span><b>Celkom <strong>${money(inv.amount,inv.currency)}</strong></b></div>${inv.qr_enabled!==false?`<div class="invoice-qr" id="invoiceQr"><span>${qrName}</span></div>`:""}</div>${p.stamp_data?`<img class="invoice-stamp" src="${esc(p.stamp_data)}" alt="Pečiatka">`:""}</article>`}
async function openInvoiceDetail(id){const inv=state.invoices.find(x=>String(x.id)===String(id));if(!inv)return;state.activeInvoice=inv;const items=(await query("invoice_items")).filter(x=>String(x.invoice_id)===String(inv.id)),page=$(".page");requestAnimationFrame(animateAppView);const isLate=inv.status==="late"||(inv.due_on&&new Date(`${inv.due_on}T12:00:00`)<new Date(`${today()}T12:00:00`));page.innerHTML=pageHead("Faktúra",inv.number,`${inv.customer} · ${money(inv.amount,inv.currency)}`,`<button class="btn btn-light" data-back-invoices>${t("back")}</button><button class="btn btn-light" data-edit-detail>Upraviť</button><button class="btn btn-light" data-email-detail>${t("email")}</button><button class="btn btn-light" data-copy-link-detail>${t("copyLink")}</button>${isLate?`<button class="btn btn-light" data-remind-detail>${t("remind")}</button>`:""}<button class="btn btn-primary" data-pdf-detail>${t("pdf")}</button>`)+`<div class="invoice-detail-grid"><section>${invoiceDocument(inv,items)}</section><aside class="detail-side panel"><h2>Stav faktúry</h2><label class="field">Stav<select id="detailStatus"><option value="draft" ${inv.status==="draft"?"selected":""}>Koncept</option><option value="waiting" ${inv.status==="waiting"?"selected":""}>Čaká na úhradu</option><option value="paid" ${inv.status==="paid"?"selected":""}>Uhradená</option><option value="late" ${inv.status==="late"?"selected":""}>Po splatnosti</option></select></label><p class="detail-note">Načas overí účet a automaticky použije českú QR Platbu alebo slovenský PAY by square.</p><div class="detail-meta"><span>Vystavená<strong>${displayDate(inv.issued_on)}</strong></span><span>Splatná<strong>${displayDate(inv.due_on)}</strong></span><span>Variabilný symbol<strong>${esc(inv.variable_symbol||inv.number)}</strong></span>${inv.reminder_sent_at?`<span>${t("reminderSent")}<strong>${displayDate(inv.reminder_sent_at)}</strong></span>`:""}</div></aside></div>`;localizeDom();$("[data-back-invoices]",page).onclick=()=>renderView("invoices");$("[data-edit-detail]",page).onclick=()=>openDialog(inv.id);$("[data-remind-detail]",page)?.addEventListener("click",()=>openInvoiceEmailDialog(inv,"reminder"));$("[data-email-detail]",page).onclick=()=>openInvoiceEmailDialog(inv,"invoice");$("[data-copy-link-detail]",page)?.addEventListener("click",()=>copyPublicInvoiceLink(inv));$("[data-pdf-detail]",page).onclick=()=>downloadInvoicePdf(inv.id);$("[data-delete-detail]",page).onclick=()=>removeRecord("invoices",inv.id);$("#detailStatus",page).onchange=()=>updateInvoiceStatus(inv.id,$("#detailStatus",page).value);const qr=await qrData(inv),slot=$("#invoiceQr",page),meta=paymentMeta(inv),qrName=meta.format==="pay"?"PAY by square":"QR Platba";if(slot)slot.innerHTML=qr?'<img src="'+esc(qr)+'" alt="'+qrName+'"><span>'+qrName+'</span>':'<span class="qr-error">'+esc(qrIssueText(qrLastIssue||meta.code))+'</span>'}
async function updateInvoiceStatus(id,status){const inv=state.invoices.find(x=>String(x.id)===String(id));if(!inv)return;inv.status=status;inv.paid_on=status==="paid"?(inv.paid_on||today()):null;let remoteError=null;try{if(state.session&&!navigator.onLine)throw new Error("offline");if(state.session&&supabaseClient){const {error}=await supabaseClient.from("invoices").update({status,paid_on:inv.paid_on}).eq("id",id);if(error)throw error}}catch(error){remoteError=error;console.error(error);if(state.session)queueMutation({table:"invoices",id,kind:"upsert",mode:"update",payload:{status,paid_on:inv.paid_on}})}upsertLocal("invoices",inv);syncNotificationIndicatorV5();notify(remoteError?schemaNotice(remoteError):t("saved"));openInvoiceDetail(id)}
const plain=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function drawPdfQr(pdf,model,x,y,size){const count=model.getModuleCount(),quiet=4,cell=size/(count+quiet*2);pdf.setFillColor(255,255,255);pdf.rect(x,y,size,size,"F");pdf.setFillColor(0,0,0);for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(model.isDark(row,col))pdf.rect(x+(col+quiet)*cell,y+(row+quiet)*cell,cell+.03,cell+.03,"F")}
async function downloadInvoicePdf(id){
  const inv=typeof id==="object"?id:state.invoices.find(x=>String(x.id)===String(id));
  if(!inv)return;
  const items=(await query("invoice_items")).filter(x=>String(x.invoice_id)===String(inv.id));
  if(!window.jspdf?.jsPDF)await window.nacasLoadPdf?.().catch(()=>{});
  if(!window.jspdf?.jsPDF){notify("PDF modul sa nenačítal. Použi tlač v prehliadači.");window.print();return}
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4",compress:true}),p=profileData();
  const W=210,L=18,R=192,CW=174,ink=[16,24,40],muted=[93,105,124],rule=[218,225,235],soft=[246,248,252],accent=[29,78,216],white=[255,255,255];
  let pdfFont="helvetica",unicodePdf=false;
  try{const fonts=window.NACAS_PDF_FONTS;if(fonts?.regular&&fonts?.bold){pdf.addFileToVFS("NacasSans-Regular.ttf",fonts.regular);pdf.addFont("NacasSans-Regular.ttf","NacasSans","normal");pdf.addFileToVFS("NacasSans-Bold.ttf",fonts.bold);pdf.addFont("NacasSans-Bold.ttf","NacasSans","bold");pdfFont="NacasSans";unicodePdf=true}}catch(error){console.error("pdf font",error)}
  const pdfValue=v=>unicodePdf?String(v??""):plain(v);
  const cz=state.locale==="CZ";
  const label=cz?{
    invoice:"FAKTURA",supplier:"DODAVATEL",customer:"ODBĚRATEL",issued:"Datum vystavení",due:"Datum splatnosti",description:"Popis",quantity:"Množství",unitPrice:"Cena za jednotku",lineTotal:"Celkem",subtotal:"Mezisoučet",vat:"DPH",grandTotal:"CELKEM K ÚHRADĚ",payment:"PLATEBNÍ ÚDAJE",account:"Účet / IBAN",variable:"Variabilní symbol",amount:"Částka",scan:"Naskenujte v bankovní aplikaci",note:"Poznámka",noItems:"Faktura neobsahuje položky",paid:"UHRAZENO",late:"PO SPLATNOSTI",waiting:"ČEKÁ NA ÚHRADU",page:"Strana"
  }:{
    invoice:"FAKTÚRA",supplier:"DODÁVATEĽ",customer:"ODBERATEĽ",issued:"Dátum vystavenia",due:"Dátum splatnosti",description:"Popis",quantity:"Množstvo",unitPrice:"Cena za jednotku",lineTotal:"Spolu",subtotal:"Medzisúčet",vat:"DPH",grandTotal:"CELKOM NA ÚHRADU",payment:"PLATOBNÉ ÚDAJE",account:"Účet / IBAN",variable:"Variabilný symbol",amount:"Suma",scan:"Naskenujte v bankovej aplikácii",note:"Poznámka",noItems:"Faktúra neobsahuje položky",paid:"UHRADENÁ",late:"PO SPLATNOSTI",waiting:"ČAKÁ NA ÚHRADU",page:"Strana"
  };
  const setColor=color=>pdf.setTextColor(...color);
  const write=(value,x,y,size=9,style="normal",options={})=>{
    pdf.setFont(pdfFont,style==="bold"?"bold":"normal");pdf.setFontSize(size);setColor(options.color||ink);
    const valueText=pdfValue(value),lines=options.maxWidth?pdf.splitTextToSize(valueText,options.maxWidth):valueText;
    pdf.text(lines,x,y,{align:options.align||"left",baseline:"alphabetic"});
    return Array.isArray(lines)?lines.length:1;
  };
  const fitImage=(data,x,y,maxW,maxH)=>{
    if(!data)return false;
    try{const props=pdf.getImageProperties(data),scale=Math.min(maxW/props.width,maxH/props.height);pdf.addImage(data,"PNG",x,y,props.width*scale,props.height*scale);return true}catch(error){console.error("pdf image",error);return false}
  };
  const brandMark=(x=L,y=15,size=13)=>{
    const left=x+size*.18,right=x+size*.72,mid=y+size*.48,bottom=y+size*.9,w=right-left;
    pdf.setLineCap("round");pdf.setLineJoin("round");pdf.setLineWidth(size*.11);pdf.setDrawColor(...accent);
    pdf.lines([[0,mid-bottom],[0,-size*.28,w,-size*.28,w,0],[0,bottom-mid]],left,bottom,[1,1],"S",false);
    pdf.setFillColor(...ink);pdf.circle(right,y+size*.12,size*.055,"F");
  };
  const statusText=inv.status==="paid"?label.paid:inv.status==="late"?label.late:label.waiting;
  const statusColors=inv.status==="paid"?{fill:[234,247,241],text:[21,118,83]}:inv.status==="late"?{fill:[255,240,237],text:[180,35,24]}:{fill:[255,244,223],text:[160,98,11]};
  const drawPageHeader=(continued=false)=>{
    pdf.setFillColor(...accent);pdf.rect(0,0,W,3,"F");
    if(continued){write(label.invoice+" "+inv.number,L,16,9,"bold");pdf.setDrawColor(...rule);pdf.line(L,21,R,21);return 29}
    return 0;
  };
  drawPageHeader();
  brandMark(L,15,13);
  const logo=await imageToPng(p.logo_data,1200,500);
  fitImage(logo,L+21,14,36,17);
  write(label.invoice,R,16,8,"bold",{align:"right",color:muted});
  write(inv.number,R,26,19,"bold",{align:"right"});
  const pillW=Math.max(30,pdf.getTextWidth(pdfValue(statusText))+10);
  pdf.setFillColor(...statusColors.fill);pdf.roundedRect(R-pillW,31,pillW,8,4,4,"F");
  write(statusText,R-pillW/2,36.3,7.5,"bold",{align:"center",color:statusColors.text});
  write(label.issued,118,17,7.5,"normal",{color:muted});write(displayDate(inv.issued_on||inv.issued),118,22.5,9,"bold");
  write(label.due,118,31,7.5,"normal",{color:muted});write(displayDate(inv.due_on||inv.due),118,36.5,9,"bold");
  pdf.setDrawColor(...rule);pdf.setLineWidth(.35);pdf.line(L,46,R,46);
  write(label.supplier,L,56,7.5,"bold",{color:accent});write(label.customer,108,56,7.5,"bold",{color:accent});
  let supplierY=64,customerY=64;
  if(p.company_name)supplierY+=write(p.company_name,L,supplierY,11,"bold",{maxWidth:76})*4.5;
  const supplierLines=[
    [p.address,p.zip,p.city].filter(Boolean).join(", "),
    p.country,
    p.ico?"IČO: "+p.ico:"",
    p.dic?"DIČ: "+p.dic:"",
    p.ic_dph?"IČ DPH: "+p.ic_dph:"",
    p.email||state.session?.user?.email||"",
    p.phone||""
  ].filter(Boolean);
  supplierLines.forEach(line=>{supplierY+=write(line,L,supplierY,8.3,"normal",{color:muted,maxWidth:76})*4.1});
  customerY+=write(inv.customer||"",108,customerY,11,"bold",{maxWidth:76})*4.5;
  const customerRecord=state.clients.find(x=>String(x.id)===String(inv.client_id)||String(x.name).toLowerCase()===String(inv.customer||"").toLowerCase())||{};
  const customerLines=[
    [customerRecord.address,customerRecord.zip,customerRecord.city].filter(Boolean).join(", "),
    customerRecord.country||"",
    customerRecord.ico?"IČO: "+customerRecord.ico:"",
    customerRecord.dic?"DIČ: "+customerRecord.dic:"",
    customerRecord.ic_dph?"IČ DPH: "+customerRecord.ic_dph:"",
    inv.customer_email||customerRecord.email||""
  ].filter(Boolean);
  customerLines.forEach(line=>{customerY+=write(line,108,customerY,8.3,"normal",{color:muted,maxWidth:76})*4.1});
  let y=Math.max(98,supplierY+5,customerY+5);
  if(y>205){pdf.addPage();y=drawPageHeader(true)}
  const drawTableHeader=()=>{
    pdf.setFillColor(...soft);pdf.roundedRect(L,y,CW,10,2,2,"F");
    write(label.description,L+4,y+6.4,7.6,"bold",{color:muted});
    write(label.quantity,124,y+6.4,7.6,"bold",{align:"right",color:muted});
    write(label.unitPrice,157,y+6.4,7.6,"bold",{align:"right",color:muted});
    write(label.lineTotal,R-3,y+6.4,7.6,"bold",{align:"right",color:muted});
    y+=14;
  };
  const newItemsPage=()=>{pdf.addPage();y=drawPageHeader(true);drawTableHeader()};
  drawTableHeader();
  const printableItems=items.length?items:[{description:label.noItems,quantity:"",unit_price:"",total:""}];
  printableItems.forEach((item,index)=>{
    const desc=pdf.splitTextToSize(plain(item.description||label.noItems),82),rowH=Math.max(11,desc.length*4.2+5);
    if(y+rowH>222)newItemsPage();
    if(index%2===1){pdf.setFillColor(251,252,254);pdf.rect(L,y-3,CW,rowH,"F")}
    write(item.description||label.noItems,L+4,y+2,8.8,"normal",{maxWidth:82});
    if(item.quantity!=="")write(String(item.quantity),124,y+2,8.8,"normal",{align:"right"});
    if(item.unit_price!=="")write(money(item.unit_price,inv.currency),157,y+2,8.8,"normal",{align:"right"});
    if(item.total!=="")write(money(item.total,inv.currency),R-3,y+2,8.8,"bold",{align:"right"});
    pdf.setDrawColor(...rule);pdf.line(L,y+rowH-3,R,y+rowH-3);y+=rowH;
  });
  if(y>205){pdf.addPage();y=drawPageHeader(true)}
  const totalsY=y+7,totalsX=111,totalsW=81;
  pdf.setFillColor(...soft);pdf.roundedRect(totalsX,totalsY,totalsW,31,3,3,"F");
  write(label.subtotal,totalsX+5,totalsY+7,8.3,"normal",{color:muted});
  write(money(inv.subtotal??inv.amount,inv.currency),R-5,totalsY+7,8.5,"bold",{align:"right"});
  write(label.vat+" "+Number(inv.vat_rate||0)+" %",totalsX+5,totalsY+14,8.3,"normal",{color:muted});
  write(money(inv.vat_amount||0,inv.currency),R-5,totalsY+14,8.5,"bold",{align:"right"});
  pdf.setFillColor(...accent);pdf.roundedRect(totalsX,totalsY+19,totalsW,12,3,3,"F");
  write(label.grandTotal,totalsX+5,totalsY+26.8,8.2,"bold",{color:white});
  write(money(inv.amount,inv.currency),R-5,totalsY+27,12,"bold",{align:"right",color:white});
  const account=paymentIban(inv.iban||p.iban);
  const showPayment=Boolean(account||inv.variable_symbol||inv.qr_enabled!==false);
  let paymentY=totalsY+40;
  if(showPayment){
    if(paymentY+67>271){pdf.addPage();paymentY=drawPageHeader(true)}
    pdf.setDrawColor(...rule);pdf.setFillColor(...white);pdf.roundedRect(L,paymentY,CW,62,4,4,"FD");
    write(label.payment,L+6,paymentY+9,8,"bold",{color:accent});
    let infoX=L+6;
    let model=null;
    if(inv.qr_enabled!==false)model=await qrMatrix(inv);
    if(model){drawPdfQr(pdf,model,L+7,paymentY+14,36);write(label.scan,L+25,paymentY+56,6.8,"normal",{align:"center",color:muted,maxWidth:44});infoX=L+50}
    else if(inv.qr_enabled!==false)notify(qrIssueText(qrLastIssue||paymentMeta(inv).code),5600);
    const valueX=R-6,labelX=infoX;
    write(label.account,labelX,paymentY+18,7.5,"normal",{color:muted});
    write(account||"-",valueX,paymentY+18,8.5,"bold",{align:"right",maxWidth:Math.max(48,valueX-labelX-28)});
    write(label.variable,labelX,paymentY+29,7.5,"normal",{color:muted});
    write(inv.variable_symbol||inv.number,valueX,paymentY+29,9,"bold",{align:"right"});
    write(label.amount,labelX,paymentY+40,7.5,"normal",{color:muted});
    write(money(inv.amount,inv.currency),valueX,paymentY+40,10.5,"bold",{align:"right"});
    write(label.due,labelX,paymentY+49,7.5,"normal",{color:muted});
    write(displayDate(inv.due_on||inv.due),valueX,paymentY+49,8.5,"bold",{align:"right"});
    paymentY+=68;
  }
  if(inv.note){
    if(paymentY+24>272){pdf.addPage();paymentY=drawPageHeader(true)}
    write(label.note,L,paymentY+2,7.5,"bold",{color:muted});
    const noteLines=pdf.splitTextToSize(plain(inv.note),116);
    write(inv.note,L,paymentY+8,8.5,"normal",{maxWidth:116,color:ink});
    paymentY+=noteLines.length*4.2+10;
  }
  const stamp=await imageToPng(p.stamp_data,1000,600);
  if(stamp&&paymentY<259)fitImage(stamp,145,paymentY,40,22);
  const pages=pdf.getNumberOfPages();
  for(let page=1;page<=pages;page++){
    pdf.setPage(page);pdf.setDrawColor(...rule);pdf.line(L,281,R,281);
    const footer=[p.email||state.session?.user?.email,p.website].filter(Boolean).join("  |  ");
    if(footer)write(footer,L,287,7.2,"normal",{color:muted,maxWidth:120});
    write(label.page+" "+page+" / "+pages,R,287,7.2,"normal",{align:"right",color:muted});
  }
  pdf.setProperties({title:label.invoice+" "+plain(inv.number),subject:label.invoice+" "+plain(inv.number)+" - "+plain(inv.customer),author:plain(p.company_name||p.full_name||""),creator:"Načas"});
  pdf.save("faktura-"+plain(inv.number)+".pdf");
}
function exportRows(invoices=state.invoices){
  const tx=financeText;
  const labels={draft:"Koncept",late:"Po splatnosti",paid:tx("Uhradená","Uhrazená"),waiting:tx("Čaká na úhradu","Čeká na úhradu")};
  return invoices.map(i=>({
    [tx("Číslo faktúry","Číslo faktury")]:i.number,[tx("Klient","Odběratel")]:i.customer,"E-mail":i.customer_email||"",
    [tx("Vystavená","Vystavena")]:i.issued_on||"",[tx("Dodanie","Zdanitelné plnění")]:i.delivered_on||"",
    [tx("Splatnosť","Splatnost")]:i.due_on||"",[tx("Dátum úhrady","Datum úhrady")]:i.status==="paid"?(i.paid_on||""):"",
    [tx("Variabilný symbol","Variabilní symbol")]:invoicePaymentSymbol(i),
    [tx("Medzisúčet","Mezisoučet")]:Number(i.subtotal??i.amount),"DPH %":Number(i.vat_rate||0),"DPH":Number(i.vat_amount||0),
    [tx("Celkom","Celkem")]:Number(i.amount),[tx("Mena","Měna")]:invoiceCurrency(i),"Stav":labels[invoiceStatus(i)]
  }));
}
function csvCell(value){
  if(typeof value==="number")return String(value).replace(".",",");
  const raw=String(value??"");
  const safe=/^\s*[=+@-]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replace(/"/g,'""')+'"';
}
function downloadBlob(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function exportInvoices(format){
  const rows=exportRows($("#invoiceSearch")?scopedInvoices().filter(i=>byInvoiceStatus(i,invoiceFilterUx)):state.invoices);
  if(!rows.length){notify(financeText("Nie je čo exportovať.","Není co exportovat."));return}
  const owner=localKey("invoices");
  try{
    if(format==="xlsx"){
      if(!window.XLSX)await window.nacasLoadXlsx?.();
      if(owner!==localKey("invoices"))return;
      if(!window.XLSX)throw new Error("Missing XLSX");
      const sheet=XLSX.utils.json_to_sheet(rows),book=XLSX.utils.book_new();
      sheet["!cols"]=Object.keys(rows[0]).map(k=>({wch:Math.min(50,rows.reduce((n,r)=>Math.max(n,String(r[k]).length+2),k.length+2))}));
      XLSX.utils.book_append_sheet(book,sheet,financeText("Faktúry","Faktury"));
      XLSX.writeFile(book,"nacas-faktury.xlsx");return;
    }
    const keys=Object.keys(rows[0]);
    const csv=[keys,...rows.map(row=>keys.map(k=>row[k]))].map(row=>row.map(csvCell).join(";")).join("\r\n");
    downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),"nacas-faktury.csv");
  }catch{notify(financeText("Export sa nepodaril. Skús to znova alebo zvoľ CSV.","Export se nezdařil. Zkus to znovu nebo zvol CSV."))}
}
function bindExports(scope=document){$$("[data-export]",scope).forEach(b=>b.onclick=()=>exportInvoices(b.dataset.export))}
function emailInvoice(inv){const email=inv.customer_email||"";if(!email){notify("Doplň e-mail odberateľa vo faktúre alebo v kontakte.");return}const subject=`Faktúra ${inv.number} · ${profileData().company_name||"Načas"}`,body=`Dobrý deň,\n\nv prílohe posielam faktúru ${inv.number} na sumu ${money(inv.amount,inv.currency)}.\nVariabilný symbol: ${inv.variable_symbol||inv.number}\n\nĎakujem.`;window.location.href=`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
async function copyPublicInvoiceLink(inv){
  if(pendingIdsV6("invoices").has(String(inv.id))||!inv.public_token){
    notify(financeText("Odkaz bude dostupný po synchronizácii faktúry.","Odkaz bude dostupný po synchronizaci faktury."));
    return;
  }
  const url=location.origin+"/faktura/"+inv.public_token;
  let copied=false;
  try{
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);copied=true}
  }catch{}
  if(!copied){
    const helper=document.createElement("textarea");
    helper.value=url;helper.style.cssText="position:fixed;inset:0 auto auto 0;opacity:0";
    document.body.appendChild(helper);
    try{helper.focus({preventScroll:true});helper.select();copied=document.execCommand("copy")}catch{}
    finally{helper.remove()}
  }
  if(copied){notify(t("copyLinkDone"));return}
  if(dialog.classList.contains("open"))return;
  const title=financeText("Verejný odkaz na faktúru","Veřejný odkaz na fakturu");
  dialog.innerHTML=`<section class="dialog link-dialog" role="dialog" aria-modal="true" aria-labelledby="shareTitle">
    <header class="dialog-head"><h2 id="shareTitle">${title}</h2><button class="close-button" aria-label="${financeText("Zavrieť","Zavřít")}">×</button></header>
    <div class="form-body"><label>${financeText("Skopíruj tento odkaz","Zkopíruj tento odkaz")}<input type="text" readonly value="${esc(url)}"></label></div></section>`;
  presentDialog();
  $(".close-button",dialog).onclick=()=>closeDialog();
  const field=$("input",dialog);
  field.onfocus=()=>field.select();
  field.focus();field.select();
}
// Faktúra odchádza z e-mailu používateľa: Načas pripraví správu s odkazom na
// verejnú faktúru, alebo na zariadeniach so zdieľaním súborov pošle PDF do
// zvolenej aplikácie. Odosielanie cez Resend (sendInvoiceEmail) ostáva
// pripravené na chvíľu, keď bude overená doména odosielateľa.
function publicInvoiceUrl(inv){return inv?.public_token&&!pendingIdsV6("invoices").has(String(inv.id))?`${location.origin}/faktura/${inv.public_token}`:""}
function mailDraftUrl(to,subject,body){
  return "mailto:"+encodeURIComponent(String(to||"").trim()).replace("%40","@")+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body)
}
function reminderTemplateDefaults(inv){
  const cz=state.locale==="CZ",p=profileData(),name=p.company_name||p.full_name||"Načas";
  const amountText=money(inv.amount,inv.currency),dueText=displayDate(inv.due_on||inv.due),vs=invoicePaymentSymbol(inv),url=publicInvoiceUrl(inv);
  const subject=cz?`Připomínka: faktura ${inv.number} po splatnosti`:`Pripomienka: faktúra ${inv.number} po splatnosti`;
  const link=url?(cz?`\n\nFakturu najdete zde:\n${url}`:`\n\nFaktúru nájdete tu:\n${url}`):"";
  const body=cz
    ?`Dobrý den,\n\npřipomínám fakturu ${inv.number} na částku ${amountText}, splatnou ${dueText}${vs?` (variabilní symbol ${vs})`:""}.${link}\n\nPokud je již uhrazená, tento e-mail prosím ignorujte.\n\nDěkuji,\n${name}`
    :`Dobrý deň,\n\npripomínam faktúru ${inv.number} na sumu ${amountText}, splatnú ${dueText}${vs?` (variabilný symbol ${vs})`:""}.${link}\n\nAk je už uhradená, tento e-mail prosím ignorujte.\n\nĎakujem,\n${name}`;
  return {subject,body}
}
function invoiceEmailTemplateDefaults(inv){
  const cz=state.locale==="CZ",p=profileData(),name=p.company_name||p.full_name||"Načas";
  const amountText=money(inv.amount,inv.currency),vs=invoicePaymentSymbol(inv),url=publicInvoiceUrl(inv),vsLine=vs?(cz?`\nVariabilní symbol: ${vs}`:`\nVariabilný symbol: ${vs}`):"";
  const subject=cz?`Faktura ${inv.number} · ${name}`:`Faktúra ${inv.number} · ${name}`;
  const body=url
    ?(cz
      ?`Dobrý den,\n\nposílám fakturu ${inv.number} na částku ${amountText}.${vsLine}\n\nFakturu si můžete prohlédnout a stáhnout zde:\n${url}\n\nDěkuji,\n${name}`
      :`Dobrý deň,\n\nposielam faktúru ${inv.number} na sumu ${amountText}.${vsLine}\n\nFaktúru si môžete pozrieť a stiahnuť tu:\n${url}\n\nĎakujem,\n${name}`)
    :(cz
      ?`Dobrý den,\n\nv příloze posílám fakturu ${inv.number} na částku ${amountText}.${vsLine}\n\nDěkuji,\n${name}`
      :`Dobrý deň,\n\nv prílohe posielam faktúru ${inv.number} na sumu ${amountText}.${vsLine}\n\nĎakujem,\n${name}`);
  return {subject,body}
}
function canShareFiles(){
  try{return typeof navigator.share==="function"&&!!navigator.canShare?.({files:[new File(["%PDF-"],"faktura.pdf",{type:"application/pdf"})]})}catch{return false}
}
function emailDialogMarkup(inv,kind){
  const cz=state.locale==="CZ",{subject,body}=kind==="invoice"?invoiceEmailTemplateDefaults(inv):reminderTemplateDefaults(inv),email=esc(inv.customer_email||"");
  const title=kind==="invoice"?(cz?"Odeslat fakturu":"Odoslať faktúru"):(cz?"Připomínka platby":"Pripomienka platby");
  const cta=cz?"Otevřít v e-mailu":"Otvoriť v e-maile";
  const share=canShareFiles()?`<button class="btn btn-light" type="button" data-mail-share>${cz?"Sdílet PDF":"Zdieľať PDF"}</button>`:"";
  const note=publicInvoiceUrl(inv)
    ?(cz?"Zpráva se otevře ve vaší e-mailové aplikaci a odejde z vaší adresy. Odkaz vede na fakturu s PDF a QR platbou.":"Správa sa otvorí vo vašej e-mailovej aplikácii a odíde z vašej adresy. Odkaz vedie na faktúru s PDF a QR platbou.")
    :(cz?"Faktura se ještě synchronizuje, proto zpráva zatím nemá odkaz. Stáhněte PDF a přiložte ho.":"Faktúra sa ešte synchronizuje, preto správa zatiaľ nemá odkaz. Stiahnite PDF a priložte ho.");
  return `<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="reminderDialogTitle"><header class="dialog-head"><div><h2 id="reminderDialogTitle">${title}</h2></div><button class="close-button" type="button" id="closeDialog" aria-label="Zavrieť">×</button></header><form id="reminderForm"><div class="form-body"><div class="form-grid"><div class="field full"><label>${cz?"E-mail odběratele":"E-mail odberateľa"}<input type="email" name="to" required value="${email}" autocomplete="off"></label></div><div class="field full"><label>${cz?"Předmět":"Predmet"}<input name="subject" maxlength="240" value="${esc(subject)}" required></label></div><div class="field full"><label>${cz?"Zpráva":"Správa"}<textarea name="body" maxlength="12000" rows="8" required>${esc(body)}</textarea></label></div></div><p class="mail-note">${note}</p><p data-mail-status role="alert" hidden></p><div class="mail-extra"><button type="button" class="btn btn-light" data-mail-pdf>${cz?"Stáhnout PDF":"Stiahnuť PDF"}</button>${share}</div></div><footer class="dialog-foot"><button class="btn btn-light" type="button" id="cancelDialog">${cz?"Zrušit":"Zrušiť"}</button><button class="btn btn-primary" type="submit">${cta}</button></footer></form></section>`
}
function openInvoiceEmailDialog(inv,kind="reminder"){
  dialog.innerHTML=emailDialogMarkup(inv,kind);presentDialog();localizeDom();
  $("#closeDialog",dialog).onclick=()=>closeDialog();
  $("#cancelDialog",dialog).onclick=()=>closeDialog();
  const form=$("#reminderForm",dialog),cz=state.locale==="CZ";
  const status=$("[data-mail-status]",form),fields=form.elements,shareButton=$("[data-mail-share]",form);
  const report=message=>{status.textContent=message;status.hidden=false;status.scrollIntoView({block:"nearest"})};
  form.oninput=()=>{status.hidden=true};
  $("[data-mail-pdf]",form).onclick=()=>downloadInvoicePdf(inv);
  // Uloží zmenenú adresu odberateľa do faktúry, aby ostala aj pre ďalšie odoslanie.
  async function keepRecipient(email){
    if(!email||email===inv.customer_email)return true;
    if(!state.session||!supabaseClient){inv.customer_email=email;try{upsertLocal("invoices",inv)}catch{}return true}
    const {data,error}=await supabaseClient.from("invoices").update({customer_email:email}).eq("id",inv.id).eq("user_id",state.session.user.id).select("customer_email").single();
    if(error||data?.customer_email!==email)return false;
    inv.customer_email=email;upsertLocal("invoices",inv);return true
  }
  // Pripomienka sa eviduje vo chvíli, keď ju používateľ otvorí na odoslanie.
  async function markReminder(){
    if(kind!=="reminder")return;
    const sentAt=new Date().toISOString();
    try{
      if(state.session&&supabaseClient){const {error}=await supabaseClient.from("invoices").update({reminder_sent_at:sentAt}).eq("id",inv.id).eq("user_id",state.session.user.id);if(error)return}
      inv.reminder_sent_at=sentAt;upsertLocal("invoices",inv)
    }catch{}
  }
  // PDF sa pripraví vopred, aby zdieľanie ostalo priamou reakciou na ťuknutie.
  let pdfFile=null;
  if(shareButton){
    shareButton.disabled=true;
    downloadInvoicePdf(inv,false).then(async dataUri=>{
      if(!dataUri)return;
      const blob=await (await fetch(dataUri)).blob();
      pdfFile=new File([blob],`faktura-${plain(inv.number).replace(/[^a-zA-Z0-9._-]/g,"-")}.pdf`,{type:"application/pdf"});
      if(navigator.canShare?.({files:[pdfFile]}))shareButton.disabled=false;else shareButton.remove()
    }).catch(()=>shareButton.remove());
    shareButton.onclick=async()=>{
      if(!pdfFile)return;
      const subject=fields.subject.value.trim(),body=fields.body.value.trim();
      try{
        await navigator.share({files:[pdfFile],title:subject,text:body});
        await markReminder();
        closeDialog();
        notify(cz?"Faktura je připravená k odeslání.":"Faktúra je pripravená na odoslanie.",4000)
      }catch(error){if(error?.name!=="AbortError")report(cz?"Sdílení se nepodařilo. Použij Otevřít v e-mailu.":"Zdieľanie sa nepodarilo. Použi Otvoriť v e-maile.")}
    };
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const email=fields.to.value.trim(),subject=fields.subject.value.trim(),body=fields.body.value.trim();
    const draft=mailDraftUrl(email,subject,body);
    // Otvorenie pošty musí nasledovať hneď po kliknutí, preto sa uloženie
    // adresy a evidencia pripomienky dokončia až po ňom.
    closeDialog();
    const opener=document.createElement("a");
    opener.href=draft;opener.hidden=true;document.body.append(opener);opener.click();opener.remove();
    notify(cz?"Zpráva je připravená ve tvé poště.":"Správa je pripravená v tvojej pošte.",4000);
    if(!await keepRecipient(email))notify(cz?"Adresu se nepodařilo uložit do faktury.":"Adresu sa nepodarilo uložiť do faktúry.",5000);
    await markReminder();
    await waitForDialogBack();
    if(state.activeInvoice===inv&&!dialog.classList.contains("open"))openInvoiceDetail(inv.id)
  };
  if(window.matchMedia("(pointer:fine)").matches)(inv.customer_email?fields.subject:fields.to).focus()
}
async function sendInvoiceEmail(inv,overrides={}){
  const kind=overrides.kind==="invoice"?"invoice":"reminder",cz=state.locale==="CZ";
  const attempt=overrides.attempt||{};
  const messages={
    login:["Prihlás sa znova a zopakuj odoslanie.","Přihlas se znovu a opakuj odeslání."],
    pdf:["PDF sa nepodarilo pripraviť. E-mail neodišiel.","PDF se nepodařilo připravit. E-mail neodešel."],
    message:["Predmet môže mať najviac 240 znakov a správa 12 000.","Předmět může mít nejvýše 240 znaků a zpráva 12 000."],
    recipient_changed:["Adresa na faktúre sa zmenila. Otvor faktúru znova.","Adresa na faktuře se změnila. Otevři fakturu znovu."],
    recipient_invalid:["Skontroluj adresu odberateľa.","Zkontroluj adresu odběratele."],
    invoice_read:["Skontroluj synchronizáciu faktúry.","Zkontroluj synchronizaci faktury."],
    mail_config:["Správca musí nastaviť e-mailovú službu Resend.","Správce musí nastavit e-mailovou službu Resend."],
    mail_sender:["Resend odmietol odosielateľa. Skontroluj overenie domény a adresu odosielateľa.","Resend odmítl odesílatele. Zkontroluj ověření domény a adresu odesílatele."],
    rate_limit:["Limit správ bol prekročený. Skús to neskôr.","Limit zpráv byl překročen. Zkus to později."],
    mail_unknown:["Odoslanie sa nepotvrdilo. Pred ďalším pokusom over stav správy v Resend.","Odeslání se nepotvrdilo. Před dalším pokusem ověř stav zprávy v Resend."],
    mail_rejected:["Služba odmietla správu. Skontroluj adresu, text a prílohu.","Služba odmítla zprávu. Zkontroluj adresu, text a přílohu."]
  };
  function fail(code){
    const text=(messages[code]||messages.mail_rejected)[cz?1:0];
    if(overrides.report)overrides.report(text);else notify(text,7500);
    return false
  }
  if(!inv.customer_email)return fail("recipient_invalid");
  const {data:sessionData}=await supabaseClient.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(!token)return fail("login");
  let pdfBase64=null;
  if(overrides.attachPdf!==false){
    if(!attempt.pdfBase64){
      try{
        const dataUri=await downloadInvoicePdf(inv,false);
        const pdf=dataUri?.split("base64,")[1];
        if(!pdf?.startsWith("JVBERi0")||pdf.length>12000000)return fail("pdf");
        attempt.pdfBase64=pdf
      }catch{return fail("pdf")}
    }
    pdfBase64=attempt.pdfBase64;
  }
  if(overrides.current&&!overrides.current())return false;
  if(!attempt.requestId)attempt.requestId=crypto.randomUUID();
  let res,body;
  try{
    res=await timedFetch(`${SUPABASE_URL}/functions/v1/send-reminder`,{
      method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`},
      body:JSON.stringify({invoiceId:inv.id,locale:state.locale,kind,pdfBase64,attachPdf:!!pdfBase64,expectedRecipient:inv.customer_email.trim(),requestId:attempt.requestId,
        pdfFilename:`faktura-${plain(inv.number)}.pdf`,subject:overrides.subject,body:overrides.body})
    });
    body=await res.json();
  }catch{return fail("mail_unknown")}
  if(overrides.current&&!overrides.current())return false;
  if(!res.ok||body?.ok!==true){
    if(res.status===401)return fail("login");
    if(res.status===404)return fail("invoice_read");
    if(res.status===429)return fail("rate_limit");
    if(body?.code&&Object.hasOwn(messages,body.code))return fail(body.code);
    if(/resend_api_key/i.test(body?.error))return fail("mail_config");
    if(/domain|testing emails|not verified/i.test(body?.detail))return fail("mail_sender");
    return fail(res.ok||res.status>=500?"mail_unknown":"mail_rejected")
  }
  if(kind==="reminder"&&body.trackingSaved!==false&&body.sentAt){
    inv.reminder_sent_at=body.sentAt;
    try{upsertLocal("invoices",inv)}catch{}
  }
  notify(body.trackingSaved===false?(cz?"Připomínka odeslána. Čas se nepodařilo uložit.":"Pripomienka odoslaná. Čas sa nepodarilo uložiť."):t(kind==="invoice"?"emailSent":"reminderSent"),5000);
  if(state.activeInvoice&&String(state.activeInvoice.id)===String(inv.id))openInvoiceDetail(inv.id);
  return true
}
function renderUser(){const p=profileData(),email=state.session?.user?.email||p.email||"",name=p.company_name||email.split("@")[0]||"Načas",row=$(".user-row");if(row){$(".user-row strong").textContent=name;$(".user-row span").textContent=email;$(".user-row .avatar").textContent=name.split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase()}}
function closeProfileMenu({restoreFocus=false}={}){const menu=$("[data-profile-menu]"),button=$("[data-profile]");if(menu)menu.remove();button?.setAttribute("aria-expanded","false");if(restoreFocus)button?.focus()}
function toggleProfileMenu(){const button=$("[data-profile]"),actions=$(".top-actions");if(!button||!actions)return;closeNotificationMenuV5();const current=$("[data-profile-menu]");if(current){closeProfileMenu({restoreFocus:true});return}const p=profileData(),email=state.session?.user?.email||p.email||"",name=p.company_name||email.split("@")[0]||"Načas";actions.insertAdjacentHTML("beforeend",`<div class="profile-menu" id="profileMenu" data-profile-menu role="dialog" aria-label="${state.locale==="CZ"?"Nabídka účtu":"Ponuka účtu"}"><div class="profile-menu-head"><strong>${esc(name)}</strong><span>${esc(email||"Účet Načas")}</span></div><button type="button" data-profile-settings>Nastavenia účtu</button><button type="button" data-profile-logout>Odhlásiť sa</button></div>`);const menu=$("[data-profile-menu]");button.setAttribute("aria-expanded","true");menu?.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();closeProfileMenu({restoreFocus:true})}});$("[data-profile-settings]").onclick=()=>{closeProfileMenu();renderView("settings")};$("[data-profile-logout]").onclick=signOutAccount;menu?.addEventListener("focusout",event=>{
  if(event.relatedTarget&&!menu.contains(event.relatedTarget)&&event.relatedTarget!==button)closeProfileMenu()
});
requestAnimationFrame(()=>menu?.querySelector("[data-profile-settings]")?.focus({preventScroll:true}))}async function loadData(){renderAppLoading();try{await flushOutbox();state.invoices=await query("invoices");state.clients=await query("clients");state.items=await query("items");const profiles=await query("profiles"),localProfile=JSON.parse(localStorage.getItem(localKey("profile"))||"{}"),remoteProfile=state.session?(profiles.find(x=>x.id===state.session.user.id)||{}):{};state.profile=mergeLogoProfile(localProfile,remoteProfile);renderUser();renderView("dashboard")}finally{app?.removeAttribute("aria-busy");updateNetworkState(navigator.onLine?(readOutbox().length?"pending":"online"):"offline")}}

async function googleAuth(){const button=$("#googleAuth"),label=$("#googleAuthLabel"),original=label?.textContent||"";if(!supabaseClient){notify(state.locale==="CZ"?"P\u0159ipojen\u00ed k \u00fa\u010dtu se nena\u010d\u00edtalo. Obnov str\u00e1nku a zkus to znovu.":"Pripojenie k \u00fa\u010dtu sa nena\u010d\u00edtalo. Obnov str\u00e1nku a sk\u00fas to znova.");return}button.disabled=true;button.setAttribute("aria-busy","true");if(label)label.textContent=state.locale==="CZ"?"P\u0159esm\u011brov\u00e1n\u00ed\u2026":"Presmerovanie\u2026";try{const {error}=await supabaseClient.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.href.split(/[?#]/)[0]}});if(error)notify(authError(error),5200)}catch(error){console.error("google auth",error);notify(authError(error),5200)}finally{button.disabled=false;button.removeAttribute("aria-busy");if(label)label.textContent=original}}

function setLandingDemo(name){const target=$(`[data-demo-view="${name}"]`);if(!target)return;const current=$('[data-demo-view]:not([hidden])'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;$$('[data-demo-tab]').forEach(button=>{const active=button.dataset.demoTab===name;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1});const commit=()=>{if(current&&current!==target){current.hidden=true;current.classList.remove('is-leaving')}const card=$('.v4-product-card'),appPreview=card?.querySelector('.v4-app');if(appPreview)appPreview.hidden=name!=='overview';target.hidden=false;if(current!==target&&!reduced){target.classList.add('is-entering');requestAnimationFrame(()=>requestAnimationFrame(()=>target.classList.add('is-active')));setTimeout(()=>target.classList.remove('is-entering','is-active'),240)}};if(current&&current!==target&&!reduced){current.classList.add('is-leaving');setTimeout(commit,100)}else commit()}
function initLandingDemo(){document.documentElement.classList.add("v5-motion");const revealItems=$$("[data-v5-reveal]");if(revealItems.length&&"IntersectionObserver"in window&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");revealObserver.unobserve(entry.target)}}),{threshold:.14,rootMargin:"0px 0px -8%"});revealItems.forEach(item=>revealObserver.observe(item))}else revealItems.forEach(item=>item.classList.add("is-visible"));$$('[data-demo-tab]').forEach(button=>button.addEventListener('click',()=>setLandingDemo(button.dataset.demoTab)));$$('[data-demo-jump]').forEach(button=>button.addEventListener('click',()=>setLandingDemo(button.dataset.demoJump)));const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;$$('[data-scroll-target]').forEach(button=>button.addEventListener('click',()=>document.getElementById(button.dataset.scrollTarget)?.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'})));const proof=$('.v4-proof'),ledger=$('.v4-proof-ledger'),steps=$$('.v4-proof-ledger article');if(proof&&'IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.18,rootMargin:'0px 0px -10%'});observer.observe(proof)}else proof?.classList.add('is-visible');if(ledger&&steps.length){const setCurrentStep=index=>{steps.forEach((step,stepIndex)=>{const current=stepIndex===index;step.classList.toggle('is-current',current);if(current)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current')});ledger.style.setProperty('--proof-progress',String((index+1)/steps.length))};setCurrentStep(0);if(!reduced&&window.matchMedia('(min-width: 60.01rem)').matches&&'IntersectionObserver'in window){ledger.classList.add('is-motion-ready');const stepObserver=new IntersectionObserver(entries=>{const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(visible)setCurrentStep(steps.indexOf(visible.target))},{threshold:[.35,.55,.75],rootMargin:'-22% 0px -42% 0px'});steps.forEach(step=>stepObserver.observe(step))}else ledger.style.setProperty('--proof-progress','1')}const slot=$('#landingDemoQr');if(slot&&window.qrcode){try{const code=window.qrcode(0,'M');code.addData('SPD*1.0*ACC:CZ4730300000002585435016*AM:1240.00*CC:CZK*X-VS:20260024*MSG:Načas demo');code.make();slot.innerHTML=code.createSvgTag({cellSize:3,margin:6,scalable:true,alt:'Ukážkový QR kód platby',title:'QR platba 1 240 Kč'})}catch(error){console.error('landing demo qr',error)}}}function wire(){applyLocale();setMode("login");initLandingDemo();initCookieNotice();initIconObserver();document.querySelectorAll("[data-language]").forEach(b=>b.onclick=()=>{switchLocale(b.dataset.language)});$$("[data-contact-link],[data-help]").forEach(link=>link.addEventListener("click",showContact));$$("[data-contact-home]").forEach(link=>link.addEventListener("click",e=>{if(isContactRoute())leaveContact(e);else{e.preventDefault();show(landing)}}));window.addEventListener("popstate",()=>{if(dialog?.classList.contains("open"))closeDialog({fromHistory:true});else syncRoute()});$$("[data-auth]").forEach(b=>b.onclick=()=>{show(auth);setMode(b.dataset.auth)});$$("[data-auth-tab]").forEach(b=>b.onclick=()=>setMode(b.dataset.authTab));$("[data-back]")?.addEventListener("click",()=>show(landing));$("[data-scroll=features]")?.addEventListener("click",()=>$("#features").scrollIntoView({behavior:"smooth"}));$("#authForm").onsubmit=authSubmit;$("#googleAuth")?.addEventListener("click",googleAuth);$("#forgotPassword")?.addEventListener("click",resetPassword);$("[data-notification]")?.addEventListener("click",event=>{event.stopPropagation();toggleNotificationMenu()});$("[data-profile]")?.addEventListener("click",toggleProfileMenu);document.addEventListener("click",e=>{if(!e.target.closest?.("[data-profile]")&&!e.target.closest?.("[data-profile-menu]"))closeProfileMenu();if(!e.target.closest?.("[data-notification]")&&!e.target.closest?.("[data-notification-menu]"))closeNotificationMenuV5()});dialog?.addEventListener("click",e=>{if(e.target===dialog)closeDialog()});$$("[data-nav]").forEach(b=>b.onclick=()=>{$$("[data-nav]").forEach(x=>x.classList.toggle("active",x===b));b.dataset.nav==="invoices"?showInvoiceList():renderView(b.dataset.nav)});$("[data-logout]")?.addEventListener("click",signOutAccount);bindDashboard();syncRoute();initMobileRuntime();syncNotificationIndicatorV5()}
function renderAppStyles(){
  if(window.NACAS_APP_CSS&&!document.getElementById("nacas-app-style")){
    const style=document.createElement("style");
    style.id="nacas-app-style";
    style.textContent=window.NACAS_APP_CSS;
    document.head.appendChild(style)
  }
  const sidebar=$(".app .sidebar");
  if(sidebar&&!sidebar.querySelector(".mobile-nav-more")){
    sidebar.insertAdjacentHTML("beforeend",`<button class="mobile-nav-more" type="button" aria-expanded="false" aria-controls="mobileNavSheet"><span class="lang-sk">Viac</span><span class="lang-cz">Více</span></button><div class="mobile-nav-sheet" id="mobileNavSheet" aria-hidden="true"><button type="button" data-nav="reports"><span class="lang-sk">Štatistiky</span><span class="lang-cz">Statistiky</span></button><button type="button" data-nav="settings">Nastavenia</button><button type="button" data-help>Centrum pomoci</button></div>`)
  }
  const more=$(".mobile-nav-more"),sheet=$("#mobileNavSheet");
  const itemsTab=$('.side-nav [data-nav="items"]',sidebar);
  const financeTab=$('.side-nav [data-nav="reports"]',sidebar);
  if(itemsTab&&financeTab&&sheet){
    const mobileFinance=financeTab.cloneNode(true);
    mobileFinance.classList.add("mobile-finance-tab");
    itemsTab.after(mobileFinance);
    $('[data-nav="reports"]',sheet)?.replaceWith(itemsTab.cloneNode(true));
    itemsTab.classList.add("desktop-items-tab");
  }
  const close=()=>{more?.setAttribute("aria-expanded","false");sheet?.classList.remove("open");sheet?.setAttribute("aria-hidden","true")};
  more?.addEventListener("click",event=>{event.stopPropagation();const open=!sheet.classList.contains("open");sheet.classList.toggle("open",open);more.setAttribute("aria-expanded",String(open));sheet.setAttribute("aria-hidden",String(!open));if(open&&event.detail===0)sheet.querySelector("button")?.focus({preventScroll:true})});
  sheet?.addEventListener("click",event=>{if(event.target.closest("[data-nav],[data-help]"))close()});
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&sheet?.classList.contains("open")){close();more.focus()}
  });
  document.addEventListener("click",event=>{if(!event.target.closest(".mobile-nav-more,.mobile-nav-sheet"))close()});
  window.addEventListener("resize",()=>{if(innerWidth>=960)close()})
}function renderStyles(){document.head.insertAdjacentHTML("beforeend",`<style id="nacas-billing-style">.top-actions{position:relative}.profile-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:12;width:248px;padding:8px;border:1px solid var(--rule);border-radius:14px;background:var(--paper);box-shadow:0 16px 36px rgba(16,24,40,.12)}.profile-menu-head{display:grid;gap:3px;padding:10px 11px 12px;border-bottom:1px solid var(--rule);margin-bottom:5px}.profile-menu-head strong{color:var(--text);font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.profile-menu-head span{color:var(--muted);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.profile-menu button{display:flex;width:100%;min-height:40px;align-items:center;padding:0 11px;border:0;border-radius:9px;background:transparent;color:var(--text);font-size:14px;text-align:left}.profile-menu button:hover{background:var(--surface-soft)}.profile-menu [data-profile-logout]{color:var(--red)}.btn-small{min-height:36px;padding:0 12px;font-size:13px}.page-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.app-data-panel{margin-top:10px}.data-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;padding:26px}.data-card{padding:20px;border:1px solid var(--rule);border-radius:13px;background:var(--surface-subtle)}.data-card strong{font-size:17px}.data-card p{margin:7px 0 16px;color:var(--muted);line-height:1.7}.card-actions{display:flex;gap:14px}.danger{color:#b42318}.data-empty{padding:25px 26px;color:var(--muted)}.invoice-totals{border-left:1px solid var(--rule);padding:22px 24px;min-width:210px;background:var(--surface-subtle)}.invoice-totals>div{display:flex;justify-content:space-between;gap:20px;padding:6px 0;color:var(--muted)}.invoice-totals strong{color:var(--text)}.invoice-totals .total{margin-top:10px;padding-top:15px;border-top:1px solid var(--rule);font-size:17px;color:var(--text)}.line-items{border:1px solid var(--rule);border-radius:12px;overflow:hidden;background:#fff}.line-head,.line-row{display:grid;grid-template-columns:minmax(180px,2fr) 80px 80px 130px 110px 32px;gap:8px;align-items:center;padding:10px 12px}.line-head{background:#f5f7fa;color:var(--muted);font-size:12px;font-weight:700}.line-row{border-top:1px solid var(--rule)}.line-row input{min-width:0;height:40px;padding:0 9px;border:1px solid var(--control-rule);border-radius:8px;background:#fff;color:var(--text)}.line-total{font-size:14px;text-align:right}.line-remove{border:0;background:transparent;color:var(--muted);font-size:20px}.line-items>.text-button{margin:10px 12px}.compact-dialog{max-width:560px}.invoice-detail-grid{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:20px;align-items:start}.invoice-paper{position:relative;background:#fff;border:1px solid var(--rule);padding:34px;min-height:720px;color:#152238}.invoice-paper-head,.invoice-parties,.invoice-paper-bottom{display:flex;justify-content:space-between;gap:28px}.invoice-paper-head{border-bottom:1px solid var(--rule);padding-bottom:25px}.invoice-paper-head strong{display:block;font-size:21px}.invoice-paper-head span{display:block;color:var(--muted);font-size:12px;margin-top:4px}.invoice-logo{width:92px;height:42px;object-fit:contain;object-position:left center;margin-bottom:10px}.invoice-paper-meta{text-align:right}.invoice-paper-meta span,.invoice-parties small{font:600 11px/1.2 var(--font-mono);letter-spacing:.08em;color:var(--blue)}.invoice-paper-meta strong{font-size:24px;margin:6px 0}.invoice-paper-meta small{display:block;color:var(--muted);margin-top:3px}.invoice-parties{padding:26px 0}.invoice-parties>div{display:grid;gap:5px;min-width:0}.invoice-parties strong{font-size:15px}.invoice-parties span{font-size:13px;color:var(--muted)}.invoice-paper-table{width:100%;border-collapse:collapse;font-size:13px}.invoice-paper-table th{text-align:left;color:var(--muted);font-size:11px;padding:10px 8px;border-bottom:1px solid var(--rule)}.invoice-paper-table td{padding:12px 8px;border-bottom:1px solid var(--rule-faint)}.invoice-paper-table th:nth-child(n+2),.invoice-paper-table td:nth-child(n+2){text-align:right}.invoice-paper-bottom{align-items:flex-end;margin-top:34px}.invoice-payment{display:grid;gap:7px;font-size:13px;color:var(--muted)}.invoice-payment strong{color:var(--text)}.invoice-sums{display:grid;gap:7px;min-width:190px;font-size:13px;color:var(--muted)}.invoice-sums span,.invoice-sums b{display:flex;justify-content:space-between;gap:20px}.invoice-sums strong{color:var(--text)}.invoice-sums b{border-top:1px solid var(--rule);padding-top:10px;font-size:17px;color:var(--text)}.invoice-qr{display:grid;justify-items:center;gap:6px;font-size:11px;color:var(--muted)}.invoice-qr img{width:104px;height:104px}.invoice-stamp{position:absolute;right:32px;bottom:28px;width:100px;height:60px;object-fit:contain}.detail-side{padding:24px}.detail-side h2{margin:0 0 18px}.detail-side .field{display:grid;gap:7px}.detail-side select{width:100%;height:46px;border:1px solid var(--control-rule);border-radius:9px;padding:0 10px;background:#fff}.detail-note{color:var(--muted);font-size:13px;line-height:1.6}.detail-meta{display:grid;gap:16px;border-top:1px solid var(--rule);padding-top:18px;margin-top:20px}.detail-meta span{display:grid;gap:4px;color:var(--muted);font-size:12px}.detail-meta strong{font-size:14px;color:var(--text)}.report-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.report-card{padding:22px;border:1px solid var(--rule);background:#fff;border-radius:13px}.report-card span,.report-card small{display:block;color:var(--muted)}.report-card strong{display:block;font-size:28px;margin:8px 0}.report-panel{padding-bottom:24px}.report-bars{height:260px;display:flex;align-items:flex-end;gap:18px;padding:24px 28px 0}.report-bar{height:100%;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px}.report-bar strong{font-size:11px;color:var(--muted);font-weight:500;white-space:nowrap}.report-bar i{display:block;width:min(46px,100%);background:var(--blue);border-radius:7px 7px 2px 2px;min-height:8px}.report-bar span{font-size:12px;color:var(--muted)}.settings-form{display:grid;gap:25px;padding:26px;max-width:900px}.settings-section{display:grid;gap:16px}.settings-section h2{margin:0;font-size:18px}.settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.settings-grid label{display:grid;gap:7px;font-weight:600}.settings-grid .wide{grid-column:1/-1}.settings-grid input{height:46px;padding:0 12px;border:1px solid var(--control-rule);border-radius:9px;background:#fff;color:var(--text)}.settings-grid small{font-size:12px;color:var(--muted);font-weight:400}.asset-preview{display:flex;gap:24px;align-items:center;min-height:60px}.asset-preview img{max-width:150px;max-height:70px;object-fit:contain;border:1px solid var(--rule);padding:8px;background:#fff}.table-link{padding:0;border:0;background:transparent;color:var(--ink);font:600 15px inherit;text-decoration:underline;text-decoration-color:#b8c5dc;text-underline-offset:3px}.row-actions{white-space:nowrap}.row-actions .row-menu{margin-left:5px}.status{white-space:nowrap}@media(max-width:900px){.invoice-detail-grid{grid-template-columns:1fr}.invoice-paper-bottom{flex-wrap:wrap}.invoice-totals{border-left:0;border-top:1px solid var(--rule);min-width:0}.line-head,.line-row{grid-template-columns:minmax(140px,1.7fr) 64px 70px 110px 95px 28px;font-size:12px}}@media(max-width:720px){.page-actions{width:100%}.page-actions .btn{flex:1}.report-grid,.settings-grid{grid-template-columns:1fr}.settings-grid .wide{grid-column:auto}.invoice-paper{padding:20px}.invoice-paper-head,.invoice-parties,.invoice-paper-bottom{flex-direction:column}.invoice-paper-meta{text-align:left}.invoice-paper-table{min-width:620px}.invoice-paper{overflow:auto}.line-items{overflow:auto}.line-head,.line-row{min-width:650px}.invoice-totals{display:grid}.report-bars{gap:8px;padding-left:12px;padding-right:12px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}</style>`)}
/* Invoice document v2: currency-bound language, compact A4 layout and readable payment data. */
function invoiceLocale(inv={}){return String(inv.currency||"EUR").toUpperCase()==="CZK"?"CZ":"SK"}
function invoiceLabels(inv={}){return invoiceLocale(inv)==="CZ"?{
  locale:"cs-CZ",invoice:"FAKTURA",supplier:"DODAVATEL",customer:"ODB\u011aRATEL",issued:"Datum vystaven\u00ed",due:"Datum splatnosti",description:"Popis",quantity:"Mno\u017estv\u00ed",unitPrice:"Cena za jednotku",lineTotal:"Celkem",subtotal:"Mezisou\u010det",vat:"DPH",grandTotal:"CELKEM K \u00daHRAD\u011a",payment:"PLATEBN\u00cd \u00daDAJE",account:"\u010c\u00edslo \u00fa\u010dtu",iban:"IBAN",variable:"Variabiln\u00ed symbol",amount:"\u010c\u00e1stka",scan:"Naskenujte v bankovn\u00ed aplikaci",note:"Pozn\u00e1mka",noItems:"Faktura neobsahuje polo\u017eky",paid:"UHRAZENO",late:"PO SPLATNOSTI",waiting:"\u010cEK\u00c1 NA \u00daHRADU",page:"Strana",unit:"Jednotka"
}:{
  locale:"sk-SK",invoice:"FAKT\u00daRA",supplier:"DOD\u00c1VATE\u013d",customer:"ODBERATE\u013d",issued:"D\u00e1tum vystavenia",due:"D\u00e1tum splatnosti",description:"Popis",quantity:"Mno\u017estvo",unitPrice:"Cena za jednotku",lineTotal:"Spolu",subtotal:"Medzis\u00fa\u010det",vat:"DPH",grandTotal:"CELKOM NA \u00daHRADU",payment:"PLATOBN\u00c9 \u00daDAJE",account:"\u010c\u00edslo \u00fa\u010dtu",iban:"IBAN",variable:"Variabiln\u00fd symbol",amount:"Suma",scan:"Naskenujte v bankovej aplik\u00e1cii",note:"Pozn\u00e1mka",noItems:"Fakt\u00fara neobsahuje polo\u017eky",paid:"UHRADEN\u00c1",late:"PO SPLATNOSTI",waiting:"\u010cAK\u00c1 NA \u00daHRADU",page:"Strana",unit:"Jednotka"
}}
function invoiceDate(inv,value){if(!value)return "—";const iso=dateInput(value);if(!iso)return "\u2014";const [year,month,day]=iso.split("-").map(Number);return new Intl.DateTimeFormat(invoiceLabels(inv).locale,{day:"numeric",month:"numeric",year:"numeric"}).format(new Date(year,month-1,day))}
function invoiceMoney(inv,value){return new Intl.NumberFormat(invoiceLabels(inv).locale,{style:"currency",currency:inv.currency||"EUR",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)||0)}
function groupedIban(value){return String(value||"").replace(/\s+/g,"").replace(/(.{4})/g,"$1 ").trim()}
function quantityUnit(item={}){const value=Number(item.quantity);const quantity=Number.isFinite(value)?new Intl.NumberFormat("sk-SK",{maximumFractionDigits:3}).format(value):String(item.quantity||"");return [quantity,item.unit||"ks"].filter(Boolean).join(" ")}
function invoiceCustomer(inv){
  if(inv.client_id)return state.clients.find(c=>String(c.id)===String(inv.client_id))||{};
  const matches=state.clients.filter(c=>String(c.name).trim().toLowerCase()===String(inv.customer||"").trim().toLowerCase());
  return matches.length===1?matches[0]:{};
}
function localizeDom(){const toCz=state.locale==="CZ",map=new Map(appPhrases.map(([sk,cz])=>[toCz?sk:cz,toCz?cz:sk]));const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(node=>{if(node.parentElement?.closest("[data-document-locale],script,style,textarea,.invoice-paper,.user-row,.profile-menu-head,[data-open-invoice],.client-row-main,.record-copy,.cust-pop,[data-no-translate]"))return;const raw=node.nodeValue||"",trimmed=raw.trim();if(map.has(trimmed))node.nodeValue=raw.replace(trimmed,map.get(trimmed));else if(toCz)node.nodeValue=raw.replace(/^(\d+) faktúr v pracovnom priestore\.$/,(match,count)=>`${count} faktur v pracovním prostoru.`);else node.nodeValue=raw.replace(/^(\d+) faktur v pracovním prostoru\.$/,(match,count)=>`${count} faktúr v pracovnom priestore.`)});document.querySelectorAll("[placeholder],[aria-label]").forEach(el=>{if(el.closest("[data-document-locale]"))return;["placeholder","aria-label"].forEach(attr=>{const value=el.getAttribute(attr);if(value&&map.has(value))el.setAttribute(attr,map.get(value))})})}
function invoiceDocument(inv,items,profile=null){
  const p=profile||profileData(),label=invoiceLabels(inv),customer=invoiceCustomer(inv),storedAccount=inv.iban||p.iban||"",meta=paymentMeta(inv),iban=meta.iban||paymentIban(storedAccount),accountDisplay=displayAccount(storedAccount),qrName=meta.format==="pay"?"PAY by square":"QR Platba",status=inv.status==="paid"?label.paid:inv.status==="late"?label.late:label.waiting;
  const supplierAddress=[[p.address,p.zip,p.city].filter(Boolean).join(", "),p.country].filter(Boolean);
  const customerAddress=[[customer.address,customer.zip,customer.city].filter(Boolean).join(", "),customer.country].filter(Boolean);
  const ids=(record={})=>[record.ico&&`I\u010cO: ${record.ico}`,record.dic&&`DI\u010c: ${record.dic}`,record.ic_dph&&`I\u010c DPH: ${record.ic_dph}`].filter(Boolean).join(" \u00b7 ");
  return `<article class="invoice-paper invoice-paper-v2 tpl-${["classic","modern","minimal"].includes(p.invoice_template)?p.invoice_template:"classic"}" id="invoiceDocument" data-document-locale="${invoiceLocale(inv)}"><header class="invoice-paper-head"><div class="invoice-brand-lockup"><img class="invoice-nacas-mark" src="${esc(window.NACAS_BRAND_ICON||"")}" alt="Načas">${p.logo_data?`<img class="invoice-logo" src="${esc(p.logo_data)}" alt="Logo ${esc(p.company_name||"")}">`:""}</div><div class="invoice-paper-meta"><span>${label.invoice}</span><strong>${esc(inv.number)}</strong><div class="invoice-meta-dates"><small>${label.issued}: <b>${invoiceDate(inv,inv.issued_on)}</b></small><small>${label.due}: <b>${invoiceDate(inv,inv.due_on)}</b></small></div><em class="invoice-status invoice-status-${esc(inv.status||"waiting")}">${status}</em></div></header><div class="invoice-parties"><div><small>${label.supplier}</small><strong>${esc(p.company_name||p.full_name||"")}</strong>${supplierAddress.map(x=>`<span>${esc(x)}</span>`).join("")}<span>${esc(ids(p))}</span><span>${esc([p.email,p.phone].filter(Boolean).join(" \u00b7 "))}</span></div><div><small>${label.customer}</small><strong>${esc(inv.customer)}</strong>${customerAddress.map(x=>`<span>${esc(x)}</span>`).join("")}<span>${esc(ids(customer))}</span><span>${esc(inv.customer_email||customer.email||"")}</span></div></div><table class="invoice-paper-table"><thead><tr><th>${label.description}</th><th>${label.quantity}</th><th>${label.unitPrice}</th><th>${label.lineTotal}</th></tr></thead><tbody>${(items.length?items:[{description:label.noItems,quantity:"",unit_price:"",total:""}]).map(x=>`<tr><td data-label="${label.description}">${esc(x.description||label.noItems)}</td><td data-label="${label.quantity}">${x.quantity===""?"":esc(quantityUnit(x))}</td><td data-label="${label.unitPrice}">${x.unit_price===""?"":invoiceMoney(inv,x.unit_price)}</td><td data-label="${label.lineTotal}">${x.total===""?"":invoiceMoney(inv,x.total)}</td></tr>`).join("")}</tbody></table><div class="invoice-summary"><div class="invoice-payment"><small>${label.payment}</small><span><i>${label.account}</i><strong>${esc(accountDisplay||"\u2014")}</strong></span><span><i>${label.iban}</i><strong>${esc(groupedIban(iban)||"\u2014")}</strong></span><span><i>${label.variable}</i><strong>${esc(inv.variable_symbol||inv.number)}</strong></span>${inv.note?`<p><b>${label.note}</b>${esc(inv.note)}</p>`:""}</div><div class="invoice-sums"><span>${label.subtotal}<strong>${invoiceMoney(inv,inv.subtotal??inv.amount)}</strong></span><span>${label.vat} ${esc(inv.vat_rate||0)} %<strong>${invoiceMoney(inv,inv.vat_amount||0)}</strong></span><b>${label.grandTotal}<strong>${invoiceMoney(inv,inv.amount)}</strong></b></div>${inv.qr_enabled!==false?`<div class="invoice-qr" id="invoiceQr"><span>${qrName}</span></div>`:""}</div>${p.stamp_data?`<img class="invoice-stamp" src="${esc(p.stamp_data)}" alt="Pe\u010diatka">`:""}</article>`
}
async function downloadInvoicePdf(id,download=true){
  const inv=typeof id==="object"?id:state.invoices.find(x=>String(x.id)===String(id));
  if(!inv)return;
  const items=(await query("invoice_items")).filter(x=>String(x.invoice_id)===String(inv.id));
  if(!window.jspdf?.jsPDF)await window.nacasLoadPdf?.().catch(()=>{});
  if(!window.jspdf?.jsPDF){if(download){notify(state.locale==="CZ"?"PDF modul se nena\u010detl. Pou\u017eij tisk v prohl\u00ed\u017ee\u010di.":"PDF modul sa nena\u010d\u00edtal. Pou\u017ei tla\u010d v prehliada\u010di.");window.print()}return}
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4",compress:true}),p=profileData(),label=invoiceLabels(inv),customer=invoiceCustomer(inv);
  const template=["classic","modern","minimal"].includes(p.invoice_template)?p.invoice_template:"classic";
  const W=210,L=18,R=192,CW=174,CONTENT_BOTTOM=274,ink=[24,35,55],muted=[96,109,130],rule=[218,225,235],soft=[246,248,252],white=[255,255,255];
  const accent=template==="minimal"?ink:[29,78,216],signature=template==="minimal"?rule:[53,210,195];
  let pdfFont="helvetica",unicodePdf=false;
  try{const fonts=window.NACAS_PDF_FONTS;if(fonts?.regular&&fonts?.bold){pdf.addFileToVFS("NacasSans-Regular.ttf",fonts.regular);pdf.addFont("NacasSans-Regular.ttf","NacasSans","normal");pdf.addFileToVFS("NacasSans-Bold.ttf",fonts.bold);pdf.addFont("NacasSans-Bold.ttf","NacasSans","bold");pdfFont="NacasSans";unicodePdf=true}}catch(error){console.error("pdf font",error)}
  const pdfValue=value=>unicodePdf?String(value??""):plain(value);
  const setColor=color=>pdf.setTextColor(...color);
  const write=(value,x,y,size=9,style="normal",options={})=>{pdf.setFont(pdfFont,style==="bold"?"bold":"normal");pdf.setFontSize(size);setColor(options.color||ink);const text=pdfValue(value),lines=options.maxWidth?pdf.splitTextToSize(text,options.maxWidth):text;pdf.text(lines,x,y,{align:options.align||"left",baseline:"alphabetic"});return Array.isArray(lines)?lines.length:1};
  const fitImage=(data,x,y,maxW,maxH)=>{if(!data)return false;try{const props=pdf.getImageProperties(data),scale=Math.min(maxW/props.width,maxH/props.height);pdf.addImage(data,"PNG",x,y,props.width*scale,props.height*scale);return true}catch(error){console.error("pdf image",error);return false}};
  const brandMark=(x=L,y=13,size=11)=>{const left=x+size*.18,right=x+size*.72,mid=y+size*.48,bottom=y+size*.9,w=right-left;pdf.setLineCap("round");pdf.setLineJoin("round");pdf.setLineWidth(size*.11);pdf.setDrawColor(...accent);pdf.lines([[0,mid-bottom],[0,-size*.28,w,-size*.28,w,0],[0,bottom-mid]],left,bottom,[1,1],"S",false);pdf.setFillColor(...ink);pdf.circle(right,y+size*.12,size*.055,"F")};
  const statusText=inv.status==="paid"?label.paid:inv.status==="late"?label.late:label.waiting;
  const statusColors=template==="modern"
    ?(inv.status==="paid"?{fill:[21,118,83],text:white}:inv.status==="late"?{fill:[180,35,24],text:white}:{fill:accent,text:white})
    :(inv.status==="paid"?{fill:[234,247,241],text:[21,118,83]}:inv.status==="late"?{fill:[255,240,237],text:[180,35,24]}:{fill:[255,244,223],text:[160,98,11]});
  const drawContinuationHeader=()=>{brandMark(L,12,8);write(`${label.invoice} ${inv.number}`,L+12,18,8.5,"bold");pdf.setDrawColor(...rule);pdf.line(L,24,R,24);return 31};
  const newPage=()=>{pdf.addPage();return drawContinuationHeader()};
  const ensureSpace=(y,height)=>y+height>CONTENT_BOTTOM?newPage():y;
  brandMark();
  const logo=await imageToPng(p.logo_data,1200,500);fitImage(logo,L+17,12,29,13);
  write(label.invoice,R,15,7.2,"bold",{align:"right",color:muted});
  write(inv.number,R,24,15,"bold",{align:"right"});
  if(template==="minimal"){write(statusText,R,32.5,7,"bold",{align:"right",color:muted})}else{const pillW=Math.max(24,pdf.getTextWidth(pdfValue(statusText))+8);pdf.setFillColor(...statusColors.fill);pdf.roundedRect(R-pillW,28,pillW,6.5,3.25,3.25,"F");write(statusText,R-pillW/2,32.5,6.5,"bold",{align:"center",color:statusColors.text})}
  write(label.issued,111,15,6.8,"normal",{color:muted});write(invoiceDate(inv,inv.issued_on||inv.issued),111,20,8.2,"bold");
  write(label.due,111,27,6.8,"normal",{color:muted});write(invoiceDate(inv,inv.due_on||inv.due),111,32,8.2,"bold");
  pdf.setDrawColor(...rule);pdf.setLineWidth(.3);pdf.line(L,42,R,42);pdf.setDrawColor(...signature);pdf.setLineWidth(.9);pdf.line(L,42,L+18,42);
  write(label.supplier,L,51,7,"bold",{color:accent});write(label.customer,108,51,7,"bold",{color:accent});
  let supplierY=59,customerY=59;
  if(p.company_name||p.full_name)supplierY+=write(p.company_name||p.full_name,L,supplierY,10.5,"bold",{maxWidth:75})*4.3;
  const supplierLines=[ [p.address,p.zip,p.city].filter(Boolean).join(", "),p.country,p.ico?`I\u010cO: ${p.ico}`:"",p.dic?`DI\u010c: ${p.dic}`:"",p.ic_dph?`I\u010c DPH: ${p.ic_dph}`:"",[p.email||state.session?.user?.email,p.phone].filter(Boolean).join(" \u00b7 ")].filter(Boolean);
  supplierLines.forEach(line=>supplierY+=write(line,L,supplierY,7.8,"normal",{color:muted,maxWidth:75})*3.8);
  customerY+=write(inv.customer||"",108,customerY,10.5,"bold",{maxWidth:75})*4.3;
  const customerLines=[[customer.address,customer.zip,customer.city].filter(Boolean).join(", "),customer.country||"",customer.ico?`I\u010cO: ${customer.ico}`:"",customer.dic?`DI\u010c: ${customer.dic}`:"",customer.ic_dph?`I\u010c DPH: ${customer.ic_dph}`:"",inv.customer_email||customer.email||""].filter(Boolean);
  customerLines.forEach(line=>customerY+=write(line,108,customerY,7.8,"normal",{color:muted,maxWidth:75})*3.8);
  let y=Math.max(87,supplierY+4,customerY+4);
  if(y>205)y=newPage();
  const drawTableHeader=()=>{if(template==="minimal"){pdf.setDrawColor(...rule);pdf.setLineWidth(.3);pdf.line(L,y+8.5,R,y+8.5)}else{pdf.setFillColor(...soft);pdf.rect(L,y,CW,8.5,"F")}write(label.description,L+3,y+5.6,7,"bold",{color:muted});write(label.quantity,123,y+5.6,7,"bold",{align:"right",color:muted});write(label.unitPrice,158,y+5.6,7,"bold",{align:"right",color:muted});write(label.lineTotal,R-2,y+5.6,7,"bold",{align:"right",color:muted});y+=12};
  const newItemsPage=()=>{y=newPage();drawTableHeader()};
  drawTableHeader();
  const printableItems=items.length?items:[{description:label.noItems,quantity:"",unit_price:"",total:""}];
  printableItems.forEach(item=>{const desc=pdf.splitTextToSize(pdfValue(item.description||label.noItems),82),rowH=Math.max(9.5,desc.length*3.9+4);if(y+rowH>CONTENT_BOTTOM-8)newItemsPage();write(item.description||label.noItems,L+3,y+1.8,8.2,"normal",{maxWidth:82});if(item.quantity!=="")write(quantityUnit(item),123,y+1.8,8.2,"normal",{align:"right"});if(item.unit_price!=="")write(invoiceMoney(inv,item.unit_price),158,y+1.8,8.2,"normal",{align:"right"});if(item.total!=="")write(invoiceMoney(inv,item.total),R-2,y+1.8,8.2,"bold",{align:"right"});pdf.setDrawColor(...rule);pdf.setLineWidth(.25);pdf.line(L,y+rowH-2,R,y+rowH-2);y+=rowH});
  y=ensureSpace(y,35);
  const totalsY=y+4,totalsX=112;
  write(label.subtotal,totalsX,totalsY+5,7.8,"normal",{color:muted});write(invoiceMoney(inv,inv.subtotal??inv.amount),R,totalsY+5,8.2,"bold",{align:"right"});
  write(`${label.vat} ${Number(inv.vat_rate||0)} %`,totalsX,totalsY+12,7.8,"normal",{color:muted});write(invoiceMoney(inv,inv.vat_amount||0),R,totalsY+12,8.2,"bold",{align:"right"});
  pdf.setDrawColor(...rule);pdf.line(totalsX,totalsY+16,R,totalsY+16);write(label.grandTotal,totalsX,totalsY+24,8,"bold");if(template==="modern"){pdf.setFont(pdfFont,"bold");pdf.setFontSize(11);const totalW=pdf.getTextWidth(pdfValue(invoiceMoney(inv,inv.amount)))+10;pdf.setFillColor(238,242,255);pdf.roundedRect(R-totalW,totalsY+18.5,totalW,8.5,2,2,"F")}write(invoiceMoney(inv,inv.amount),R,totalsY+24,11,"bold",{align:"right",color:accent});
  let contentY=totalsY+31;
  const accountStored=inv.iban||p.iban||"",account=paymentIban(accountStored),accountDisplay=displayAccount(accountStored),model=inv.qr_enabled!==false?await qrMatrix(inv):null,paymentHeight=model?45:35;
  if(account||inv.variable_symbol||inv.qr_enabled!==false){contentY=ensureSpace(contentY,paymentHeight);pdf.setDrawColor(...rule);pdf.setLineWidth(.3);pdf.line(L,contentY,R,contentY);write(label.payment,L,contentY+7,7,"bold",{color:accent});let infoX=L;if(model){drawPdfQr(pdf,model,L,contentY+10,28);write(label.scan,L+14,contentY+41,6,"normal",{align:"center",color:muted,maxWidth:32});infoX=L+36}else if(inv.qr_enabled!==false)notify(qrIssueText(qrLastIssue||paymentMeta(inv).code),5600);const valueX=R;write(label.account,infoX,contentY+14,6.8,"normal",{color:muted});write(accountDisplay||"\u2014",valueX,contentY+14,8,"bold",{align:"right"});write(label.iban,infoX,contentY+21,6.8,"normal",{color:muted});write(groupedIban(account)||"\u2014",valueX,contentY+21,7.8,"bold",{align:"right"});write(label.variable,infoX,contentY+28,6.8,"normal",{color:muted});write(inv.variable_symbol||inv.number,valueX,contentY+28,8.4,"bold",{align:"right"});write(label.amount,infoX,contentY+35,6.8,"normal",{color:muted});write(invoiceMoney(inv,inv.amount),valueX,contentY+35,9,"bold",{align:"right",color:accent});contentY+=paymentHeight+4}
  if(inv.note){const noteLines=pdf.splitTextToSize(pdfValue(inv.note),150),noteHeight=9+noteLines.length*3.8;contentY=ensureSpace(contentY,noteHeight);write(label.note,L,contentY+3,6.8,"bold",{color:muted});write(inv.note,L,contentY+9,8,"normal",{maxWidth:150});contentY+=noteHeight}
  const stamp=await imageToPng(p.stamp_data,1000,600);if(stamp&&contentY+20<=CONTENT_BOTTOM)fitImage(stamp,145,contentY,38,19);
  const pages=pdf.getNumberOfPages();for(let page=1;page<=pages;page++){pdf.setPage(page);pdf.setDrawColor(...rule);pdf.setLineWidth(.25);pdf.line(L,281,R,281);const footer=[p.email||state.session?.user?.email,p.website].filter(Boolean).join("  \u00b7  ");if(footer)write(footer,L,287,6.8,"normal",{color:muted,maxWidth:125});write(`${label.page} ${page} / ${pages}`,R,287,6.8,"normal",{align:"right",color:muted})}
  if(download){const missing=[!p.company_name&&!p.full_name,!p.address,!p.ico&&!p.dic].filter(Boolean).length;if(missing)notify(invoiceLocale(inv)==="CZ"?"PDF je hotov\u00e9. Pro reprezentativn\u00ed doklad dopl\u0148te firemn\u00ed \u00fadaje v Nastaven\u00ed.":"PDF je hotov\u00e9. Pre reprezentat\u00edvny doklad dopl\u0148 firemn\u00e9 \u00fadaje v Nastaveniach.",5200)}
  pdf.setProperties({title:`${label.invoice} ${plain(inv.number)}`,subject:`${label.invoice} ${plain(inv.number)} - ${plain(inv.customer)}`,author:plain(p.company_name||p.full_name||""),creator:"Načas"});
  if(download){pdf.save(`faktura-${plain(inv.number)}.pdf`);return}
  return pdf.output("datauristring");
}
async function emailInvoice(inv){const email=inv.customer_email||"",cz=invoiceLocale(inv)==="CZ";if(!email){notify(cz?"Dopl\u0148te e-mail odb\u011bratele ve faktu\u0159e nebo kontaktu.":"Dopl\u0148 e-mail odberate\u013ea vo fakt\u00fare alebo v kontakte.");return}await downloadInvoicePdf(inv.id);const subject=cz?`Faktura ${inv.number} \u00b7 Na\u010das`:`Fakt\u00fara ${inv.number} \u00b7 Na\u010das`,body=cz?`Dobr\u00fd den,\n\nv p\u0159\u00edloze pos\u00edl\u00e1m fakturu ${inv.number} na \u010d\u00e1stku ${invoiceMoney(inv,inv.amount)}.\nVariabiln\u00ed symbol: ${inv.variable_symbol||inv.number}\n\nD\u011bkuji.`:`Dobr\u00fd de\u0148,\n\nv pr\u00edlohe posielam fakt\u00faru ${inv.number} na sumu ${invoiceMoney(inv,inv.amount)}.\nVariabiln\u00fd symbol: ${inv.variable_symbol||inv.number}\n\n\u010eakujem.`;window.location.href=`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}

/* Workflow v3: rich clients, dismissible first-run guide, duplication and deterministic invoice sync. */
iconPaths.copy='<path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z"/>';
var clientCopyV3={SK:{titleNew:"Prida\u0165 klienta",titleEdit:"Upravi\u0165 klienta",intro:"Kompletn\u00e9 faktura\u010dn\u00e9 \u00fadaje, ktor\u00e9 sa pri \u010fal\u0161ej fakt\u00fare doplnia automaticky.",identity:"Klient",identityDesc:"Firma, \u017eivnostn\u00edk alebo s\u00fakromn\u00e1 osoba.",contact:"Kontaktn\u00e9 \u00fadaje",contactDesc:"Kam m\u00e1 fakt\u00fara a komunik\u00e1cia smerova\u0165.",billing:"Faktura\u010dn\u00e1 adresa",billingDesc:"Adresa a identifik\u00e1tory zobrazovan\u00e9 na doklade.",delivery:"Dodacia adresa",deliveryDesc:"Vypl\u0148 iba vtedy, ak sa l\u00ed\u0161i od faktura\u010dnej.",notes:"Pozn\u00e1mka",notesDesc:"Intern\u00e9 inform\u00e1cie pre tvoju pr\u00e1cu.",name:"N\u00e1zov firmy alebo meno",contactPerson:"Kontaktn\u00e1 osoba",email:"Faktura\u010dn\u00fd e-mail",phone:"Telef\u00f3n",website:"Web",address:"Ulica a \u010d\u00edslo",city:"Mesto",zip:"PS\u010c",country:"Krajina",ico:"I\u010cO",dic:"DI\u010c",icdph:"I\u010c DPH",vat:"Platca DPH",vatHint:"Ozna\u010d, ak je klient registrovan\u00fd ako platca DPH.",differentDelivery:"Dodacia adresa je in\u00e1",deliveryName:"N\u00e1zov alebo pr\u00edjemca",info:"Info o klientovi",infoHint:"Intern\u00e1 pozn\u00e1mka, preferovan\u00fd kontakt alebo pokyny k faktur\u00e1cii.",save:"Ulo\u017ei\u0165 klienta",cancel:"Zru\u0161i\u0165",empty:"Zatia\u013e nem\u00e1\u0161 ulo\u017een\u00fdch klientov.",addFirst:"Prida\u0165 prv\u00e9ho klienta",subtitle:"Kompletn\u00e9 \u00fadaje pripraven\u00e9 pre ka\u017ed\u00fa \u010fal\u0161iu fakt\u00faru.",edit:"Upravi\u0165",remove:"Odstr\u00e1ni\u0165",noAddress:"Adresa nie je doplnen\u00e1",noContact:"Kontakt nie je doplnen\u00fd"},CZ:{titleNew:"P\u0159idat odb\u011bratele",titleEdit:"Upravit odb\u011bratele",intro:"Kompletn\u00ed faktura\u010dn\u00ed \u00fadaje, kter\u00e9 se u dal\u0161\u00ed faktury dopln\u00ed automaticky.",identity:"Odb\u011bratel",identityDesc:"Firma, \u017eivnostn\u00edk nebo soukrom\u00e1 osoba.",contact:"Kontaktn\u00ed \u00fadaje",contactDesc:"Kam m\u00e1 faktura a komunikace sm\u011b\u0159ovat.",billing:"Faktura\u010dn\u00ed adresa",billingDesc:"Adresa a identifik\u00e1tory zobrazovan\u00e9 na dokladu.",delivery:"Dodac\u00ed adresa",deliveryDesc:"Vypl\u0148 pouze tehdy, pokud se li\u0161\u00ed od faktura\u010dn\u00ed.",notes:"Pozn\u00e1mka",notesDesc:"Intern\u00ed informace pro tvoji pr\u00e1ci.",name:"N\u00e1zev firmy nebo jm\u00e9no",contactPerson:"Kontaktn\u00ed osoba",email:"Faktura\u010dn\u00ed e-mail",phone:"Telefon",website:"Web",address:"Ulice a \u010d\u00edslo",city:"M\u011bsto",zip:"PS\u010c",country:"Zem\u011b",ico:"I\u010cO",dic:"DI\u010c",icdph:"I\u010c DPH",vat:"Pl\u00e1tce DPH",vatHint:"Ozna\u010d, pokud je odb\u011bratel registrovan\u00fd jako pl\u00e1tce DPH.",differentDelivery:"Dodac\u00ed adresa je jin\u00e1",deliveryName:"N\u00e1zev nebo p\u0159\u00edjemce",info:"Info o odb\u011brateli",infoHint:"Intern\u00ed pozn\u00e1mka, preferovan\u00fd kontakt nebo pokyny k fakturaci.",save:"Ulo\u017eit odb\u011bratele",cancel:"Zru\u0161it",empty:"Zat\u00edm nem\u00e1\u0161 ulo\u017een\u00e9 odb\u011bratele.",addFirst:"P\u0159idat prvn\u00edho odb\u011bratele",subtitle:"Kompletn\u00ed \u00fadaje p\u0159ipraven\u00e9 pro ka\u017edou dal\u0161\u00ed fakturu.",edit:"Upravit",remove:"Odstranit",noAddress:"Adresa nen\u00ed dopln\u011bna",noContact:"Kontakt nen\u00ed dopln\u011bn"}};
function clientAddressV3(client={}){return [[client.address,client.zip,client.city].filter(Boolean).join(", "),client.country].filter(Boolean).join(" \u00b7 ")}
function clientDialogMarkupV3(record={}){var c=clientCopyV3[state.locale]||clientCopyV3.SK,delivery=Boolean(record.use_delivery_address);return `<section class="dialog client-dialog" role="dialog" aria-modal="true" aria-labelledby="clientDialogTitle"><header class="dialog-head client-dialog-head"><div><h2 id="clientDialogTitle">${record.id?c.titleEdit:c.titleNew}</h2><p>${c.intro}</p></div><button class="close-button" type="button" id="closeDialog" aria-label="${c.cancel}">\u00d7</button></header><form id="recordForm" class="client-form" data-table="clients" data-id="${esc(record.id||"")}"><div class="form-body client-form-body"><section class="client-form-section"><div class="client-section-intro"><h3>${c.identity}</h3><p>${c.identityDesc}</p></div><div class="client-fields"><label class="field-wide"><span>${c.name}</span><input name="name" value="${esc(record.name||"")}" autocomplete="organization" required></label><label><span>${c.contactPerson}</span><input name="contact_person" value="${esc(record.contact_person||"")}" autocomplete="name"></label></div></section><section class="client-form-section"><div class="client-section-intro"><h3>${c.contact}</h3><p>${c.contactDesc}</p></div><div class="client-fields"><label><span>${c.email}</span><input type="email" name="email" value="${esc(record.email||"")}" autocomplete="email"></label><label><span>${c.phone}</span><input name="phone" value="${esc(record.phone||"")}" autocomplete="tel" inputmode="tel"></label><label class="field-wide"><span>${c.website}</span><input name="website" value="${esc(record.website||"")}" autocomplete="url" inputmode="url" placeholder="www.firma.sk"></label></div></section><section class="client-form-section"><div class="client-section-intro"><h3>${c.billing}</h3><p>${c.billingDesc}</p></div><div class="client-fields"><label class="field-wide"><span>${c.address}</span><input name="address" value="${esc(record.address||"")}" autocomplete="street-address"></label><label><span>${c.city}</span><input name="city" value="${esc(record.city||"")}" autocomplete="address-level2"></label><label><span>${c.zip}</span><input name="zip" value="${esc(record.zip||"")}" autocomplete="postal-code"></label><label class="field-wide"><span>${c.country}</span><input name="country" value="${esc(record.country||(state.locale==="CZ"?"\u010cesko":"Slovensko"))}" autocomplete="country-name"></label><label><span>${c.ico}</span><input name="ico" value="${esc(record.ico||"")}" inputmode="numeric"></label><label><span>${c.dic}</span><input name="dic" value="${esc(record.dic||"")}"></label><label><span>${c.icdph}</span><input name="ic_dph" value="${esc(record.ic_dph||"")}"></label><label class="client-check"><input type="checkbox" name="vat_payer" ${record.vat_payer?"checked":""}><span><strong>${c.vat}</strong><small>${c.vatHint}</small></span></label></div></section><section class="client-form-section"><div class="client-section-intro"><h3>${c.delivery}</h3><p>${c.deliveryDesc}</p></div><div class="client-fields"><label class="client-check field-wide"><input type="checkbox" name="use_delivery_address" ${delivery?"checked":""}><span><strong>${c.differentDelivery}</strong></span></label><div class="client-delivery-fields field-wide" ${delivery?"":"hidden"}><label class="field-wide"><span>${c.deliveryName}</span><input name="delivery_name" value="${esc(record.delivery_name||"")}"></label><label class="field-wide"><span>${c.address}</span><input name="delivery_address" value="${esc(record.delivery_address||"")}"></label><label><span>${c.city}</span><input name="delivery_city" value="${esc(record.delivery_city||"")}"></label><label><span>${c.zip}</span><input name="delivery_zip" value="${esc(record.delivery_zip||"")}"></label><label class="field-wide"><span>${c.country}</span><input name="delivery_country" value="${esc(record.delivery_country||record.country||(state.locale==="CZ"?"\u010cesko":"Slovensko"))}"></label></div></div></section><section class="client-form-section"><div class="client-section-intro"><h3>${c.notes}</h3><p>${c.notesDesc}</p></div><div class="client-fields"><label class="field-wide"><span>${c.info}</span><textarea name="info" rows="4" placeholder="${c.infoHint}">${esc(record.info||"")}</textarea></label></div></section></div><footer class="dialog-foot"><button class="btn btn-light" type="button" id="cancelDialog">${c.cancel}</button><button class="btn btn-primary" type="submit">${c.save}</button></footer></form></section>`}
var baseOpenRecordDialogV3=openRecordDialog;
openRecordDialog=async function(table,id=null){if(table!=="clients")return baseOpenRecordDialogV3(table,id);var record=id?(state.clients||[]).find(x=>String(x.id)===String(id))||{}:{};dialog.innerHTML=clientDialogMarkupV3(record);presentDialog();const form=$("#recordForm",dialog),deliveryToggle=form.elements.use_delivery_address,deliveryFields=$(".client-delivery-fields",form);
  form.elements.name.pattern=".*\\S.*";
  form.addEventListener("input",e=>e.target.setCustomValidity?.(""));var syncDelivery=()=>{var enabled=Boolean(deliveryToggle?.checked);deliveryFields.hidden=!enabled;$$('input',deliveryFields).forEach(input=>input.disabled=!enabled)};deliveryToggle?.addEventListener("change",syncDelivery);syncDelivery();enhanceMobileForms(form);$("#closeDialog",dialog).onclick=()=>closeDialog();$("#cancelDialog",dialog).onclick=()=>closeDialog();form.onsubmit=async event=>{event.preventDefault();if(form.dataset.submitting==="true")return;if(!form.reportValidity())return;setFormBusy(form,true);const data=Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,String(v).trim()])),useDelivery=Boolean(data.use_delivery_address);var payload={name:String(data.name||"").trim(),contact_person:data.contact_person||null,email:data.email||null,phone:data.phone||null,website:data.website||null,address:data.address||null,city:data.city||null,zip:data.zip||null,country:data.country||null,ico:data.ico||null,dic:data.dic||null,ic_dph:data.ic_dph||null,vat_payer:Boolean(data.vat_payer),info:data.info||null,use_delivery_address:useDelivery,delivery_name:useDelivery?(data.delivery_name||null):null,delivery_address:useDelivery?(data.delivery_address||null):null,delivery_city:useDelivery?(data.delivery_city||null):null,delivery_zip:useDelivery?(data.delivery_zip||null):null,delivery_country:useDelivery?(data.delivery_country||null):null};try{await saveRecord("clients",payload,id)}finally{if(form.isConnected)setFormBusy(form,false)}}};
function renderClientsPageV3(page){var c=clientCopyV3[state.locale]||clientCopyV3.SK;page.innerHTML=pageHead(state.locale==="CZ"?"Kontakty":"Kontakty",state.locale==="CZ"?"Odb\u011bratel\u00e9":"Klienti",c.subtitle,`<button class="btn btn-primary" data-create="client">${c.titleNew}</button>`)+`<section class="panel app-data-panel client-directory">${state.clients.length?`<div class="client-list">${state.clients.map(client=>{var address=clientAddressV3(client),ids=[client.ico&&`I\u010cO ${client.ico}`,client.dic&&`DI\u010c ${client.dic}`,client.ic_dph&&`I\u010c DPH ${client.ic_dph}`].filter(Boolean).join(" \u00b7 "),contact=[client.contact_person,client.email,client.phone].filter(Boolean).join(" \u00b7 ");return `<article class="client-row"><div class="client-row-main"><strong>${esc(client.name)}</strong><span>${esc(address)}</span>${contact?`<small>${esc(contact)}</small>`:""}${client.website?`<small>${esc(client.website)}</small>`:""}${ids?`<small>${esc(ids)}</small>`:""}${client.info?`<p>${esc(client.info)}</p>`:""}</div><div class="client-row-actions"><button class="btn btn-light btn-small" data-edit-client="${esc(client.id)}">${c.edit}</button><button class="text-button danger" data-delete="clients" data-id="${esc(client.id)}">${c.remove}</button></div></article>`}).join("")}</div>`:`<div class="client-empty"><strong>${c.empty}</strong><p>${c.subtitle}</p></div>`}</section>`;bindView("clients")}
var baseRenderViewV3=renderView;
renderView=function(kind){if(kind==="clients"){var page=$(".page");if(!page)return;requestAnimationFrame(animateAppView);syncAppNavigation(kind);renderClientsPageV3(page);return}return baseRenderViewV3(kind)};

function duplicateInvoiceV3(id){return (async()=>{var source=state.invoices.find(x=>String(x.id)===String(id));if(!source)return;
const origin=location.href;
let lines;
try{lines=await invoiceLines(source.id)}catch{lineLoadError();return}
if(location.href!==origin||!state.invoices.includes(source)||dialog.classList.contains("open"))return;
const terms=Math.round((Date.parse(source.due_on)-Date.parse(source.issued_on))/86400000);
const due=new Date(today()+"T12:00:00");due.setDate(due.getDate()+(Number.isFinite(terms)&&terms>=0?terms:14));
var items=lines.map(item=>({description:item.description,quantity:item.quantity,unit:item.unit,unit_price:item.unit_price,total:item.total})),number=nextNumber(),clone={...source,id:null,number,variable_symbol:number,issued_on:today(),delivered_on:today(),due_on:dateInput(due),status:"waiting",created_at:null,paid_on:null,recurrence_id:source.is_recurring?(source.recurrence_id||source.id):null};dialog.innerHTML=invoiceFormMarkup(clone,items);$("#invoiceForm",dialog).dataset.copy="true";presentDialog();bindInvoiceForm($("#invoiceForm",dialog));localizeDom();notify(state.locale==="CZ"?"Kopie je p\u0159ipraven\u00e1. Zkontroluj \u010d\u00e1stku a polo\u017eky.":"K\u00f3pia je pripraven\u00e1. Skontroluj sumu a polo\u017eky.",4200)})()}
invoiceRows=function(list){var cz=state.locale==="CZ";return list.length?list.map(invoice=>{var status=invoice.status==="draft"?"Koncept":invoice.status==="paid"?(cz?"Uhrazen\u00e1":"Uhraden\u00e1"):invoice.status==="late"?"Po splatnosti":(cz?"\u010cek\u00e1 na \u00fahradu":"\u010cak\u00e1 na \u00fahradu");return `<tr${String(invoice.number||"").length>10?" data-long-number":""}><td><button class="table-link" data-open-invoice="${esc(invoice.id)}">${esc(invoice.number)}</button><small>${displayDate(invoice.issued_on||invoice.issued)}</small></td><td>${esc(invoice.customer)}</td><td><time datetime="${esc(dateInput(invoice.due_on||invoice.due))}" data-short="${esc(displayDate(invoice.due_on||invoice.due).replace(/\s/g,""))}">${displayDate(invoice.due_on||invoice.due)}</time></td><td class="amount">${money(invoice.amount,invoice.currency)}</td><td><div class="payment-state"><span class="status status-${invoice.status==='paid'?'paid':invoice.status==='late'?'late':'waiting'}">${status}</span>${quickPaymentButton(invoice)}</div></td><td class="row-actions"><button class="row-menu" data-edit-invoice="${esc(invoice.id)}" aria-label="${cz?'Upravit fakturu':'Upravi\u0165 fakt\u00faru'}" title="${cz?'Upravit':'Upravi\u0165'}">${vIcon('edit')}</button><button class="row-menu" data-duplicate-invoice="${esc(invoice.id)}" aria-label="${cz?'Duplikovat fakturu':'Duplikova\u0165 fakt\u00faru'}" title="${cz?'Duplikovat':'Duplikova\u0165'}">${vIcon('copy')}</button><button class="row-menu" data-invoice-pdf="${esc(invoice.id)}" aria-label="${cz?'St\u00e1hnout PDF':'Stiahnu\u0165 PDF'}" title="PDF">${vIcon('download')}</button></td></tr>`}).join(""):`<tr><td colspan="6" class="data-empty"><div class="invoice-empty"><span class="invoice-empty-icon">${vIcon('invoice')}</span><strong>${t('empty')}</strong><p>${cz?'Vystav prvn\u00ed doklad a m\u011bj p\u0159ehled o platb\u00e1ch na jednom m\u00edst\u011b.':'Vystav prv\u00fa fakt\u00faru a maj preh\u013ead o platb\u00e1ch na jednom mieste.'}</p><button class="btn btn-primary" data-create="invoice">${vIcon('plus')}${cz?'Vytvo\u0159it prvn\u00ed fakturu':'Vytvori\u0165 prv\u00fa fakt\u00faru'}</button></div></td></tr>`};
bindInvoiceRows=function(scope=document){$$("[data-quick-pay]",scope).forEach(button=>button.onclick=quickPayment);$$('[data-open-invoice]',scope).forEach(button=>button.onclick=()=>openInvoiceDetail(button.dataset.openInvoice));$$('[data-edit-invoice]',scope).forEach(button=>button.onclick=()=>openDialog(button.dataset.editInvoice));$$('[data-duplicate-invoice]',scope).forEach(button=>button.onclick=()=>duplicateInvoiceV3(button.dataset.duplicateInvoice));$$('[data-invoice-pdf]',scope).forEach(button=>button.onclick=()=>downloadInvoicePdf(button.dataset.invoicePdf));$$('[data-create="invoice"]',scope).forEach(button=>button.onclick=()=>openDialog())};
var baseRenderDashboardV3=renderDashboard;
renderDashboard=function(){baseRenderDashboardV3();var guide=$(".workspace-grid > aside.panel"),dismissed=readPreference(localKey("onboarding-dismissed"))==="true";if(!guide)return;guide.classList.add("onboarding-panel");if(state.invoices.length||dismissed){guide.hidden=true;return}var heading=$(".panel-head",guide);if(heading&&!$("[data-dismiss-onboarding]",guide))heading.insertAdjacentHTML("beforeend",`<button class="guide-dismiss" type="button" data-dismiss-onboarding aria-label="${state.locale==='CZ'?'Skr\u00fdt pr\u016fvodce':'Skry\u0165 sprievodcu'}" title="${state.locale==='CZ'?'Skr\u00fdt pr\u016fvodce':'Skry\u0165 sprievodcu'}">${vIcon('close')}</button>`);$("[data-dismiss-onboarding]",guide)?.addEventListener("click",()=>{localStorage.setItem(localKey("onboarding-dismissed"),"true");guide.classList.add("is-dismissing");setTimeout(()=>{guide.hidden=true},180)})};
saveInvoice=async function(inv,id=null){
  const form=$("#invoiceForm"),owner=localKey("invoices");
  if(state.invoices.some(x=>String(x.number).trim()===inv.number&&String(x.id)!==String(id))){
    const input=form?.elements.number;
    if(input){const details=input.closest("details");if(details)details.open=true;input.focus();input.select()}
    notify(financeText("Číslo faktúry už existuje.","Číslo faktury už existuje."));return null;
  }
  const existing=id?state.invoices.find(x=>String(x.id)===String(id)):null;
  if(id&&!existing){notify(t("error"));return null}
  const {items,...payload}=inv;
  payload.client_id=inv.client_id||null;
  payload.customer_email=inv.customer_email||null;
  payload.iban=inv.iban||null;
  payload.note=inv.note||null;
  payload.is_recurring=Boolean(inv.is_recurring);
  // A normal edit must never turn a paid invoice back into an unpaid one.
  payload.status=existing?.status||"waiting";
  if(payload.status==="late"&&payload.due_on>=today())payload.status="waiting";
  const advance=books.get(form?.dataset.prepaid);
  if(!id&&advance){
    if(advance.invoiceId||!advance.paid||advance.currency!==payload.currency||window.VystavFinance.toMinor(payload.amount)!==window.VystavFinance.toMinor(advance.amount)){
      notify(financeText('Záloha musí byť uhradená v rovnakej sume aj mene.','Záloha musí být uhrazená ve stejné částce i měně.'));return null;
    }
    payload.status='paid';payload.paid_on=advance.paidOn||today();payload.qr_enabled=false;
  }
  const invoiceId=id||uuid();
  const series=form?.dataset.series||existing?.recurrence_id;
  if(series||payload.is_recurring)payload.recurrence_id=series||invoiceId;
  const item={...existing,...payload,id:invoiceId,created_at:existing?.created_at||new Date().toISOString()};
  let pending=false;
  try{
    if(state.session&&(!navigator.onLine||pendingIdsV6("invoices").has(item.id)||pendingIdsV6("clients").has(item.client_id)))throw new Error("offline");
    if(state.session&&supabaseClient){
      const saved=await saveInvoiceRemoteAtomic(item.id,payload,items);
      if(!saved?.id)throw new Error("Invoice was not confirmed");
      Object.assign(item,saved);
    }
  }catch(error){
    if(owner!==localKey("invoices"))return null;
    if(!state.session||!isRetryableSyncError(error)){reportBackendErrorV6("save invoice",error);return null}
    if(!queueMutation({table:"invoices",id:item.id,kind:"upsert",mode:"upsert",payload,items}))return null;
    pending=true;
  }
  if(owner!==localKey("invoices"))return null;
  cacheInvoiceLines(item.id,items.map(line=>({...line,id:uuid(),invoice_id:item.id,created_at:item.created_at})));
  state.invoices=[item,...state.invoices.filter(row=>String(row.id)!==String(item.id))]
    .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));
  writeLocal("invoices",state.invoices);
  try{localStorage.setItem(localKey("onboarding-dismissed"),"true")}catch{}
  if(advance&&!id){
    try{await books.save({...advance,invoiceId:item.id})}
    catch{notify(financeText("Faktúra sa uložila, skontroluj párovanie zálohy.","Faktura se uložila, zkontroluj párování zálohy."))}
  }
  form?.dispatchEvent(new Event("invoice-saved"));
  const showDetail=Boolean(form?.isConnected);
  if(showDetail)closeDialog();
  return {item,pending,showDetail};
};
openInvoiceDetail=async function(id){var inv=state.invoices.find(x=>String(x.id)===String(id));if(!inv)return;state.activeInvoice=inv;const revision=++detailRevision;
const page=$(".page"),cz=state.locale==="CZ";
syncAppNavigation("invoices");
// Keep the current screen in place while the invoice lines are loading.
page.setAttribute("aria-busy","true");
let items;
try{items=await invoiceLines(inv.id)}
catch{
  if(revision!==detailRevision)return;
  page.dataset.kind="detail";
  page.removeAttribute("data-empty");
  page.removeAttribute("aria-busy");
  page.innerHTML=pageHead("",inv.number,financeText("Položky sa nepodarilo načítať.","Položky se nepodařilo načíst."),`<button class="btn btn-light" data-back-invoices>${financeText("Faktúry","Faktury")}</button><button class="btn btn-primary" data-retry>${financeText("Skúsiť znova","Zkusit znovu")}</button>`);
  $("[data-back-invoices]",page).onclick=()=>renderView("invoices");
  $("[data-retry]",page).onclick=()=>openInvoiceDetail(id);
  return;
}
if(revision!==detailRevision||!state.invoices.includes(inv))return;
page.dataset.kind="detail";
page.removeAttribute("data-empty");
page.removeAttribute("aria-busy");
var isLate=invoiceStatus(inv)==="late";requestAnimationFrame(animateAppView);page.innerHTML=pageHead(cz?"Faktura":"Fakt\u00fara",inv.number,`${inv.customer} \u00b7 ${money(inv.amount,inv.currency)}`,`<button class="btn btn-light" data-back-invoices>${t('back')}</button><button class="btn btn-light" data-duplicate-detail>${vIcon('copy')}${cz?'Duplikovat':'Duplikova\u0165'}</button><button class="btn btn-light" data-edit-detail>${cz?'Upravit':'Upravi\u0165'}</button><button class="btn btn-light" data-email-detail>${t('email')}</button><button class="btn btn-light" data-copy-link-detail>${t('copyLink')}</button>${isLate?`<button class="btn btn-light" data-remind-detail>${t('remind')}</button>`:''}<button class="btn btn-primary" data-pdf-detail>${t('pdf')}</button><button class="btn btn-danger" data-delete-detail>${vIcon('trash')}${cz?'Odstranit':'Odstr\u00e1ni\u0165'}</button>`)+`<div class="invoice-detail-grid"><section>${invoiceDocument(inv,items)}</section><aside class="detail-side panel"><h2>${cz?'Stav faktury':'Stav fakt\u00fary'}</h2><label class="field">${cz?'Stav':'Stav'}<select id="detailStatus"><option value="draft" ${inv.status==="draft"?"selected":""}>Koncept</option><option value="waiting" ${inv.status==='waiting'?'selected':''}>${cz?'\u010cek\u00e1 na \u00fahradu':'\u010cak\u00e1 na \u00fahradu'}</option><option value="paid" ${inv.status==='paid'?'selected':''}>${cz?'Uhrazen\u00e1':'Uhraden\u00e1'}</option><option value="late" ${inv.status==='late'?'selected':''}>Po splatnosti</option></select></label><p class="detail-note">${cz?'Na\u010das ov\u011b\u0159\u00ed \u00fa\u010det a pou\u017eije spr\u00e1vn\u00fd form\u00e1t QR platby.':'Na\u010das over\u00ed \u00fa\u010det a pou\u017eije spr\u00e1vny form\u00e1t QR platby.'}</p><div class="detail-meta"><span>${cz?'Vystaven\u00e1':'Vystaven\u00e1'}<strong>${displayDate(inv.issued_on)}</strong></span><span>${cz?'Splatn\u00e1':'Splatn\u00e1'}<strong>${displayDate(inv.due_on)}</strong></span><span>${cz?'Variabiln\u00ed symbol':'Variabiln\u00fd symbol'}<strong>${esc(inv.variable_symbol||inv.number)}</strong></span>${inv.reminder_sent_at?`<span>${t('reminderSent')}<strong>${displayDate(inv.reminder_sent_at)}</strong></span>`:''}</div></aside></div>`;localizeDom();$("[data-back-invoices]",page).onclick=()=>renderView("invoices");$("[data-duplicate-detail]",page).onclick=()=>duplicateInvoiceV3(inv.id);$("[data-edit-detail]",page).onclick=()=>openDialog(inv.id);$("[data-email-detail]",page).onclick=()=>openInvoiceEmailDialog(inv,"invoice");$("[data-copy-link-detail]",page)?.addEventListener("click",()=>copyPublicInvoiceLink(inv));$("[data-remind-detail]",page)?.addEventListener("click",()=>openInvoiceEmailDialog(inv,"reminder"));$("[data-pdf-detail]",page).onclick=()=>downloadInvoicePdf(inv.id);$("[data-delete-detail]",page).onclick=()=>removeRecord("invoices",inv.id);$("#detailStatus",page).onchange=()=>updateInvoiceStatus(inv.id,$("#detailStatus",page).value);var slot=$("#invoiceQr",page);if(!slot||inv.qr_enabled===false)return;var qr=await qrData(inv),meta=paymentMeta(inv),qrName=meta.format==="pay"?"PAY by square":"QR Platba";if(slot.isConnected)slot.innerHTML=qr?`<img src="${esc(qr)}" alt="${qrName}"><span>${qrName}</span>`:`<span class="qr-error">${esc(qrIssueText(qrLastIssue||meta.code))}</span>`};
var baseSchemaNoticeV3=schemaNotice;
schemaNotice=function(error){if(/column|schema cache|does not exist|function public\\.save_invoice/i.test(String(error?.message||error)))return state.locale==="CZ"?"Spus\u0165 nejnov\u011bj\u0161\u00ed migraci ze slo\u017eky supabase/migrations v Supabase SQL Editoru.":"Spusti najnov\u0161iu migr\u00e1ciu z prie\u010dinka supabase/migrations v Supabase SQL Editore.";return baseSchemaNoticeV3(error)};
/* Product QA v4: functional periods, deterministic app copy and complete mobile navigation. */
var dashboardPeriodV4=6;
var runtimeCopyV4={
SK:{workspace:"Pracovný priestor",overview:"Prehľad",dashboardTitle:"Vitaj vo svojom priestore",dashboardIntro:"Tu začneš vystavovať faktúry, spravovať klientov a mať prehľad o platbách.",newInvoice:"Nová faktúra",income:"Príjmy tento mesiac",pending:"Čaká na úhradu",late:"Po splatnosti",success:"Úspešnosť úhrad",noInvoices:"Zatiaľ bez faktúr",noPending:"Žiadne neuhradené faktúry",noLate:"Žiadne faktúry po splatnosti",successHint:"Po vystavení faktúr sa tu zobrazí prehľad",incomeTitle:"Prehľad príjmov",incomeIntro:"Vývoj vystavených faktúr podľa mesiaca.",period6:"Posledných 6 mesiacov",period12:"Posledných 12 mesiacov",chartEmptyTitle:"Zatiaľ žiadne dáta",emptyChart:"Vývoj príjmov sa tu zobrazí, hneď ako vystavíš prvú faktúru.",start:"Začni tu",startIntro:"Vyber si, čo chceš urobiť.",quickInvoice:"Nová faktúra",quickInvoiceCopy:"Vyplň odberateľa a položky.",quickClient:"Pridať klienta",quickClientCopy:"Ulož si fakturačné údaje klienta.",quickItem:"Pridať položku",quickItemCopy:"Priprav si produkt alebo službu.",recent:"Posledné faktúry",recentIntro:"Naposledy vystavené doklady.",search:"Hľadať faktúru",showAll:"Zobraziť všetky",number:"Číslo faktúry",client:"Klient",due:"Splatnosť",amount:"Suma",status:"Stav",invoices:"Faktúry",clients:"Klienti",items:"Položky",reports:"Štatistiky",settings:"Nastavenia",help:"Centrum pomoci",more:"Viac",allDocs:"Všetky doklady",invoiceIntro:"Doklady, ktoré máš vystavené a sleduješ.",clientIntro:"Kompletné údaje pripravené pre každú ďalšiu faktúru.",itemIntro:"Produkty a služby pre rýchle faktúry.",reportIntro:"Vývoj vystavených dokladov a prijatých platieb.",saveCompany:"Uložiť zmeny",profileSettings:"Nastavenia účtu",logout:"Odhlásiť sa",chartSeries:"Vystavené faktúry"},
CZ:{workspace:"Pracovní prostor",overview:"Přehled",dashboardTitle:"Vítej ve svém prostoru",dashboardIntro:"Tady začneš vystavovat faktury, spravovat odběratele a mít přehled o platbách.",newInvoice:"Nová faktura",income:"Příjmy tento měsíc",pending:"Čeká na úhradu",late:"Po splatnosti",success:"Úspěšnost úhrad",noInvoices:"Zatím bez faktur",noPending:"Žádné neuhrazené faktury",noLate:"Žádné faktury po splatnosti",successHint:"Po vystavení faktur se tady zobrazí přehled",incomeTitle:"Přehled příjmů",incomeIntro:"Vývoj vystavených faktur podle měsíce.",period6:"Posledních 6 měsíců",period12:"Posledních 12 měsíců",chartEmptyTitle:"Zatím žádná data",emptyChart:"Vývoj příjmů se tady zobrazí, jakmile vystavíš první fakturu.",start:"Začni tady",startIntro:"Vyber si, co chceš udělat.",quickInvoice:"Nová faktura",quickInvoiceCopy:"Vyplň odběratele a položky.",quickClient:"Přidat odběratele",quickClientCopy:"Ulož si fakturační údaje odběratele.",quickItem:"Přidat položku",quickItemCopy:"Připrav si produkt nebo službu.",recent:"Poslední faktury",recentIntro:"Naposledy vystavené doklady.",search:"Hledat fakturu",showAll:"Zobrazit všechny",number:"Číslo faktury",client:"Odběratel",due:"Splatnost",amount:"Částka",status:"Stav",invoices:"Faktury",clients:"Odběratelé",items:"Položky",reports:"Statistiky",settings:"Nastavení",help:"Centrum nápovědy",more:"Více",allDocs:"Všechny doklady",invoiceIntro:"Doklady, které máš vystavené a sleduješ.",clientIntro:"Kompletní údaje připravené pro každou další fakturu.",itemIntro:"Produkty a služby pro rychlé faktury.",reportIntro:"Vývoj vystavených dokladů a přijatých plateb.",saveCompany:"Uložit změny",profileSettings:"Nastavení účtu",logout:"Odhlásit se",chartSeries:"Vystavené faktury"}
};
function setTextV4(selector,value,root=document){var node=$(selector,root);if(node&&value!=null)node.textContent=value}
function syncRuntimeCopyV4(){
  var c=runtimeCopyV4[state.locale]||runtimeCopyV4.SK,active=$('.side-nav [data-nav].active',app)?.dataset.nav||'dashboard';
  var navLabels={dashboard:c.overview,invoices:c.invoices,clients:c.clients,items:c.items,reports:financeText("Financie","Finance"),settings:c.settings};
  $$('[data-nav]',app).forEach(button=>{var count=$('.count',button),value=count?.textContent||'';button.textContent=navLabels[button.dataset.nav]||button.textContent;if(count){count.textContent=value;button.appendChild(count)}});
  setTextV4('.nav-label',c.overview,app);var navHead=$$('.nav-label',app);if(navHead[1])navHead[1].textContent=state.locale==='CZ'?'Nástroje':'Nástroje';
  setTextV4('[data-help]',c.help,app);setTextV4('.mobile-nav-more',c.more,app);
  setTextV4('.mobile-nav-sheet [data-help]',c.help,app);
  var breadcrumb=$('.breadcrumb',app);if(breadcrumb)breadcrumb.innerHTML=`${esc(c.workspace)} <span aria-hidden="true">/</span> <strong>${esc(navLabels[active]||c.overview)}</strong>`;
  if(active==='dashboard'){
    setTextV4('.page-intro h1',c.dashboardTitle,app);setTextV4('.page-intro p',c.dashboardIntro,app);setTextV4('#newInvoice',c.newInvoice,app);
    var metricNames=[c.income,c.pending,c.late,c.success],metricNotes=[c.noInvoices,c.noPending,c.noLate,c.successHint];$$('.metric',app).forEach((metric,index)=>{setTextV4('.metric-top > span:first-child',metricNames[index],metric);setTextV4('.metric-foot',metricNotes[index],metric)});
    var workPanels=$$('.workspace-grid > .panel',app),chartPanel=workPanels[0],quickPanel=workPanels[1];if(chartPanel){setTextV4('.panel-head h2',c.incomeTitle,chartPanel);setTextV4('.panel-head p',c.incomeIntro,chartPanel)}if(quickPanel){setTextV4('.panel-head h2',c.start,quickPanel);setTextV4('.panel-head p',c.startIntro,quickPanel);var quickCopy=[[c.quickInvoice,c.quickInvoiceCopy],[c.quickClient,c.quickClientCopy],[c.quickItem,c.quickItemCopy]];$$('.quick-item',quickPanel).forEach((item,index)=>{setTextV4('strong',quickCopy[index]?.[0],item);setTextV4('p',quickCopy[index]?.[1],item);var action=$('[data-quick]',item);if(action)action.setAttribute('aria-label',quickCopy[index]?.[0]||'')})}
    var invoicePanel=$('.invoice-panel',app);if(invoicePanel){setTextV4('.panel-head h2',c.recent,invoicePanel);setTextV4('.panel-head p',c.recentIntro,invoicePanel);var search=$('#search',invoicePanel);if(search)search.placeholder=c.search;setTextV4('#showAll',c.showAll,invoicePanel);var headers=[c.number,c.client,c.due,c.amount,c.status,''];$$('th',invoicePanel).forEach((th,index)=>th.textContent=headers[index]||'')}
  }else if(active==='invoices'&&!$('.invoice-detail-grid',app)){
    setTextV4('.page-intro h1',c.invoices,app);setTextV4('.page-intro p',c.invoiceIntro,app);setTextV4('[data-create="invoice"]',c.newInvoice,app);setTextV4('.app-data-panel .panel-head h2',c.allDocs,app);var invoiceSearch=$('#invoiceSearch',app);if(invoiceSearch)invoiceSearch.placeholder=window.innerWidth<520?(state.locale==="CZ"?"Číslo nebo odběratel":"Číslo alebo klient"):(state.locale==="CZ"?"Hledat podle čísla nebo odběratele":"Hľadať podľa čísla alebo klienta");var invoiceHeaders=[c.number,c.client,c.due,c.amount,c.status,''];$$('.invoice-table th',app).forEach((th,index)=>th.textContent=invoiceHeaders[index]||'')
  }else if(active==='items'){
    setTextV4('.page-intro h1',c.items,app);setTextV4('.page-intro p',c.itemIntro,app);setTextV4('[data-create="item"]',state.locale==='CZ'?'Nová položka':'Nová položka',app);var emptyItem=$('.data-empty',app);if(emptyItem&&!emptyItem.dataset.pro&&!state.items.length)emptyItem.textContent=state.locale==='CZ'?'Zatím nemáš žádné položky. Přidej první položku.':'Zatiaľ nemáš žiadne položky. Pridaj prvú položku.'
  }
  else if(active==='settings'){setTextV4('.page-intro h1',state.locale==='CZ'?'Firemní údaje':'Firemné údaje',app);setTextV4('.settings-form [type="submit"]',c.saveCompany,app)}
  setTextV4('[data-profile-settings]',c.profileSettings);setTextV4('[data-profile-logout]',c.logout);
  $$('button:not([type])',app).forEach(button=>{if(!button.closest('form'))button.type='button'});decorateUiIcons()
}
function dashboardMonthsV4(count){var now=new Date(),months=[];for(var index=count-1;index>=0;index--){var date=new Date(now.getFullYear(),now.getMonth()-index,1),key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`,matching=state.invoices.filter(invoice=>String(invoice.issued_on||'').slice(0,7)===key),values={EUR:matching.filter(invoice=>(invoice.currency||'EUR')==='EUR').reduce((sum,invoice)=>sum+Number(invoice.amount||0),0),CZK:matching.filter(invoice=>invoice.currency==='CZK').reduce((sum,invoice)=>sum+Number(invoice.amount||0),0)};months.push({key,label:new Intl.DateTimeFormat(state.locale==='CZ'?'cs-CZ':'sk-SK',{month:'short'}).format(date),values})}return months}
function renderDashboardChartV4(){var wrap=$('.workspace-grid > .panel .chart-wrap',app),button=$('#periodButton',app),c=runtimeCopyV4[state.locale]||runtimeCopyV4.SK;if(button){button.textContent=dashboardPeriodV4===12?c.period12:c.period6;button.setAttribute('aria-label',button.textContent);button.setAttribute('aria-pressed',dashboardPeriodV4===12?'true':'false')}if(!wrap)return;if(!state.invoices.length){wrap.innerHTML=`<div class="chart-empty">${esc(c.emptyChart)}</div>`;return}var months=dashboardMonthsV4(dashboardPeriodV4),max=Math.max(...months.map(month=>month.value),1);wrap.innerHTML=`<div class="chart" role="img" aria-label="${esc(c.chartSeries)}">${months.map(month=>`<div class="bar-group" title="${esc(month.label)} · ${esc(money(month.value))}"><i class="active" style="height:${Math.max(5,month.value/max*100)}%"></i><span>${esc(month.label)}</span></div>`).join('')}</div>`}
renderDashboardChartV4=function(){var wrap=$('.workspace-grid > .panel .chart-wrap',app),button=$('#periodButton',app),c=runtimeCopyV4[state.locale]||runtimeCopyV4.SK;if(button){button.textContent=dashboardPeriodV4===12?c.period12:c.period6;button.setAttribute('aria-label',button.textContent);button.setAttribute('aria-pressed',dashboardPeriodV4===12?'true':'false')}if(!wrap)return;if(!state.invoices.length){wrap.innerHTML=`<div class="chart-empty"><span class="chart-empty-icon">${vIcon('chart')}</span><strong>${esc(c.chartEmptyTitle)}</strong><p>${esc(c.emptyChart)}</p><button class="btn btn-light btn-small" type="button" data-chart-cta>${vIcon('plus')}${esc(c.newInvoice)}</button></div>`;$('[data-chart-cta]',wrap)?.addEventListener('click',()=>openDialog());return}var months=dashboardMonthsV4(dashboardPeriodV4),max=Math.max(...months.flatMap(month=>[month.values.EUR,month.values.CZK]),1);wrap.innerHTML=`<div class="chart chart-currencies" role="img" aria-label="${esc(c.chartSeries)}">${months.map(month=>`<div class="bar-group" title="${esc(month.label)} \u00b7 ${esc(money(month.values.EUR,'EUR'))} \u00b7 ${esc(money(month.values.CZK,'CZK'))}"><span class="currency-bars"><i class="active" style="height:${Math.max(3,month.values.EUR/max*100)}%" aria-hidden="true"></i><i class="czk" style="height:${Math.max(3,month.values.CZK/max*100)}%" aria-hidden="true"></i></span><span>${esc(month.label)}</span></div>`).join('')}</div><div class="chart-legend"><span><i></i>EUR</span><span><i class="czk"></i>CZK</span></div>`};var baseLocalizeDomV4=localizeDom;localizeDom=function(){baseLocalizeDomV4();syncRuntimeCopyV4()};
var baseRenderDashboardV4=renderDashboard;renderDashboard=function(){baseRenderDashboardV4();renderDashboardChartV4();syncRuntimeCopyV4();var button=$('#periodButton',app);if(button)button.onclick=()=>{dashboardPeriodV4=dashboardPeriodV4===6?12:6;renderDashboardChartV4()}};
/* Notification popover v5: actionable reminders with a real empty state. */
iconPaths.notification='<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z"/>';
var notificationCloseTimerV5=0;
function notificationItemsV5(){
  var todayValue=today(),todayDate=new Date(`${todayValue}T12:00:00`),cz=state.locale==="CZ";
  return pendingInvoices().filter(invoice=>invoice.due_on||invoice.due).map(invoice=>{
    var due=dateInput(invoice.due_on||invoice.due),dueDate=new Date(`${due}T12:00:00`),days=Math.round((dueDate-todayDate)/86400000),late=invoiceStatus(invoice)==="late";
    if(!late&&days>3)return null;
    return {
      id:invoice.id,
      kind:late?"late":"due",
      order:late?0:1,
      title:late?(cz?"Faktura je po splatnosti":"Faktúra je po splatnosti"):(days===0?(cz?"Faktura je splatná dnes":"Faktúra je splatná dnes"):(cz?"Blíží se splatnost":"Blíži sa splatnosť")),
      meta:`${invoice.number} · ${invoice.customer} · ${displayDate(due)}`
    }
  }).filter(Boolean).sort((a,b)=>a.order-b.order).slice(0,6)
}
function syncNotificationIndicatorV5(){
  var button=$("[data-notification]"),items=notificationItemsV5();
  if(!button)return;
  var dot=$(".notification-dot",button);
  if(items.length&&!dot)button.insertAdjacentHTML("beforeend",'<span class="notification-dot" aria-hidden="true"></span>');
  if(!items.length&&dot)dot.remove();
  var label=state.locale==="CZ"?"Oznámení":"Notifikácie";
  button.setAttribute("aria-label",items.length?`${label}: ${items.length}`:label);
  button.setAttribute("title",label)
}
function closeNotificationMenuV5({restoreFocus=false}={}){
  var panel=$("[data-notification-menu]"),button=$("[data-notification]");
  button?.setAttribute("aria-expanded","false");
  if(!panel){if(restoreFocus)button?.focus();return}
  panel.classList.remove("is-open");
  clearTimeout(notificationCloseTimerV5);
  notificationCloseTimerV5=setTimeout(()=>panel.remove(),180);
  if(restoreFocus)button?.focus()
}
function toggleNotificationMenu(){
  var button=$("[data-notification]"),actions=$(".top-actions");
  if(!button||!actions)return;
  var current=$("[data-notification-menu]");
  if(current?.classList.contains("is-open")){closeNotificationMenuV5({restoreFocus:true});return}
  if(current)current.remove();
  clearTimeout(notificationCloseTimerV5);
  closeProfileMenu();
  var items=notificationItemsV5(),cz=state.locale==="CZ",title=cz?"Oznámení":"Notifikácie";
  var content=items.length
    ?`<div class="notification-list" role="list">${items.map(item=>`<button type="button" class="notification-item notification-item-${item.kind}" data-notification-invoice="${esc(item.id)}" role="listitem"><span class="notification-item-mark" aria-hidden="true"></span><span><strong>${esc(item.title)}</strong><small>${esc(item.meta)}</small></span>${vIcon("arrow")}</button>`).join("")}</div>`
    :`<div class="notification-empty" role="status"><span class="notification-empty-icon">${vIcon("notification")}</span><strong>${cz?"Žádná nová oznámení":"Žiadne nové notifikácie"}</strong><p>${cz?"Důležité termíny a stav faktur se zobrazí tady.":"Dôležité termíny a stav faktúr sa zobrazia tu."}</p></div>`;
  actions.insertAdjacentHTML("beforeend",`<section class="notification-menu" id="notificationMenu" data-notification-menu role="dialog" aria-labelledby="notificationMenuTitle"><header><div><h2 id="notificationMenuTitle">${title}</h2>${items.length?`<span>${items.length}</span>`:""}</div><button type="button" class="notification-close" aria-label="${cz?"Zavřít oznámení":"Zavrieť notifikácie"}">${vIcon("close")}</button></header>${content}</section>`);
  var panel=$("[data-notification-menu]");
  button.setAttribute("aria-expanded","true");
  $(".notification-close",panel)?.addEventListener("click",()=>closeNotificationMenuV5({restoreFocus:true}));
  $$("[data-notification-invoice]",panel).forEach(item=>item.addEventListener("click",()=>{var id=item.dataset.notificationInvoice;closeNotificationMenuV5();openInvoiceDetail(id)}));
  panel.addEventListener("keydown",event=>{if(event.key==="Escape"){event.stopPropagation();closeNotificationMenuV5({restoreFocus:true})}});
  requestAnimationFrame(()=>requestAnimationFrame(()=>panel.classList.add("is-open")))
}
var baseRenderClientsPageV5=renderClientsPageV3;
renderClientsPageV3=function(page){
  baseRenderClientsPageV5(page);
  if(!state.clients.length){
    $(".page-intro [data-create='client']",page)?.remove();
    $$("[data-create='client']",page).forEach(button=>button.onclick=()=>openRecordDialog("clients"))
  }
};
var baseRenderViewNotificationsV5=renderView;
renderView=function(kind){
  var result=baseRenderViewNotificationsV5(kind);
  syncNotificationIndicatorV5();
  return result
};

/* Backend reliability v6: authoritative sync, atomic invoices and honest errors. */
function reportBackendErrorV6(scope,error){
  var message=String(error?.message||error||""),fingerprint=`${scope}:${error?.code||""}:${message}`;
  console.error(`backend ${scope}`,error);
  if(!navigator.onLine) updateNetworkState("offline");
  else if(readOutbox().length) updateNetworkState("pending");
  if(scope==="invoice status" || scope==="save contributions" || state.backendErrorFingerprint!==fingerprint){state.backendErrorFingerprint=fingerprint;notify(schemaNotice(error),5600)}
}
function pendingIdsV6(table){
  return new Set(readOutbox().filter(op=>op.table===table).map(op=>String(op.id)))
}
// Fetch complete lists even when the API caps a response at 1000 rows.
// Order by a unique second key to prevent gaps at page boundaries.
async function remoteRows(table,invoiceId){
  const batch=500, rows=[], owner=localKey(table);
  for(let offset=0;;offset+=batch){
    let request=supabaseClient.from(table).select("*");
    if(invoiceId!=null)request=request.eq("invoice_id",invoiceId);
    if(table==="profiles")request=request.eq("id",state.session.user.id);
    else request=request.order("created_at",{ascending:table==="invoice_items"});
    request=request.order("id",{ascending:true});
    const {data,error}=await request.range(offset,offset+batch-1);
    if(error)throw error;
    if(localKey(table)!==owner)throw new Error("Session changed");
    const page=data||[];
    rows.push(...page);
    if(page.length<batch)return rows;
  }
}
function mergeQueuedRows(table,rows){
  const merged=new Map(rows.map(item=>[String(item.id),item]));
  for(const op of readOutbox().filter(op=>op.table===table)){
    const id=String(op.id);
    if(op.kind==="delete"){merged.delete(id);continue}
    const item=readLocal(table).find(x=>String(x.id)===id);
    merged.set(id,{...item,...merged.get(id),...op.payload,id:op.id});
  }
  return [...merged.values()].filter(item=>!activeRemovals.has(ownerRecord(table,item.id)))
    .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));
}
query=async function(table){
  const owner=localKey(table),local=()=>mergeQueuedRows(table,readLocal(table));
  if(!state.session||!supabaseClient||!navigator.onLine)return local();
  try{
    const remote=await remoteRows(table);
    if(localKey(table)!==owner)throw new Error("Session changed");
    const list=mergeQueuedRows(table,remote);
    if(table!=="profiles")writeLocal(table,list);
    return list;
  }catch(error){
    if(localKey(table)!==owner)throw error;
    if(!isRetryableSyncError(error))throw error;
    state.staleData=true;
    updateNetworkState("stale");
    return local();
  }
};

// Invoice lines are a sequence, never a set keyed by description or amount.
// Preserve identical rows, and replace the whole sequence on an offline edit.
function cacheInvoiceLines(id,lines){
  const others=readLocal("invoice_items").filter(line=>String(line.invoice_id)!==String(id));
  writeLocal("invoice_items",[...lines,...others]);
}
async function invoiceLines(id){
  const same=line=>String(line.invoice_id)===String(id);
  const local=readLocal("invoice_items").filter(same);
  const pending=()=>readOutbox().find(op=>op.table==="invoices"&&String(op.id)===String(id)&&Array.isArray(op.items));
  if(pending())return pending().items;
  if(!state.session||!supabaseClient||!navigator.onLine){
    if(local.length)return local;
    throw new Error("Offline invoice unavailable");
  }
  try{
    const remote=await remoteRows("invoice_items",id);
    if(pending())return pending().items;
    if(remote.length && remote.every(row=>Number.isInteger(row.line_position))){
      const lines=remote.sort((a,b)=>a.line_position-b.line_position);
      cacheInvoiceLines(id,lines);
      return lines;
    }
    // Older schemas can give several lines the same transaction timestamp.
    // Reuse the saved local order only if every line matches, including multiplicity.
    const key=x=>JSON.stringify([x.description,Number(x.quantity),x.unit,Number(x.unit_price),Number(x.total)]);
    const groups=new Map();
    for(const line of remote){
      const k=key(line);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(line);
    }
    const ordered=local.length===remote.length?local.map(line=>groups.get(key(line))?.shift()):null;
    const lines=ordered?.every(Boolean)?ordered:remote;
    cacheInvoiceLines(id,lines);
    return lines;
  }catch(error){
    if(local.length&&isRetryableSyncError(error))return local;
    throw error;
  }
}
function lineLoadError(){
  notify(financeText("Položky faktúry sa nepodarilo načítať. Skontroluj pripojenie a skús to znova.","Položky faktury se nepodařilo načíst. Zkontroluj připojení a zkus to znovu."),5500);
}
saveInvoiceRemoteAtomic=async function(id,payload,items){
  if(!state.session||!supabaseClient)throw new Error("Authentication required");
  var {data,error}=await supabaseClient.rpc("save_invoice_with_items",{p_id:id,p_invoice:payload,p_items:items||[]});
  if(error)throw error;
  return data
};
// Rows are committed per account and per revision. A late server response
// must never remove an edit that the user queued while the request was in flight.
const syncTasks=new Map();
async function sendMutation(op,userId){
  const table=op.table;
  if(op.kind==="delete"){
    const {error}=await supabaseClient.from(table).delete().eq("id",op.id).eq("user_id",userId);
    if(error)throw error;
    return;
  }
  if(op.table==="invoices"&&Array.isArray(op.items)){
    const row=await saveInvoiceRemoteAtomic(op.id,op.payload,op.items);
    if(!row?.id)throw new Error("Invoice was not confirmed");
    if(state.session?.user.id!==userId)return;
    // Older versions of the RPC preserve paid_on on edit but do not write it on insert.
    if(Object.hasOwn(op.payload,"paid_on") && row.paid_on!==op.payload.paid_on){
      const {error}=await supabaseClient.from("invoices").update({paid_on:op.payload.paid_on})
        .eq("id",op.id).eq("user_id",userId).select("id").single();
      if(error)throw error;
      row.paid_on=op.payload.paid_on;
    }
    return row;
  }
  const payload=table==="profiles"?{...op.payload,id:userId}:{...op.payload,id:op.id,user_id:userId};
  let request=op.mode==="update"?supabaseClient.from(table).update(op.payload).eq("id",op.id):supabaseClient.from(table).upsert(payload,{onConflict:"id"});
  if(op.mode==="update"&&table!=="profiles")request=request.eq("user_id",userId);
  const {data,error}=await request.select().single();
  if(error)throw error;
  if(!data?.id)throw new Error("Update was not confirmed");
  return data;
}
flushOutbox=function(){
  if(!navigator.onLine||!state.session||!supabaseClient)return;
  const owner=outboxKey(),userId=state.session.user.id;
  if(syncTasks.has(owner))return syncTasks.get(owner);
  if(!readOutbox().length){updateNetworkState();return}
  const run=async()=>{
    updateNetworkState("syncing");
    const attempted=new Set();
    while(owner===outboxKey()&&navigator.onLine){
      const queue=readOutbox();
      const version=op=>op.revision||mutationKey(op)+":"+op.queued_at;
      const op=queue.find(item=>!attempted.has(version(item))&&
        !(item.table==="invoices"&&item.payload?.client_id&&queue.some(c=>c.table==="clients"&&c.id===item.payload.client_id)));
      if(!op)break;
      attempted.add(version(op));
      try{
        const saved=await sendMutation(op,userId);
        if(owner!==outboxKey())return;
        const live=readOutbox();
        if(!live.some(item=>version(item)===version(op)))continue;
        if(!writeOutbox(live.filter(item=>version(item)!==version(op))))break;
        if(saved&&op.table!=="profiles"){
          const current=state[op.table]?.find(item=>String(item.id)===String(op.id));
          if(current)Object.assign(current,saved);
          upsertLocal(op.table,saved);
        }
      }catch(error){
        if(owner!==outboxKey())return;
        reportBackendErrorV6("outbox",error);
        if(isRetryableSyncError(error))break;
      }
    }
    if(!readOutbox().length)state.backendErrorFingerprint="";
  };
  const task=run().catch(error=>{if(owner===outboxKey())reportBackendErrorV6("outbox",error)}).finally(()=>{
    syncTasks.delete(owner);
    if(owner===outboxKey())updateNetworkState();
  });
  syncTasks.set(owner,task);
  return task;
};

saveRecord=async function(table,payload,id=null){
  const owner=localKey(table),form=$("form",dialog);
  const previous=id?state[table].find(row=>String(row.id)===String(id)):null;
  if(id&&!previous){notify(t("error"));return}
  const item={created_at:new Date().toISOString(),...previous,id:id||uuid(),...payload};
  let pending=false;
  try{
    if(state.session&&(!navigator.onLine||pendingIdsV6(table).has(String(item.id))))throw new Error("offline");
    if(state.session&&supabaseClient){
      const request=id?supabaseClient.from(table).update(payload).eq("id",id).eq("user_id",state.session.user.id)
        :supabaseClient.from(table).upsert({...item,user_id:state.session.user.id},{onConflict:"id"});
      const {data,error}=await request.select().single();
      if(error)throw error;
      if(!data?.id)throw new Error("Save was not confirmed");
      Object.assign(item,data);
    }
  }catch(error){
    if(owner!==localKey(table))return;
    if(!state.session||!isRetryableSyncError(error)){reportBackendErrorV6(`save ${table}`,error);return}
    if(!queueMutation({table,id:item.id,kind:"upsert",mode:id?"update":"upsert",payload}))return;
    pending=true;
  }
  if(owner!==localKey(table))return;
  state[table]=[item,...state[table].filter(row=>String(row.id)!==String(item.id))]
    .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));
  writeLocal(table,state[table]);
  if(!form?.isConnected)return item;
  const onDashboard=table==="contributions" && $(".dashboard-insights");
  if(onDashboard)insightSelection.year=Number(item.paid_on.slice(0,4));
  const origin=location.hash;
  closeDialog();
  await waitForDialogBack();
  if(owner!==localKey(table)||location.hash!==origin||dialog.classList.contains("open"))return item;
  renderView(onDashboard?"dashboard":table==="contributions"?"reports":table);
  notify(pending?networkText("pending"):t("saved"));
  return item;
};
async function commitRemoval(table,id,leaving=false){
  const owner=localKey(table);
  try{
    if(state.session&&(leaving||!navigator.onLine||pendingIdsV6(table).has(String(id))))throw new Error("offline");
    if(state.session&&supabaseClient){
      const {error}=await supabaseClient.from(table).delete().eq("id",id).eq("user_id",state.session.user.id);
      if(error)throw error;
    }
  }catch(error){
    if(owner!==localKey(table))return false;
    if(!state.session||!isRetryableSyncError(error)){reportBackendErrorV6(`delete ${table}`,error);return false}
    if(!queueMutation({table,id,kind:"delete"}))return false;
    if(!leaving&&navigator.onLine)flushOutbox();
  }
  if(owner!==localKey(table))return false;
  removeLocal(table,id);
  if(table==="invoices")cacheInvoiceLines(id,[]);
  return true;
}
updateInvoiceStatus=async function(id,status,inline=false,paidDate=null){
  const inv=state.invoices.find(x=>String(x.id)===String(id)),key=ownerRecord("invoices",id);
  if(!inv||activePayments.has(key)||activeRemovals.has(key))return false;
  const paid_on=status==="paid"?(paidDate||inv.paid_on||today()):null;
  const payload={status,paid_on};
  activePayments.add(key);
  try{
    try{
      if(state.session&&(!navigator.onLine||pendingIdsV6("invoices").has(String(id))))throw new Error("offline");
      if(state.session&&supabaseClient){
        const {data,error}=await supabaseClient.from("invoices").update(payload).eq("id",id).eq("user_id",state.session.user.id).select("id").single();
        if(error)throw error;
        if(!data?.id)throw new Error("Payment was not confirmed");
      }
    }catch(error){
      if(key!==ownerRecord("invoices",id))return false;
      if(!state.session||!isRetryableSyncError(error)){reportBackendErrorV6("invoice status",error);return false}
      if(!queueMutation({table:"invoices",id,kind:"upsert",mode:"update",payload}))return false;
    }
    if(key!==ownerRecord("invoices",id)||!state.invoices.includes(inv))return false;
    Object.assign(inv,payload);
    writeLocal("invoices",state.invoices);
    syncNotificationIndicatorV5();
    if(!inline&&String(state.activeInvoice?.id)===String(id)){
      if(status!=="paid")notify(t("saved"));
      await openInvoiceDetail(id);
    }
    return true;
  }finally{activePayments.delete(key)}
};
function bindSettings(){
  var form=$("#settingsForm");initLogoLibrary(form);enhanceMobileForms(form);updateAccountHint(form);
  if(!form)return;
  form.elements.company_name.pattern=".*\\S.*";

  form?.elements?.iban?.addEventListener("input",()=>updateAccountHint(form));form?.elements?.account_country?.addEventListener("change",()=>updateAccountHint(form));
  form?.addEventListener("submit",async event=>{
    event.preventDefault();if(form.dataset.submitting==="true"||form.querySelector('[type=submit]').disabled)return;
    const finish=form.beginSave?.();
    setFormBusy(form,true);
    const owner=localKey("profile");
    try{
      var fields=Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,typeof v==="string"?v.trim():v]));fields.iban=storeAccount(fields.iban,fields.account_country);
      if(fields.iban&&!paymentIban(fields.iban,fields.account_country)){notify(qrIssueText("account"),5600);form.showField?.(form.elements.iban);form.elements.iban.focus();return}
      delete fields.account_country;fields.stamp_data=form.pendingStamp?.()??state.profile?.stamp_data??"";delete fields.stamp_file;
      if(owner!==localKey("profile"))return;
      var remoteError=null;
      try{
        if(state.session&&(!navigator.onLine||pendingIdsV6("profiles").has(state.session.user.id)))throw new Error("offline");
        if(state.session&&supabaseClient){var {error}=await supabaseClient.from("profiles").upsert({id:state.session.user.id,...fields});if(error)throw error}
      }catch(error){
        if(owner!==localKey("profile"))return;
        remoteError=error;
        if(state.session&&isRetryableSyncError(error)){if(!queueMutation({table:"profiles",id:state.session.user.id,kind:"upsert",mode:"upsert",payload:fields}))return}
        else if(state.session){reportBackendErrorV6("save profile",error);return}
      }
      if(owner!==localKey("profile"))return;
      state.profile={...state.profile,...fields};
      writeLocal("profile",state.profile);
      renderUser();
      if(finish&&!finish()){
        notify(financeText("Ďalšie zmeny ešte nie sú uložené.","Další změny ještě nejsou uložené."));
        return;
      }
      if(form.isConnected&&!form.dataset.forInvoice)invoiceLogoUI.refresh?.();
      if(form.isConnected && form.dataset.forInvoice==="new"){
        renderView("invoices");
        await openDialog();
      }else if(form.isConnected&&form.dataset.forInvoice==="document"){
        const id=form.dataset.returnInvoice;
        if(id&&state.invoices.some(i=>String(i.id)===id))await openInvoiceDetail(id);
        else renderView("invoices");
      }
      if(remoteError||!form.dataset.forInvoice)notify(remoteError?networkText("pending"):financeText("Zmeny sú uložené.","Změny jsou uložené."))
    }catch(error){if(owner===localKey("profile"))reportBackendErrorV6("save profile",error)}finally{if(form.isConnected)setFormBusy(form,false)}
  })
};
let loadRevision=0;
loadData=async function(){
  const owner=localKey("profile"),rev=++loadRevision;
  const current=()=>rev===loadRevision&&owner===localKey("profile");
  state.staleData=false;
  renderAppLoading();
  try{
    await flushOutbox();
    if(!current())return;
    const names=["invoices","clients","items","profiles","contributions"];
    const results=await Promise.allSettled(names.map(name=>query(name)));
    if(!current())return;
    let firstError;
    state.contributionsError=false;
    for(const [index,result] of results.entries()){
      const name=names[index];
      if(result.status==="fulfilled"){
        if(name!=="profiles")state[name]=result.value;
      }else{
        if(name==="contributions")state.contributionsError=true;
        else firstError??=result.reason;
        if(name!=="profiles")state[name]=mergeQueuedRows(name,readLocal(name));
        state.staleData=true;
      }
    }
    let localProfile={};
    try{localProfile=memoryCache.get(owner)||JSON.parse(localStorage.getItem(owner)||"{}")||{}}catch{}
    const remoteProfile=results[3].value?.find(p=>p.id===state.session?.user.id)||{};
    state.profile=mergeLogoProfile(localProfile,remoteProfile);
    if(state.session&&Object.keys(remoteProfile).length){
      writeLocal("profile",state.profile);
    }
    renderUser();renderView("dashboard");
    if(firstError)reportBackendErrorV6("load",firstError);
  }finally{if(current()){app?.removeAttribute("aria-busy");updateNetworkState()}}
};


function enhanceStaticA11y(){const tabs=$(".auth-tabs"),form=$("#authForm"),notification=$("[data-notification]"),profile=$("[data-profile]");tabs?.setAttribute("role","tablist");tabs?.setAttribute("aria-label",state.locale==="CZ"?"Zp\u016fsob p\u0159ihl\u00e1\u0161en\u00ed":"Sp\u00f4sob prihl\u00e1senia");$$("[data-auth-tab]",tabs||document).forEach(button=>{button.type="button";button.setAttribute("role","tab")});form?.setAttribute("aria-labelledby","authTitle");notification?.setAttribute("aria-haspopup","dialog");profile?.setAttribute("aria-haspopup","dialog");profile?.setAttribute("aria-controls","profileMenu");$$("button:not([type])").forEach(button=>button.type="button")}
var baseSetModeA11y=setMode;setMode=function(mode){baseSetModeA11y(mode);$$(".auth-tabs [data-auth-tab]").forEach(button=>{const active=button.dataset.authTab===mode;button.setAttribute("aria-selected",String(active));button.tabIndex=active?0:-1})};
var baseToggleNotificationA11y=toggleNotificationMenu;toggleNotificationMenu=function(){baseToggleNotificationA11y();const panel=$("[data-notification-menu]");if(panel)requestAnimationFrame(()=>$(".notification-close",panel)?.focus())};
/* Aging report + recurring-invoice nudge v7: pure client-side, no new backend calls. */
function agingBuckets(){
  const todayDate=Date.parse(today()),cz=state.locale==="CZ";
  const groups=[
    {key:"current",label:cz?"Do splatnosti":"Do splatnosti",items:[]},
    {key:"30",label:cz?"1–30 dní":"1–30 dní",items:[]},
    {key:"60",label:"31–60 dní",items:[]},
    {key:"90",label:cz?"60+ dní":"60+ dní",items:[]}
  ];
  state.invoices.filter(invoice=>!["paid","draft"].includes(invoice.status)).forEach(invoice=>{
    const due=invoice.due_on||invoice.due||today(),daysOverdue=Math.round((todayDate-Date.parse(due.slice(0,10)))/86400000);
    const bucket=!(daysOverdue>0)?groups[0]:daysOverdue<=30?groups[1]:daysOverdue<=60?groups[2]:groups[3];
    bucket.items.push(invoice)
  });
  return groups
}
function renderAgingPanel(){
  const grid=$("#agingGrid");if(!grid)return;
  const cz=state.locale==="CZ";
  grid.innerHTML=agingBuckets().map(group=>{
    const byCurrency={};
    group.items.forEach(invoice=>{const currency=invoice.currency||"EUR";byCurrency[currency]=(byCurrency[currency]||0)+Number(invoice.amount||0)});
    const amountText=Object.keys(byCurrency).length?Object.keys(byCurrency).map(currency=>money(byCurrency[currency],currency)).join(" + "):money(0);
    return `<div class="aging-bucket"><span>${esc(group.label)}</span><strong>${amountText}</strong><small>${group.items.length} ${cz?"faktur":"faktúr"}</small></div>`
  }).join("")
}
function recurringDueList(){
  return window.VystavFinance.recurringInvoices(state.invoices,today())
}
function renderRecurringNudge(){
  const panel=$("#recurringPanel"),rows=$("#recurringRows");if(!panel||!rows)return;
  const list=recurringDueList();
  panel.hidden=!list.length;
  if(!list.length){rows.innerHTML="";return}
  $("h2",panel).textContent=financeText("Opakované faktúry","Opakované faktury");
  const label=financeText("Vystaviť znova","Vystavit znovu");
  rows.innerHTML=list.map(invoice=>{
    const when=window.VystavFinance.nextInvoiceDate(invoice.issued_on||invoice.issued);
    return `<li><div><button type="button" class="repeat-source" data-open-invoice="${esc(invoice.id)}" data-no-translate>${esc(invoice.customer)}</button>
      <span>${esc(invoice.number)} · ${esc(money(invoice.amount,invoiceCurrency(invoice)))}</span></div>
      <time datetime="${when}">Termín ${displayDate(when)}</time>
      <button type="button" class="btn btn-light" data-duplicate-invoice="${esc(invoice.id)}" aria-label="${label} · ${esc(invoice.number)}">${label}</button></li>`
  }).join("");
  bindInvoiceRows(rows)
}
var baseRenderDashboardV7=renderDashboard;renderDashboard=function(){baseRenderDashboardV7();renderAgingPanel();renderRecurringNudge()};

function financeText(sk, cz){return state.locale==="CZ"?cz:sk}

function contributionKinds(){
  return {
    social:financeText("Sociálne poistenie","Sociální pojištění"),
    health:financeText("Zdravotné poistenie","Zdravotní pojištění"),
    other:financeText("Ostatné odvody","Ostatní odvody")
  };
}

/* Mena patrí ku konkrétnemu dokladu alebo platbe. */
const recordCurrency=record=>String(record?.currency||"").toUpperCase()==="CZK"?"CZK":String(record?.currency||"").toUpperCase()==="EUR"?"EUR":null;
const invoiceStatus=inv=>window.VystavFinance.invoiceStatus(inv,today());
const paymentDay=inv=>window.VystavFinance.paymentDay(inv);
const invoiceCurrency=invoice=>recordCurrency(invoice)||"EUR";
const contributionCurrency=record=>recordCurrency(record)||"CZK";
function domesticCurrency(){return defaultAccountCountry()==="CZ"?"CZK":"EUR"}
function paidInvoices(){return state.invoices.filter(i=>i.status==="paid")}
function pendingInvoices(){return state.invoices.filter(i=>["waiting","late"].includes(i.status))}

function openContribution(record=null,currency=record?contributionCurrency(record):domesticCurrency()){
  const kinds=contributionKinds();
  const title=record?financeText("Upraviť odvod","Upravit odvod"):financeText("Zapísať odvody","Zapsat odvody");
  dialog.innerHTML=`<section class="dialog compact-dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
    <header class="dialog-head"><h2 id="dialogTitle">${title}</h2><button class="close-button" type="button" id="closeDialog" aria-label="${financeText("Zavrieť","Zavřít")}">${vIcon("close")}</button></header>
    <form id="contributionForm">
      <div class="form-body"><div class="form-grid">
        <div class="field"><label>${financeText("Druh odvodu","Druh odvodu")}<select name="kind">${Object.entries(kinds).map(([key,label])=>`<option value="${key}" ${record?.kind===key?"selected":""}>${label}</option>`).join("")}</select></label></div>
        <div class="field"><label for="feeValue">${financeText("Suma","Částka")}</label><div class="fee-value"><input id="feeValue" name="amount" inputmode="decimal" maxlength="16" value="${esc(record?.amount??"")}" required><select name="currency" aria-label="${financeText("Mena odvodu","Měna odvodu")}"><option value="EUR" ${currency==="EUR"?"selected":""}>EUR</option><option value="CZK" ${currency==="CZK"?"selected":""}>CZK</option></select></div></div>
        <div class="field contribution-date">
          <label for="manualDate">${financeText("Dátum platby","Datum platby")}</label>
          <div class="date-entry">
            <input id="manualDate" name="manual_date" aria-describedby="dateError" inputmode="numeric" placeholder="DD.MM.RRRR" maxlength="14" autocomplete="off" required>
            <label class="date-picker">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18"/></svg>
              <input name="paid_on" type="date" aria-label="${financeText("Vybrať v kalendári","Vybrat v kalendáři")}" max="${today()}" value="${esc(record?.paid_on||today())}">
            </label>
          </div>
          <div id="dateError" role="alert"></div><div class="date-options"><button type="button" data-day="today">Dnes</button><button type="button" data-day="yesterday">${financeText("Včera","Včera")}</button><button type="button" data-day="previous">${financeText("Minulý mesiac","Minulý měsíc")}</button></div>
        </div>
        <div class="field"><label>${financeText("Poznámka (voliteľná)","Poznámka (volitelná)")}<input name="note" maxlength="200" value="${esc(record?.note||"")}"></label></div>
      </div></div>
      <footer class="dialog-foot"><button class="btn btn-light" type="button" id="cancelDialog">${financeText("Zrušiť","Zrušit")}</button><button class="btn btn-primary" type="submit">${financeText("Uložiť","Uložit")}</button></footer>
    </form>
  </section>`;
  presentDialog();
  $("#closeDialog",dialog).onclick=$("#cancelDialog",dialog).onclick=()=>closeDialog();
  const form=$("#contributionForm",dialog);
  const readDate=bindContributionDate(form);
  const amountInput=form.elements.amount;
  amountInput.oninput=()=>amountInput.setCustomValidity("");
  form.onsubmit=async event=>{
    event.preventDefault();
    if(!readDate())return;
    const data=new FormData(form);
    const raw=String(data.get("amount")).trim().replace(/\s/g,"").replace(",",".");
    const amount=Number(raw);
    if(!window.VystavFinance.validLineNumber(data.get("amount"))||amount<=0){
      amountInput.setCustomValidity(financeText("Zadaj kladnú sumu s najviac dvoma desatinnými miestami.","Zadej kladnou částku s nejvýše dvěma desetinnými místy."));
      amountInput.reportValidity();
      return;
    }
    if(!setFormBusy(form,true))return;
    try{
      const payload={kind:data.get("kind"),amount,paid_on:data.get("paid_on"),note:String(data.get("note")).trim(),currency:data.get("currency")};
      await saveRecord("contributions",payload,record?.id)
    }catch(error){reportBackendErrorV6("save contributions",error)}
    finally{if(form.isConnected)setFormBusy(form,false)}
  };
}

renderReports=function(page){
  const title=financeText("Financie","Finance");
  const records=state.contributions.slice().sort((a,b)=>b.paid_on.localeCompare(a.paid_on));
  const kinds=contributionKinds();
  const paid=paidInvoices().sort((a,b)=>paymentDay(b).localeCompare(paymentDay(a)));
  const pending=pendingInvoices();
  page.innerHTML=pageHead("",title,"")+`
    <dl class="finance-summary">
      <div><dt>${financeText("Príjem z faktúr","Příjem z faktur")}</dt><dd>${totalsMarkup(paid)}</dd></div>
      <div><dt>${financeText("Čaká na úhradu","Čeká na úhradu")}</dt><dd>${totalsMarkup(pending)}</dd></div>
      <div><dt>${financeText("Zapísané odvody","Zapsané odvody")}</dt><dd>${state.contributionsError?"—":totalsMarkup(records,contributionCurrency)}</dd></div>
    </dl>
    <div data-rate-note></div>
    <section class="panel finance-ledger" aria-labelledby="contributionsTitle">
      <header class="panel-head"><h2 id="contributionsTitle">Odvody</h2><button type="button" class="btn btn-primary" data-add-contribution ${state.contributionsError?"disabled":""}>${financeText("Zapísať odvody","Zapsat odvody")}</button></header>
      ${state.contributionsError?`<p class="finance-empty" role="status">${financeText("Odvody sa nepodarilo načítať.","Odvody se nepodařilo načíst.")}</p>`:records.length?`<ul class="finance-list">${records.map(record=>`<li>
        <div><strong>${kinds[record.kind]}</strong><span>${displayDate(record.paid_on)}${record.note?" · "+esc(record.note):""}</span></div>
        <strong class="finance-amount">${money(record.amount,contributionCurrency(record))}</strong>
        <div class="finance-row-actions">
          <button type="button" class="text-button" data-edit-contribution="${esc(record.id)}">${financeText("Upraviť","Upravit")}</button>
          <button type="button" class="text-button danger" data-delete-contribution="${esc(record.id)}">${financeText("Odstrániť","Odstranit")}</button>
        </div></li>`).join("")}</ul>`:`<p class="finance-empty">${financeText("Zatiaľ nemáš zapísané žiadne odvody.","Zatím nemáš zapsané žádné odvody.")}</p>`}
    </section>
    <section class="panel finance-ledger" aria-labelledby="incomeTitle">
      <header class="panel-head"><h2 id="incomeTitle">${financeText("Uhradené faktúry","Uhrazené faktury")}</h2></header>
      ${paid.length?`<ul class="finance-list">${paid.map(invoice=>`<li>
        <div><button type="button" class="table-link" data-open-invoice="${esc(invoice.id)}">${esc(invoice.number)}</button><span>${esc(invoice.customer)}</span><time datetime="${esc(paymentDay(invoice))}">${invoice.paid_on||invoice.paid_at?financeText("Uhradené","Uhrazeno"):financeText("Vystavené","Vystaveno")} ${displayDate(paymentDay(invoice))}</time></div>
        <strong class="finance-amount">${money(invoice.amount,invoiceCurrency(invoice))}</strong>
      </li>`).join("")}</ul>`:`<p class="finance-empty">${financeText(`Zatiaľ nemáš uhradené faktúry.`,`Zatím nemáš uhrazené faktury.`)}</p>`}
    </section>`;
  $("[data-add-contribution]",page).onclick=()=>openContribution();
  $$("[data-edit-contribution]",page).forEach(button=>button.onclick=()=>openContribution(records.find(record=>record.id===button.dataset.editContribution)));
  $$("[data-delete-contribution]",page).forEach(button=>button.onclick=async()=>{
    button.disabled=true;
    try{await removeRecord("contributions",button.dataset.deleteContribution)}
    catch(error){reportBackendErrorV6("delete contributions",error)}
    finally{if(button.isConnected)button.disabled=false}
  });
  bindInvoiceRows(page);
  localizeDom();
};

const renderOverviewWithDetails=renderDashboard;
renderDashboard=function(){
  renderOverviewWithDetails();
  const page=$(".app .page");
  if(!page)return;
  $(".workspace-grid > article",page)?.remove();
  const workspace=$(".workspace-grid",page);
  if(workspace&&$(":scope > aside",workspace)?.hidden)workspace.remove();
  const metrics=$(".metrics",page);
  const pending=pendingInvoices();
  if(metrics){
    metrics.outerHTML=`<dl class="finance-summary overview-summary">
      <div><dt>${financeText("Príjem z uhradených faktúr","Příjem z uhrazených faktur")}</dt><dd>${totalsMarkup(paidInvoices())}</dd></div>
      <div><dt>${financeText("Čaká na úhradu","Čeká na úhradu")}</dt><dd>${totalsMarkup(pending)}</dd></div>
      <div><dt>${financeText("Zapísané odvody","Zapsané odvody")}</dt><dd>${state.contributionsError?"—":totalsMarkup(state.contributions,contributionCurrency)}</dd></div>
    </dl>`;
    $(".overview-summary",page).insertAdjacentHTML("afterend",`<button type="button" class="text-button overview-finance-link" data-open-finance>${financeText("Otvoriť financie","Otevřít finance")}</button>`);
    $("[data-open-finance]",page).onclick=()=>renderView("reports");
  }
  const tableTools=$(".invoice-panel .table-tools",page);
  tableTools?.querySelectorAll("#search, [data-export]").forEach(element=>element.remove());
  const aging=$("#agingPanel",page);
  if(aging&&state.invoices.some(invoice=>invoice.status!=="paid")){
    const details=document.createElement("details");
    const summary=document.createElement("summary");
    details.className="overview-details";
    summary.textContent=financeText("Splatnosť faktúr","Splatnost faktur");
    aging.before(details);
    details.append(summary,aging);
  }else aging?.remove();
};

runtimeCopyV4.SK.dashboardTitle="Prehľad";
runtimeCopyV4.CZ.dashboardTitle="Přehled";
runtimeCopyV4.SK.dashboardIntro="";
runtimeCopyV4.CZ.dashboardIntro="";

const renderWorkspace=renderView;
renderView=function(kind){return renderWorkspace(kind==="contributions"?"reports":kind)};
let publicRevision=0;
async function renderPublicInvoice(token){
  const body=$("#publicInvoiceBody");if(!body)return;
  const revision=++publicRevision;
  const header=$("#publicInvoice .contact-nav");
  $("[data-public-pdf]",header)?.remove();
  const current=()=>revision===publicRevision&&invoiceRouteMatch()?.[1]===token;
  const message=text=>{
    body.innerHTML=`<p class="public-invoice-status" id="publicInvoiceTitle">${esc(text)}</p>`;
  };
  message(financeText("Načítavam faktúru…","Načítám fakturu…"));
  document.title=financeText("Načas | Faktúra","Načas | Faktura");
  try{
    if(!supabaseClient)throw new Error("offline");
    const {data,error}=await supabaseClient.rpc("get_public_invoice",{p_token:token});
    if(!current())return;
    if(error)throw error;
    if(!data?.invoice){message(financeText("Faktúra sa nenašla. Skontroluj odkaz.","Faktura nebyla nalezena. Zkontroluj odkaz."));return}
    const inv=data.invoice,items=data.items||[],profile=data.profile||{};
    const cz=invoiceLocale(inv)==="CZ";
    document.documentElement.lang=cz?"cs":"sk";
    const title=(cz?"Faktura ":"Faktúra ")+inv.number;
    document.title="Načas | "+title;
    const home=$("#publicInvoice .v5-brand");
    if(home)home.href=cz?"/":"/sk/";
    body.innerHTML=`<div class="shared-tools">
      <h1 id="publicInvoiceTitle">${esc(title)}</h1>
      <button type="button" class="btn btn-primary" data-public-pdf>${vIcon("download")}${cz?"Stáhnout PDF":"Stiahnuť PDF"}</button>
    </div>`+invoiceDocument(inv,items,profile);
    const button=$("[data-public-pdf]",body);
    header.appendChild(button);
    header.setAttribute("aria-label",cz?"Navigace faktury":"Navigácia faktúry");
    button.onclick=async()=>{
      button.disabled=true;
      try{await downloadInvoicePdf(inv,true,{token,items,profile})}
      catch{notify(cz?"PDF se nepodařilo připravit.":"PDF sa nepodarilo pripraviť.")}
      finally{button.disabled=false}
    };
    if(inv.status!=="paid"&&inv.qr_enabled!==false){
      const qr=await qrData(inv,profile).catch(()=>"");
      if(!current())return;
      const slot=$("#invoiceQr",body),meta=paymentMeta(inv,profile),qrName=meta.format==="pay"?"PAY by square":"QR Platba";
      if(slot)slot.innerHTML=qr?'<img src="'+esc(qr)+'" alt="'+qrName+'"><span>'+qrName+'</span>':'<span class="qr-error">'+(cz?"Použij údaje pro převod":"Použi údaje na prevod")+'</span>';
    }
  }catch(error){
    if(!current())return;
    message(financeText("Faktúru sa nepodarilo načítať.","Fakturu se nepodařilo načíst."));
    const retry=document.createElement("button");
    retry.className="btn btn-light";
    retry.textContent=financeText("Skúsiť znova","Zkusit znovu");
    retry.onclick=()=>renderPublicInvoice(token);
    body.append(retry);
  }
}
syncDocumentTitle();
var baseToggleProfileMenuV4=toggleProfileMenu;toggleProfileMenu=function(){
  baseToggleProfileMenuV4();
  const c=runtimeCopyV4[state.locale]||runtimeCopyV4.SK;
  setTextV4("[data-profile-settings]",c.profileSettings);
  setTextV4("[data-profile-logout]",c.logout);
};renderStyles();renderAppStyles();enhanceStaticA11y();wire();
/* UX declutter: first-run dashboard shows one clear path until the first invoice exists */
function syncDashboardEmpty(){const page=$(".page");if(!page)return;page.toggleAttribute("data-empty",!state.invoices.length&&Boolean($("#newInvoice",page)))}
{const baseMetricsEmpty=renderMetrics;renderMetrics=function(){baseMetricsEmpty.apply(this,arguments);syncDashboardEmpty()}}
{const baseViewEmpty=renderView;renderView=function(){$(".page")?.removeAttribute("data-empty");return baseViewEmpty.apply(this,arguments)}}
/* landing declutter: slim cookie notice fades on its own; privacy details open when linked */
function autoHideCookieNotice(){const n=$("#cookieNotice");if(!n)return;setTimeout(()=>{if(!n.hidden&&n.classList.contains("is-visible")){n.classList.remove("is-visible");setTimeout(()=>{n.hidden=true},280)}},12000)}
function openPrivacyDetails(){const d=$("#ochrana-udajov");if(d&&location.hash==="#ochrana-udajov")d.open=true}
autoHideCookieNotice();openPrivacyDetails();window.addEventListener("hashchange",openPrivacyDetails);$("a[href=\"#ochrana-udajov\"]")&&document.addEventListener("click",e=>{if(e.target.closest?.("a[href=\"#ochrana-udajov\"]")){const d=$("#ochrana-udajov");if(d)d.open=true}});
/* landing declutter: cookie notice fades on its own; privacy details open when linked */
function openPrivacyDetails(){const d=$("#ochrana-udajov");if(d&&location.hash==="#ochrana-udajov")d.open=true}
setTimeout(()=>{const n=$("#cookieNotice");if(n&&!n.hidden&&n.classList.contains("is-visible")){n.classList.remove("is-visible");setTimeout(()=>{n.hidden=true},280)}},12000);
openPrivacyDetails();window.addEventListener("hashchange",openPrivacyDetails);
document.addEventListener("click",e=>{if(e.target.closest?.('a[href="#ochrana-udajov"]')){const d=$("#ochrana-udajov");if(d)d.open=true}});

/* ---------- Detail faktúry: hlavné akcie navrchu, zvyšok v ponuke „Viac“ (štandard Fakturoid / iDoklad) ---------- */
const ux=(sk,cz)=>state.locale==="CZ"?cz:sk;
function closeActionMenus(except){$$(".action-menu:not([hidden])").forEach(menu=>{if(menu===except)return;menu.hidden=true;menu.previousElementSibling?.setAttribute("aria-expanded","false")})}
document.addEventListener("click",event=>{if(!event.target.closest(".action-more"))closeActionMenus()});
document.addEventListener("keydown",event=>{if(event.key==="Escape"){const open=$(".action-menu:not([hidden])");if(open){closeActionMenus();open.previousElementSibling?.focus()}}});
function enhanceInvoiceDetailUx(id){
  const inv=state.invoices.find(x=>String(x.id)===String(id)),page=$(".page"),intro=$(".page-intro",page);
  if(!inv||!intro||!$(".invoice-detail-grid",page))return;
  const pick=sel=>{const el=$(sel,intro);if(el)el.classList.remove("btn","btn-light","btn-primary","btn-danger","btn-small");return el};
  const back=pick("[data-back-invoices]"),pdf=pick("[data-pdf-detail]"),email=pick("[data-email-detail]"),edit=pick("[data-edit-detail]"),dup=pick("[data-duplicate-detail]"),link=pick("[data-copy-link-detail]"),remind=pick("[data-remind-detail]"),del=pick("[data-delete-detail]");
  const late=invoiceStatus(inv)==="late";
  const statusClass=inv.status==="paid"?"paid":late?"late":"waiting",statusText=inv.status==="paid"?ux("Uhradená","Uhrazená"):late?"Po splatnosti":inv.status==="draft"?ux("Koncept","Koncept"):ux("Čaká na úhradu","Čeká na úhradu");
  intro.classList.add("detail-intro");
  intro.innerHTML=`<div class="detail-title">
      <div class="detail-back"></div>
      <h1>${esc(ux("Faktúra","Faktura"))} ${esc(inv.number||"")}</h1>
      <p><span class="status status-${statusClass}">${esc(statusText)}</span><span>${esc(inv.customer||"")}</span><span class="detail-sum">${esc(money(inv.amount,inv.currency))}</span><span>${esc(ux("splatnosť","splatnost"))} ${esc(displayDate(inv.due_on))}</span></p>
    </div>
    <div class="page-actions detail-actions">
      <button type="button" class="btn ${inv.status==="paid"?"btn-light":"btn-primary"} detail-paid" data-toggle-paid>${vIcon("check")}<span>${inv.status==="paid"?ux("Označiť ako neuhradenú","Označit jako neuhrazenou"):ux("Označiť ako uhradenú","Označit jako uhrazenou")}</span></button>
      <span class="detail-slot-pdf"></span><span class="detail-slot-email"></span>
      <div class="action-more"><button type="button" class="btn btn-light" aria-haspopup="menu" aria-expanded="false">${vIcon("more")}<span>${esc(ux("Viac","Více"))}</span></button><div class="action-menu" role="menu" hidden></div></div>
    </div>`;
  if(back){back.className="back-link";back.innerHTML=`<span aria-hidden="true">←</span> ${esc(ux("Faktúry","Faktury"))}`;$(".detail-back",intro).append(back)}
  [[pdf,".detail-slot-pdf","download",ux("Stiahnuť PDF","Stáhnout PDF")],[email,".detail-slot-email","mail",ux("Poslať e-mailom","Odeslat e-mailem"),"E-mail"]].forEach(([el,slot,icon,label,short])=>{if(!el)return $(slot,intro).remove();el.className="btn btn-light";el.setAttribute("aria-label",label);el.innerHTML=`${vIcon(icon)}<span class="lbl-long">${esc(label)}</span>${short?`<span class="lbl-short">${esc(short)}</span>`:""}`;$(slot,intro).replaceWith(el)});
  const menu=$(".action-menu",intro);
  [[edit,"edit",ux("Upraviť","Upravit")],[dup,"copy",ux("Duplikovať","Duplikovat")],[link,"arrow",ux("Kopírovať verejný odkaz","Kopírovat veřejný odkaz")],[remind,"clock",ux("Poslať pripomienku","Poslat připomínku")],[del,"trash",ux("Odstrániť faktúru","Odstranit fakturu")]].forEach(([el,icon,label])=>{if(!el)return;el.className="action-item"+(icon==="trash"?" danger":"");el.setAttribute("role","menuitem");el.innerHTML=`${vIcon(icon)}<span>${esc(label)}</span>`;el.addEventListener("click",()=>closeActionMenus());menu.append(el)});
  const toggle=$(".action-more > button",intro);
  toggle.addEventListener("click",event=>{event.stopPropagation();const open=menu.hidden;closeActionMenus(menu);menu.hidden=!open;toggle.setAttribute("aria-expanded",String(open));if(open)$(".action-item",menu)?.focus()});
  menu.addEventListener("keydown",event=>{const items=$$(".action-item",menu),i=items.indexOf(document.activeElement);if(event.key==="ArrowDown"){event.preventDefault();items[(i+1)%items.length]?.focus()}if(event.key==="ArrowUp"){event.preventDefault();items[(i-1+items.length)%items.length]?.focus()}});
  $(".detail-side",page)?.classList.add("has-paid-toggle");const sideTitle=$(".detail-side h2",page);if(sideTitle)sideTitle.textContent=ux("Údaje faktúry","Údaje faktury");
  $("[data-toggle-paid]",intro).addEventListener("click",async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try{await updateInvoiceStatus(inv.id,inv.status==="paid"?"waiting":"paid")}
    finally{if(button.isConnected)button.disabled=false}
  });
}
openInvoiceDetail=(base=>async id=>{const task=base(id),revision=detailRevision;await task;if(revision===detailRevision)enhanceInvoiceDetailUx(id)})(openInvoiceDetail);

/* ---------- Zoznam faktúr: filtre podľa stavu s počtami ---------- */
let invoiceFilterUx="all", invoiceScope=null, invoiceQuery="";
const normalizeQuery=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function showInvoiceList(filter="all",scope=null){
  invoiceFilterUx=filter;invoiceScope=scope;invoiceQuery="";
  renderView("invoices");
}
function byInvoiceStatus(inv,key){
  const status=invoiceStatus(inv);
  if(key==="waiting")return status==="waiting"||status==="late";
  return key==="all"||key===status;
}
function scopedInvoices(){
  const q=normalizeQuery(invoiceQuery);
  return state.invoices.filter(inv=>{
    if(invoiceScope?.month&&paymentDay(inv).slice(0,7)!==invoiceScope.month)return false;
    if(invoiceScope?.client){
      const client=invoiceScope.client;
      if(inv.client_id?String(inv.client_id)!==String(client.id):normalizeQuery(inv.customer)!==normalizeQuery(client.name))return false;
    }
    return !q||normalizeQuery([inv.number,inv.customer,inv.variable_symbol,inv.customer_email,inv.currency].join(" ")).includes(q);
  });
}
function applyInvoiceFilters(page){
  const search=$("#invoiceSearch",page);
  invoiceQuery=search?.value||"";
  const scoped=scopedInvoices();
  const ids=new Set(scoped.filter(inv=>byInvoiceStatus(inv,invoiceFilterUx)).map(inv=>String(inv.id)));
  for(const row of $$(".invoice-table tbody tr",page)){
    const trigger=$("[data-open-invoice]",row);
    if(!trigger)continue;
    const show=ids.has(trigger.dataset.openInvoice);
    row.hidden=!show;row.classList.toggle("is-filtered",!show);
  }
  $$("[data-filter]",page).forEach(button=>{
    const key=button.dataset.filter, selected=key===invoiceFilterUx;
    const count=scoped.filter(inv=>byInvoiceStatus(inv,key)).length;
    button.setAttribute("aria-selected",String(selected));button.tabIndex=selected?0:-1;
    button.setAttribute("aria-label",button.dataset.label+" ("+count+")");
    $("span",button).textContent=count;
  });
  const title=invoiceScope?.client?.name || (invoiceScope?.month?ux("Úhrady tento mesiac","Úhrady tento měsíc"):"");
  const scope=$(".invoice-scope",page);
  if(scope){
    scope.hidden=!title;
    $("span",scope).textContent=title;
  }
  const empty=$(".filter-empty",page);
  if(empty)empty.hidden=ids.size>0||!state.invoices.length;
  const toggle=$(".export-toggle",page);
  if(toggle){
    toggle.disabled=!ids.size;
    toggle.title=ux("Exportovať zobrazené faktúry","Exportovat zobrazené faktury")+" ("+ids.size+")";
  }
  const count=$(".page-intro p",page);
  if(count&&state.invoices.length)count.textContent=invoiceListCount(ids.size);
}
function invoiceListCount(n){
  const total=state.invoices.length;
  return n===total?n+" "+(n===1?ux("faktúra","faktura"):n>=2&&n<=4?ux("faktúry","faktury"):ux("faktúr","faktur")):
    n+" z "+total+" "+(total===1?ux("faktúry","faktury"):ux("faktúr","faktur"));
}
const baseRenderViewUx=renderView;
renderView=function(kind){
  const result=baseRenderViewUx(kind);
  if(kind==="invoices"){const page=$(".page");if(page&&!$(".invoice-detail-grid",page))enhanceInvoiceList(page)}
  return result;
};
function enhanceInvoiceList(page){
  const table=$(".invoice-table",page),head=$(".app-data-panel .panel-head",page);
  if(!table||!head||$(".status-filter",page)||!state.invoices.length)return;
  const filters=[["all",ux("Všetky","Všechny")],["waiting",ux("Neuhradené","Neuhrazené")],["late","Po splatnosti"],["paid",ux("Uhradené","Uhrazené")]];
  const compact={all:ux("Všetky","Všechny"),waiting:ux("Neuhradené","Neuhrazené"),late:ux("Meškajú","Po lhůtě"),paid:ux("Uhradené","Uhrazené")};
  head.insertAdjacentHTML("afterend",`<div class="invoice-scope" hidden><span></span><button type="button" class="text-button" data-reset-scope>${ux("Zrušiť filter","Zrušit filtr")} ×</button></div>
    <div class="status-filter" role="tablist" aria-label="${esc(ux("Filtrovať podľa stavu","Filtrovat podle stavu"))}">${filters.map(([key,label])=>`<button type="button" role="tab" data-filter="${key}" data-label="${esc(label)}" data-compact="${compact[key]}" aria-controls="invoiceResults">${esc(label)}<span></span></button>`).join("")}</div>`);
  const wrapper=table.closest(".table-wrap");
  wrapper.setAttribute("role","tabpanel");wrapper.id="invoiceResults";
  table.insertAdjacentHTML("afterend",`<div class="filter-empty" hidden><p role="status">${ux("Žiadne faktúry nezodpovedajú filtru.","Žádné faktury neodpovídají filtru.")}</p><button type="button" class="text-button" data-reset-scope>${ux("Zobraziť všetky faktúry","Zobrazit všechny faktury")}</button></div>`);
  const search=$("#invoiceSearch",page);
  if(search){
    search.type="search";
    search.value=invoiceQuery;
    search.setAttribute("aria-label",ux("Hľadať faktúry","Hledat faktury"));
    search.addEventListener("input",()=>applyInvoiceFilters(page));
  }
  $$("[data-reset-scope]",page).forEach(button=>button.onclick=()=>{
    invoiceScope=null;invoiceFilterUx="all";search.value="";applyInvoiceFilters(page);search.focus();
  });
  const buttons=$$(".status-filter [data-filter]",page);
  buttons.forEach((button,i)=>{
    button.onclick=()=>{
      invoiceFilterUx=button.dataset.filter;
      if(invoiceScope?.month&&invoiceFilterUx!=="paid")invoiceScope=null;
      applyInvoiceFilters(page);
    };
    button.onkeydown=e=>{
      const to={ArrowRight:(i+1)%buttons.length,ArrowLeft:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[e.key];
      if(to==null)return;
      e.preventDefault();buttons[to].click();buttons[to].focus();
    };
  });
  applyInvoiceFilters(page);
}
/* ---------- Horná lišta: jazyk rozhrania ---------- */
function setupPrefsMenu(){
  const actions=$(".app .top-actions");if(!actions||$(".prefs",actions))return;
  const lang=$(".locale",actions);if(!lang)return;
  const wrap=document.createElement("div");wrap.className="prefs";
  wrap.innerHTML=`<button type="button" class="prefs-toggle" aria-haspopup="dialog" aria-expanded="false"></button><div class="prefs-pop" role="dialog" hidden><span data-prefs-lang></span></div>`;
  actions.prepend(wrap);
  const pop=$(".prefs-pop",wrap),toggle=$(".prefs-toggle",wrap);
  pop.append(lang);
  const close=()=>{pop.hidden=true;toggle.setAttribute("aria-expanded","false")};
  toggle.addEventListener("click",event=>{event.stopPropagation();pop.hidden=!pop.hidden;toggle.setAttribute("aria-expanded",String(!pop.hidden))});
  document.addEventListener("click",event=>{if(!event.target.closest(".prefs"))close()});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!pop.hidden){close();toggle.focus()}});
  syncPrefsMenu();
}
function syncPrefsMenu(){
  const toggle=$(".app .prefs-toggle");if(!toggle)return;
  toggle.textContent=state.locale;
  toggle.setAttribute("aria-label","Jazyk");
  $("[data-prefs-lang]").textContent="Jazyk";
}
setupPrefsMenu();

/* ---------- Samostatná aplikácia na /app: bez landing page, rovno prihlásenie ---------- */
if(document.documentElement.dataset.appOnly==="1"){
  const baseShowAppOnly=show;
  show=function(which){
    if(which===landing){location.assign(state.locale==="SK"?"/sk/":"/");return}
    baseShowAppOnly(which);
  };
}
})();
