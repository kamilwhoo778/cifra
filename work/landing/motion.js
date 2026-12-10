if(desk){
const root=d.documentElement;root.style.scrollBehavior="auto";
/* Nadpisy sa odkryjú po slovách. Nezlomiteľné medzery (predložky) držia slová spolu. */
d.querySelectorAll(".section h2,.band-dark h2,.final h2").forEach(h=>{if(h.children.length)return;h.innerHTML=h.textContent.split(" ").map((w,i)=>'<span class="w"><span style="transition-delay:'+(i*45)+'ms">'+w.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span></span>").join(" ")});
/* Plynulé scrollovanie kolieskom myši; klávesnica a posuvník zostávajú natívne. */
let cur=scrollY,tgt=scrollY,anim=false;
const max=()=>root.scrollHeight-innerHeight;
const step=()=>{cur+=(tgt-cur)*.1;if(Math.abs(tgt-cur)<.4){cur=tgt;anim=false}scrollTo(0,cur);if(anim)requestAnimationFrame(step)};
const go=()=>{if(!anim){anim=true;requestAnimationFrame(step)}};
addEventListener("wheel",e=>{if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;if(e.target.closest&&e.target.closest(".sheet,[data-native-scroll]"))return;e.preventDefault();if(!anim)cur=tgt=scrollY;const k=e.deltaMode===1?40:e.deltaMode===2?innerHeight:1;tgt=Math.max(0,Math.min(max(),tgt+e.deltaY*k));go()},{passive:false});
addEventListener("scroll",()=>{if(!anim)cur=tgt=scrollY},{passive:true});
addEventListener("keydown",()=>{anim=false;cur=tgt=scrollY});
d.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||a.origin!==location.origin||a.pathname!==location.pathname||!a.hash)return;const el=d.getElementById(decodeURIComponent(a.hash.slice(1)));if(!el)return;e.preventDefault();cur=scrollY;tgt=Math.max(0,Math.min(max(),el.getBoundingClientRect().top+scrollY-80));history.pushState(null,"",a.hash);go()});
/* Efekty viazané na polohu scrollu: hero ustupuje, panely jemne plávajú, QR karta sa narovná. */
const bar=d.createElement("div");bar.className="scroll-progress";bar.setAttribute("aria-hidden","true");d.body.append(bar);
const heroL=d.querySelector(".hero-grid>div:first-child"),demo=d.querySelector(".demo"),panels=[...d.querySelectorAll(".feature .panel")],qrc=d.querySelector(".qr-card"),price=d.querySelector(".split .price");
let tick=false;
const fx=()=>{tick=false;const y=scrollY,h=innerHeight;bar.style.transform="scaleX("+(y/Math.max(1,max())).toFixed(4)+")";
if(heroL&&y<h*1.3){heroL.style.transform="translate3d(0,"+(y*.22).toFixed(1)+"px,0)";heroL.style.opacity=(1-Math.min(1,y/(h*.85))).toFixed(3);if(demo)demo.style.transform="translate3d(0,"+(y*-.08).toFixed(1)+"px,0)"}
panels.forEach(p=>{const r=p.getBoundingClientRect();if(r.bottom<-200||r.top>h+200)return;const c=(r.top+r.height/2-h/2)/h;p.style.transform="translate3d(0,"+(c*-48).toFixed(1)+"px,0)"});
if(qrc){const r=qrc.getBoundingClientRect();const v=Math.max(0,Math.min(1,1-(r.top-h*.2)/(h*.7)));qrc.style.transform="perspective(1200px) rotateX("+((1-v)*14).toFixed(2)+"deg) scale("+(.9+v*.1).toFixed(3)+")"}
if(price){const r=price.getBoundingClientRect();const v=Math.max(0,Math.min(1,1-(r.top-h*.3)/(h*.6)));price.style.letterSpacing=(-.035-(1-v)*.04).toFixed(3)+"em"}
};
const req=()=>{if(!tick){tick=true;requestAnimationFrame(fx)}};
addEventListener("scroll",req,{passive:true});addEventListener("resize",req,{passive:true});fx();
}
