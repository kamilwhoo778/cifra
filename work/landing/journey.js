(()=>{
 const demo=document.querySelector('.hero .demo')
 if(!demo)return
 const find=s=>demo.querySelector(s)
 const sk=document.documentElement.lang==='sk'
 const labels=sk?['Vystavenie','QR platba','Uhradené']:['Vystavení','QR platba','Uhrazeno']
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const total=find('.amount-label'),due=total.textContent
 const steps=[0,1800,4200,5800],end=steps[3]
 let time=0,active=-1
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>1-(1-x)**3
 const envelope=Array.from(demo.querySelectorAll('.mail-front,.mail-back'))
 const qr=find('.qr'),finder=find('.finder'),laser=find('.laser'),receipt=find('.receipt'),tick=find('.receipt path')
 function draw(){
   const i=time<steps[1]?0:time<steps[2]?1:2
   if(i!==active){
     active=i
     demo.classList.toggle('is-paid',i===2)
     total.textContent=i===2?labels[2]:due
     find('.sheet-doc').setAttribute('aria-label',[(sk?'Ukážka faktúry':'Ukázka faktury'),find('.doc-no').textContent,find('.doc-total').textContent,labels[i]].join(', '))
     demo.dataset.stage=String(i)
   }
   const lift=clamp(time/steps[1])
   const showAmount=clamp((lift-.28)/.55)
   find('.doc-foot').style.opacity=showAmount
   find('.doc-line .num').style.opacity=1-showAmount
   for(const part of envelope){
     part.style.opacity=1-clamp((lift-.28)/.68)
     part.style.transform='translateY('+lift*108+'%)'
   }
   find('.paper-stack').style.transform='translateY('+(-4*Math.sin(lift*Math.PI))+'%)'
   const scan=clamp((time-1800)/2300)
   const focus=Math.min(1,scan*6,(1-scan)*6)
   const pass=(1-Math.cos(scan*2*Math.PI))/2
   const fade=clamp((time-3940)/310)
   qr.style.transform='scale('+(1+.09*focus-.32*fade)+')'
   qr.style.opacity=1-fade
   finder.style.opacity=laser.style.opacity=focus
   finder.style.transform='scale('+(1.45-.28*focus)+')'
   laser.style.transform='translateY('+(pass*100)+'%)'
   const paid=ease(clamp((time-4100)/560))
   receipt.style.opacity=paid
   receipt.style.transform='scale('+(.62+.38*paid)+')'
   tick.style.strokeDashoffset=1-ease(clamp((time-4420)/580))
 }
 const root=document.documentElement
 const el=s=>document.querySelector(s)
 const all=s=>Array.from(document.querySelectorAll(s))
 const opening=el('.opening'),hero=el('.hero'),sequence=el('.walkthrough'),pin=el('.chapters')
 const laptop=el('.notebook'),lid=el('.lid'),cover=el('.cover')
 const captions=all('.instructions li'),links=all('[data-chapter]'),screen=el('.workspace-demo')
 const reveals=all('#cena .split>div,#otazky .split>div,.footer-grid>*')
 let updateEditor
 import('/assets/editor-demo.js').then(({mount})=>{
   updateEditor=mount(screen,sk,qr)
   queue()
 }).catch(error=>{
   console.error(error)
   laptop.hidden=true
   root.classList.add('no-editor')
 })
 let frame=0,start=0,travel=1,lastProgress=-1,lastWidth=0,span=1
 const mix=(a,b,t)=>a+(b-a)*t
 links.forEach((b,i)=>b.onclick=()=>{
   const distance=sequence.getBoundingClientRect().top+scrollY
   scrollTo({top:distance-.04*innerHeight+span*[.28,.687,.997][i],behavior:'smooth'})
 })
 // Perspective projection of the closed metal shell. Its four corners
 // meet the tilted screen at the same width and depth as it opens.
 function pose(open,w){
   const closed=1-open,blend=clamp(1-open/.3)
   const angle=-88*closed
   laptop.style.transform='perspective('+w*3.7+'px) rotateX('+16*closed+'deg) scale('+(1-.1*closed)+')'
   lid.style.transform='rotateX('+angle+'deg)'
   lid.style.opacity=1-clamp(blend*3.4)
   cover.style.opacity=clamp(blend*3.4)
   if(!blend||!w)return
   const a=61.6*Math.PI/180
   const den=1-.65*Math.sin(a)/3.3
   const projected=.65*(.5+(Math.cos(a)-.5)/den)
   const k=mix(den,1.25,blend)
   const sx=mix(1/1.14,1,blend)
   const sy=k*mix(projected/.26,1,blend)
   cover.style.transform='matrix3d('+sx+',0,0,0,0,'+sy+',0,'+((1-k)/(.26*w))+',0,0,1,0,0,0,0,1)'
 }
 function chapter(H,r,w){
   const q=clamp((.7*H-r.top)/(1.1*H))
   const remaining=span+.30*H-(.04*H-r.top)
   const closing=clamp(remaining/(.2*H))
   const open=motion.matches?1:clamp(q/.6)*closing
   const power=motion.matches?1:clamp((q-.5)/.14)
   pose(open,w)
   screen.style.opacity=power
   const t=motion.matches ? .785 : clamp((.04*H-r.top)/span)
   updateEditor?.(t)
   const current=t<.305?0:t<.73?1:2
   const edges=[0,.305,.73,1]
   captions.forEach((item,i)=>{
     const dist=Math.min(t-edges[i],edges[i+1]-t)
     const show=i===current||motion.matches
     const change=motion.matches||t<.1||t>.9?0:1-clamp(dist/.06)
     item.style.opacity=show?1-.27*change:0
     item.style.transform='translateY('+((t>(edges[i]+edges[i+1])/2?-1:1)*12*change)+'px)'
   })
   links.forEach((b,i)=>i===current?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
 }
 function render(){
   frame=0
   const H=innerHeight
   const progress=motion.matches?1:clamp((scrollY-start)/travel)
   const r=sequence.getBoundingClientRect()
   const positions=reveals.map(e=>e.getBoundingClientRect().top-(Number(e.dataset.shift)||0))
   if(progress!==lastProgress){
     time=progress*end
     draw()
     hero.style.setProperty('--drift',(-14*progress)+'px')
     lastProgress=progress
   }
   if((r.top<H&&r.bottom>0||motion.matches)&&lastWidth)chapter(H,r,lastWidth)
   reveals.forEach((item,i)=>{
     const p=motion.matches?1:clamp((H-positions[i])/(.26*H))
     item.dataset.shift=Math.round(36*(1-p))
     item.style.translate='0 '+item.dataset.shift+'px'
     item.style.opacity=.32+.68*p
   })
 }
 function queue(){if(!frame)frame=requestAnimationFrame(render)}
 function measure(){
   root.classList.toggle('rolling',!motion.matches)
   travel=Math.max(1,opening.offsetHeight-hero.offsetHeight)
   start=Math.max(0,opening.offsetTop+hero.offsetHeight-innerHeight)
   lastWidth=laptop.offsetWidth
   span=Math.max(1,sequence.offsetHeight-pin.offsetHeight-.26*innerHeight-72)
   pin.style.top=Math.min(72,innerHeight-pin.offsetHeight)+'px' 
   lastProgress=-1
   hero.style.setProperty('--hero-top',Math.min(72,innerHeight-hero.offsetHeight)+'px')
   queue()
 }
 addEventListener('scroll',queue,{passive:true})
 addEventListener('resize',measure)
 addEventListener('pageshow',measure)
 document.addEventListener('visibilitychange',queue)
 motion.addEventListener('change',measure)
 document.fonts.ready.then(measure)
 if('ResizeObserver' in window){const layout=new ResizeObserver(measure);layout.observe(hero);layout.observe(pin)}
 measure()
})()
