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
 const foot=find('.doc-foot'),amount=find('.doc-line .num'),stack=find('.paper-stack')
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
   foot.style.opacity=showAmount
   amount.style.opacity=1-showAmount
   for(const part of envelope){
     part.style.opacity=1-clamp((lift-.28)/.68)
     part.style.transform='translate3d(0,'+lift*108+'%,0)'
   }
   stack.style.transform='translate3d(0,'+(-4*Math.sin(lift*Math.PI))+'%,0)'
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
 const laptop=el('.notebook'),lid=el('.lid'),hinge=el('.hinge'),keyboard=el('.keyboard')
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
 let frame=0,start=0,travel=1,lastProgress=-1,span=1,height=1,origin=0
 let previousTime=null,lastScroll=null,openness=-1,playhead=0,target=0,paused=false
 let lastButton='',lastChapter=-1,layoutDirty=true
 const toggle=el('.demo-toggle')
 const scenes=[.115,.39,.755]
 const buttons={
   pause:[sk?'Pozastaviť ukážku':'Pozastavit ukázku','M8 5v14M16 5v14'],
   play:[sk?'Pokračovať v ukážke':'Pokračovat v ukázce','M6 4l13 8-13 8Z'],
   replay:[sk?'Prehrať znova':'Přehrát znovu','M3 5v6h6 M3 11a9 9 0 1 1 2 7']
 }
 let requestedScene=null
 function seek(t){
   paused=false
   previousTime=null
   // Replay can also be requested when the laptop has already closed.
   // Return to the nearest open position without moving the page during playback.
   if(scrollY<origin-2||scrollY>origin+span+2){
     requestedScene=t
     scrollTo({top:scrollY<origin?Math.ceil(origin):Math.floor(origin+span),behavior:'smooth'})
   }else{
     target=playhead=t
   }
   queue()
 }
 toggle.onclick=()=>{
   if(playhead===1)return seek(0)
   paused=!paused
   target=playhead
   previousTime=null
   queue()
 }
 links.forEach((b,i)=>b.onclick=()=>seek(scenes[i]))
 function cancelSeek(){requestedScene=null}
 for(const event of ['pointerdown','wheel','touchstart','keydown']){
   addEventListener(event,cancelSeek,{passive:true})
 }
 function approach(value,goal,dt,tau){
   if(Math.abs(value-goal)<.0004)return goal
   return goal+(value-goal)*Math.exp(-dt/tau)
 }
 function pose(open){
   const closed=1-open,tilt=16*closed*Math.PI/180
   // Perspective origin is the hinge. Project the base towards the viewer
   // and pivot the two sides of the very same lid around its back edge.
   const depth=.65*Math.sin(tilt)/(1-.65*Math.cos(tilt)/5)
   const angle=-106*closed
   laptop.style.transform='scale('+(1-.1*closed)+')'
   keyboard.style.transform='scaleY('+(depth/.2048)+')'
   hinge.style.transform='translateY('+(-100*depth/.65)+'%)'
   // Explicitly project the outside as a trapezoid. Some WebKit compositors
   // flatten the far side of a perspective layer into a rectangle.
   const radians=angle*Math.PI/180
   const projected=Math.cos(radians)/(1+.13*Math.sin(radians))
   lid.style.transform=angle<=-90?'scale(1.14,'+projected+')':'rotateX('+angle+'deg)'
   laptop.classList.toggle('back-facing',angle<=-90)
   screen.style.opacity=clamp((open-.57)/.38)
 }
 function chapter(y,dt){
   const distance=y-origin
   const opening=clamp(1+distance/(height*.66))
   const closing=clamp(1-(distance-span-.06*height)/(.34*height))
   const goal=motion.matches?1:opening*closing
   const position=clamp(distance/span)
   const was=lastScroll
   lastScroll=position
   if(motion.matches||openness<0||distance<-.95*height||distance>span+.78*height){
     openness=goal
   }else{
     openness=approach(openness,goal,dt,55)
   }
   if(openness!==lastPose){
     pose(openness)
     lastPose=openness
   }
   if(openness!==goal)queue()
   const ready=!!updateEditor&&openness>.985&&!document.hidden
   if(motion.matches){
     playhead=target=.785
   }else if(requestedScene!==null&&distance>=-2&&distance<=span+2){
     playhead=target=requestedScene
     requestedScene=null
     queue()
   }else if(distance<-.32*height||distance>span+.25*height){
     target=playhead=position
   }else{
     // Time and signed scroll distance advance one shared playhead.
     // Damping the scroll component prevents individual wheel ticks from jumping.
     const delta=was===null?position:position-was
     const auto=ready&&!paused&&opening>.965&&closing===1
     target=clamp(target+delta+(auto?dt/15000:0))
     playhead=approach(playhead,target,dt,85)
     if(playhead!==target||auto&&playhead<1)queue()
   }
   if(!updateEditor)return
   const t=playhead
   if(openness>0)updateEditor(t)
   const control=t===1?'replay':paused?'play':'pause'
   if(lastButton!==control){
     lastButton=control
     toggle.setAttribute('aria-label',buttons[control][0])
     toggle.querySelector('path').setAttribute('d',buttons[control][1])
   }
   const current=t<.305?0:t<.73?1:2
   if(current!==lastChapter){
     lastChapter=current
     links.forEach((b,i)=>i===current?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
   }
   const edges=[0,.305,.73,1]
   captions.forEach((item,i)=>{
     const dist=Math.min(t-edges[i],edges[i+1]-t)
     const show=i===current||motion.matches
     const change=motion.matches||t<.1||t>.9?0:1-clamp(dist/.06)
     item.style.opacity=show?1-.27*change:0
     item.style.transform='translateY('+((t>(edges[i]+edges[i+1])/2?-1:1)*12*change)+'px)'
   })
 }
 let lastPose=-1,lastY=null
 function render(now){
   frame=0
   if(document.hidden)return
   const dt=previousTime===null?16.67:Math.min(50,Math.max(1,now-previousTime))
   previousTime=now
   const y=scrollY
   // Read geometry before writing styles, and only on a real scroll or reflow.
   const positions=layoutDirty||(lastY!==y&&y>origin+span-height)
     ?reveals.map(e=>e.getBoundingClientRect().top-(Number(e.dataset.shift)||0)):null
   layoutDirty=false
   lastY=y
   const goal=motion.matches?1:clamp((y-start)/travel)
   const progress=motion.matches||lastProgress<0||y>origin-height*.72?goal:approach(lastProgress,goal,dt,67)
   if(progress!==lastProgress){
     time=progress*end
     draw()
     hero.style.setProperty('--drift',(-14*progress)+'px')
     lastProgress=progress
   }
   if(progress!==goal)queue()
   chapter(y,dt)
   if(positions)reveals.forEach((item,i)=>{
     const p=motion.matches?1:clamp((height-positions[i])/(.26*height))
     const shift=Math.round(36*(1-p))
     if(item.dataset.shift!==String(shift)){
       item.dataset.shift=shift
       item.style.translate='0 '+shift+'px'
       item.style.opacity=.32+.68*p
     }
   })
   if(!frame)previousTime=null
 }
 function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
 function measure(){
   root.classList.toggle('rolling',!motion.matches)
   travel=Math.max(1,opening.offsetHeight-hero.offsetHeight)
   // The spacer is 85svh. Keep scroll coordinates stable as mobile browser
   // toolbars collapse, just like the sticky sections sized in svh.
   height=motion.matches?innerHeight:travel/.85
   const top=Math.min(72,height-pin.offsetHeight)
   origin=sequence.getBoundingClientRect().top+scrollY-88
   span=Math.max(1,sequence.offsetHeight-pin.offsetHeight-.43*height-72)
   const heroTop=Math.min(72,height-hero.offsetHeight)
   start=Math.max(0,opening.offsetTop-heroTop)
   pin.style.top=top+'px'
   hero.style.setProperty('--hero-top',heroTop+'px')
   layoutDirty=true
   queue()
 }
 addEventListener('scroll',queue,{passive:true})
 addEventListener('resize',measure)
 addEventListener('pageshow',measure)
 document.addEventListener('visibilitychange',()=>{
   if(frame)cancelAnimationFrame(frame)
   frame=0
   previousTime=null
   queue()
 })
 motion.addEventListener('change',()=>{
   requestedScene=null
   lastScroll=null
   playhead=target=0
   paused=false
   measure()
 })
 document.fonts.ready.then(measure)
 if('ResizeObserver' in window){const layout=new ResizeObserver(measure);layout.observe(hero);layout.observe(pin)}
 measure()
})()
