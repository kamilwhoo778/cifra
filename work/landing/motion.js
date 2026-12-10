/* Na počítači aj na mobile: scroll je natívny a tvrdý, animácia sa pri scrolle dole prehrá a pri scrolle hore sa okamžite pretočí späť (ako kazeta). */
if(!reduce){
/* Nadpisy sa odkryjú po slovách. Nezlomiteľné medzery (predložky) držia slová spolu. */
d.querySelectorAll(".section h2,.band-dark h2").forEach(h=>{if(h.children.length)return;h.innerHTML=h.textContent.split(" ").map((w,i)=>'<span class="w"><span style="transition-delay:'+(i*40)+'ms">'+w.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span></span>").join(" ")});
/* Kroky „Ako to funguje“ naskočia jeden po druhom. */
d.querySelectorAll(".steps li").forEach((li,i)=>li.style.transitionDelay=(i*90)+"ms");
}
if(desk){
d.documentElement.style.scrollBehavior="auto";
/* Odkazy v menu skočia na sekciu krátkym natívnym presunom. */
d.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||a.origin!==location.origin||a.pathname!==location.pathname||!a.hash)return;const el=d.getElementById(decodeURIComponent(a.hash.slice(1)));if(!el)return;e.preventDefault();scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-80),behavior:"smooth"});history.pushState(null,"",a.hash)});
}
