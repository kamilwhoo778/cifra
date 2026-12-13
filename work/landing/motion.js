if(desk){
d.documentElement.style.scrollBehavior="auto";
/* Odkazy v menu skočia na sekciu krátkym natívnym presunom. */
d.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||a.origin!==location.origin||a.pathname!==location.pathname||!a.hash)return;const el=d.getElementById(decodeURIComponent(a.hash.slice(1)));if(!el)return;e.preventDefault();scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-80),behavior:"smooth"});history.pushState(null,"",a.hash)});
}
