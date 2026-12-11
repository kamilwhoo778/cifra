/* Pohyb na stránke. Žiadne vlastné čísla: trvania a krivky sa čítajú z CSS tokenov (--dur-*, --ease-*, --step),
   takže CSS aj JS držia jeden systém. Pri obmedzenom pohybe (reduce) sa nič z toho nespustí a obsah je celý viditeľný. */
const cs=getComputedStyle(d.documentElement),tk=n=>cs.getPropertyValue(n).trim(),ms=n=>parseFloat(tk(n))||0;
const M={micro:ms("--dur-micro"),comp:ms("--dur-comp"),layout:ms("--dur-layout"),edit:ms("--dur-edit"),step:ms("--step"),out:tk("--ease-out"),inn:tk("--ease-in"),move:tk("--ease-move")};
/* Odkrytie pri scrolle: iba nadpisy sekcií (po slovách) a kroky „Jak to funguje“. Každý prvok sa prehrá raz.
   Čo je pri načítaní už nad obrazovkou (odkaz s #, obnovenie stránky), sa neprehráva, rovno je v konečnom stave. */
if(!reduce&&"IntersectionObserver"in window){
/* Hero: choreografiu si drží CSS (.demo). JS ju iba spustí, keď je karta vidieť, pozastaví mimo obrazovky (alebo na skrytej karte) a na konci uvoľní. */
const demo=d.querySelector(".demo");
if(demo)try{
let on=false,vis=false;
const sync=()=>demo.classList.toggle("is-off",!(vis&&!d.hidden));
const go=()=>{on=true;Promise.race([d.fonts?d.fonts.ready:0,new Promise(r=>setTimeout(r,600))]).then(()=>demo.classList.add("is-go"))};
const dio=new IntersectionObserver(es=>{const e=es[es.length-1];vis=e.isIntersecting;
if(!on){if(e.intersectionRatio>=.25)go();else if(!vis&&e.boundingClientRect.top<0){on=true;demo.classList.add("is-done");dio.disconnect();return}}
sync()},{threshold:[0,.25,.5]});
dio.observe(demo);d.addEventListener("visibilitychange",sync);
demo.addEventListener("animationend",e=>{if(e.target.classList.contains("tl-paid")){demo.classList.add("is-done");dio.disconnect()}});
}catch(e){demo.classList.add("is-done")}
const heads=[...d.querySelectorAll(".section h2,.band-dark h2")].filter(h=>!h.children.length);
heads.forEach(h=>{h.innerHTML=h.textContent.split(" ").map((w,i)=>'<span class="w"><span style="--i:'+Math.min(i,5)+'">'+w.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span></span>").join(" ")});
const targets=[...heads,...d.querySelectorAll(".steps")];
const io=new IntersectionObserver(es=>es.forEach(en=>{const t=en.target;if(en.isIntersecting)t.classList.add("is-in");else if(en.boundingClientRect.top<0)t.classList.add("is-in","is-now");else return;io.unobserve(t)}),{threshold:.2,rootMargin:"0px 0px -8% 0px"});
targets.forEach(t=>io.observe(t));
setTimeout(()=>targets.forEach(t=>t.classList.add("is-in")),6000);
}
