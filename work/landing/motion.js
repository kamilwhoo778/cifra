/* Pohyb na stránke. Žiadne vlastné čísla: trvania a krivky sa čítajú z CSS tokenov (--dur-*, --ease-*, --step),
   takže CSS aj JS držia jeden systém. Pri obmedzenom pohybe (reduce) sa nič z toho nespustí a obsah je celý viditeľný. */
const cs=getComputedStyle(d.documentElement),tk=n=>cs.getPropertyValue(n).trim(),ms=n=>parseFloat(tk(n))||0;
const M={micro:ms("--dur-micro"),comp:ms("--dur-comp"),layout:ms("--dur-layout"),edit:ms("--dur-edit"),step:ms("--step"),out:tk("--ease-out"),inn:tk("--ease-in"),move:tk("--ease-move")};
if(!reduce&&"IntersectionObserver"in window){
/* Choreografiu (hero faktúra, karta QR) si drží CSS. JS ju iba spustí, keď je prvok vidieť (min = podiel plochy),
   pozastaví mimo obrazovky a na skrytej karte a na konci uvoľní. Prvok, ktorý skončí posledný, nesie data-last. */
const stage=(el,min)=>{if(!el)return;try{
let on=false,vis=false;
const sync=()=>el.classList.toggle("is-off",!(vis&&!d.hidden));
const go=()=>{on=true;Promise.race([d.fonts?d.fonts.ready:0,new Promise(r=>setTimeout(r,M.edit))]).then(()=>el.classList.add("is-go"))};
const io=new IntersectionObserver(es=>{const e=es[es.length-1];vis=e.isIntersecting;
if(!on){if(e.intersectionRatio>=min)go();else if(!vis&&e.boundingClientRect.top<0){on=true;el.classList.add("is-done");io.disconnect();return}}
sync()},{threshold:[0,min]});
io.observe(el);d.addEventListener("visibilitychange",sync);
el.addEventListener("animationend",e=>{if(e.target.hasAttribute("data-last")){el.classList.add("is-done");io.disconnect()}});
}catch(x){el.classList.add("is-done")}};
stage(d.querySelector(".demo"),.25);stage(d.querySelector(".qr-card"),.55);
/* Odkrytie pri scrolle: iba nadpisy sekcií (po slovách) a kroky „Jak to funguje“. Každý prvok sa prehrá raz.
   Čo je pri načítaní už nad obrazovkou (odkaz s #, obnovenie stránky), sa neprehráva, rovno je v konečnom stave. */
const heads=[...d.querySelectorAll(".section h2,.band-dark h2")].filter(h=>!h.children.length);
heads.forEach(h=>{h.innerHTML=h.textContent.split(" ").map((w,i)=>'<span class="w"><span style="--i:'+Math.min(i,5)+'">'+w.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span></span>").join(" ")});
const targets=[...heads,...d.querySelectorAll(".steps")];
const io=new IntersectionObserver(es=>es.forEach(en=>{const t=en.target;if(en.isIntersecting)t.classList.add("is-in");else if(en.boundingClientRect.top<0)t.classList.add("is-in","is-now");else return;io.unobserve(t)}),{threshold:.2,rootMargin:"0px 0px -8% 0px"});
targets.forEach(t=>io.observe(t));
setTimeout(()=>targets.forEach(t=>t.classList.add("is-in")),6000);
}
