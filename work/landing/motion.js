if(desk){
/* Scroll je natívny a tvrdý: stránka sa zastaví tam, kde pustíš koliesko. Animácie sa spustia raz, keď prvok vojde do obrazu. */
d.documentElement.style.scrollBehavior="auto";
/* Nadpisy sa odkryjú po slovách. Nezlomiteľné medzery (predložky) držia slová spolu. */
d.querySelectorAll(".section h2,.band-dark h2").forEach(h=>{if(h.children.length)return;h.innerHTML=h.textContent.split(" ").map((w,i)=>'<span class="w"><span style="transition-delay:'+(i*40)+'ms">'+w.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span></span>").join(" ")});
/* Kroky „Ako to funguje“ naskočia jeden po druhom. */
d.querySelectorAll(".steps li").forEach((li,i)=>li.style.transitionDelay=(i*90)+"ms");
/* Odkazy v menu skočia na sekciu krátkym natívnym presunom. */
d.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||a.origin!==location.origin||a.pathname!==location.pathname||!a.hash)return;const el=d.getElementById(decodeURIComponent(a.hash.slice(1)));if(!el)return;e.preventDefault();scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-80),behavior:"smooth"});history.pushState(null,"",a.hash)});
}
