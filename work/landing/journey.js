(()=>{
 const send=document.querySelector('.send')
 if(!send)return
 const sk=document.documentElement.lang==='sk'
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const phone=matchMedia('(max-width:600px)')
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>1-(1-x)**3
 const ramp=(t,a,b)=>clamp((t-a)/(b-a))
 const lerp=(a,b,t)=>a+(b-a)*t
 // Scrubbed segments: expo-out for arrivals (the curve cubic-bezier(.19,1,.22,1) of the CSS approximates),
 // cubic in-out for travel. Only transform and opacity change.
 const arrive=x=>x>=1?1:1-2**(-10*x),glide=x=>x<.5?4*x**3:1-(2-2*x)**3/2
 const qr=send.querySelector('.qr'),q=s=>send.querySelector(s)
 const env=q('.env'),card=q('.send-card'),flap=q('.env-flap'),shade=flap.firstElementChild
 const parts=[q('.env-back'),q('.env-front'),flap],shadow=q('.send-shadow'),chip=q('.send-chip'),mark=q('.env-front .postmark')
 const seq=send.parentElement
 let sendStart=0,sendLen=1,sendNow=-1,lastSend=-1,overlay=false,posed=false
 let envRel={x:0,y:0,w:1,h:1},cardRel=envRel
 const sendAt=y=>clamp((y-sendStart)/sendLen)
 // Rounded, so no value is written in exponent form.
 const n=v=>Math.round(v*1e3)/1e3
 const place=(e,x,y,r,s)=>{e.style.transform='translate('+n(x)+'px,'+n(y)+'px) rotate('+n(r)+'deg) scale('+n(s)+')'}
 // Send scene, one scroll position -> one pose, both ways: the finished invoice lifts off the laptop screen,
 // drops into the envelope, the flap folds shut (real perspective) and the envelope leaves on an eased arc.
 // In flow (phones, short screens) the invoice comes from just above the envelope instead.
 function sendPose(s){
   send.dataset.s=s.toFixed(3)
   const enter=arrive(ramp(s,.14,.3)),move=glide(ramp(s,.22,.46)),drop=arrive(ramp(s,.46,.58)),fold=glide(ramp(s,.58,.72))
   const fly=glide(ramp(s,.76,.96)),off=ramp(s,.76,.86),stamp=arrive(ramp(s,.7,.78)),sent=arrive(ramp(s,.88,1))
   const sr=send.getBoundingClientRect(),eh=envRel.h,cw=cardRel.w,ch=cardRel.h,lift=eh*.45*(1-enter),above=-ch*.62
   place(env,(innerWidth-sr.left-envRel.x+60)*fly,lift-(sr.top+envRel.y+eh+140)*fly*fly,-9*fly,1-.3*fly)
   for(const p of parts)p.style.opacity=n(enter)
   shadow.style.opacity=n(enter*(1-arrive(off)))
   shadow.style.transform='scale('+n(1-.25*off)+')'
   let x=0,y=above*(1-drop),sc=1,arc=Math.sin(Math.PI*move)
   if(move<1){
     let x0=0,y0=-ch*1.05,s0=1
     const r=overlay&&screen.getBoundingClientRect(),up=arrive(ramp(s,.02,.12))
     if(r&&r.width>4){
       s0=Math.min(r.width*.8/cw,r.height*.86/ch)
       x0=r.left+r.width/2-sr.left-cardRel.x-cw/2
       y0=r.top+r.height/2-sr.top-cardRel.y-ch/2-lift
     }
     x=lerp(x0,0,move)
     y=lerp(y0-ch*.04*up,above,move)-arc*ch*.16
     sc=lerp(s0*(1+.06*up),1,move)
   }
   place(card,x,y,-3*arc,sc)
   card.style.opacity=n(overlay?ramp(s,0,.05):arrive(ramp(s,0,.14)))
   flap.style.transform='perspective('+Math.round(envRel.w*2.2)+'px) rotateX('+n(180*(1-fold))+'deg)'
   env.classList.toggle('is-open',fold<.5)
   shade.style.opacity=n(Math.sin(Math.PI*fold)*.4)
   mark.style.opacity=n(.78*stamp)
   mark.style.scale=n(1.15-.15*stamp)
   chip.style.opacity=n(sent)
   chip.style.transform='translateY('+n((1-sent)*14)+'px)'
   if(overlay)laptop.style.opacity=n(1-.4*enter*(1-fly))
   posed=true
 }
 // Reduced motion (or switching to it): the still final state from the CSS, the sealed envelope with "sent".
 function sendClear(){
   for(const e of [env,card,shade,shadow,chip,mark,...parts])e.removeAttribute('style')
   env.classList.remove('is-open')
   laptop.style.opacity=''
   send.dataset.s='1'
   posed=false
   lastSend=sendNow=-1
 }
 const root=document.documentElement
 const el=s=>document.querySelector(s)
 const all=s=>Array.from(document.querySelectorAll(s))
 const hero=el('.hero'),sequence=el('.walkthrough'),pin=el('.chapters')
 const laptop=el('.notebook'),lid=el('.lid'),hinge=el('.hinge'),keyboard=el('.keyboard')
 const mbp={ready:false,frames:[],shown:-1,canvas:laptop.querySelector('.mbp')}
 const captions=all('.instructions li'),links=all('[data-chapter]'),screen=el('.workspace-demo')
 // Each row follows the narrowing aluminium deck, including the staggered
 // modifiers, space bar and half-height arrow keys. Paint once, tilt as a unit.
 const keybed=keyboard.querySelector('svg')
 const rows=[
   [1.3,...Array(12).fill(1),1.3],
   [...Array(13).fill(1),1.65],
   [1.5,...Array(12).fill(1),1.15],
   [1.8,...Array(11).fill(1),1.85],
   [2.28,...Array(10).fill(1),2.37],
   [1,1,1,1.3,5.1,1.3,1,1,1,1]
 ]
 function addKey(x,y,w,h){
   const key=document.createElementNS('http://www.w3.org/2000/svg','rect')
   for(const [k,v] of Object.entries({class:'key',x,y,width:w,height:h,rx:3.1})){
     key.setAttribute(k,String(v))
   }
   keybed.append(key)
 }
 rows.forEach((units,i)=>{
   const y=9+i*19,width=855+y*.6,step=width/units.reduce((s,n)=>s+n,0)
   let x=(1140-width)/2
   units.forEach((n,j)=>{
     if(i===5&&j===8){
       addKey(x+4,y,step-8,5.6)
       addKey(x+4,y+8.8,step-8,5.6)
     }else{
       addKey(x+4,y+(i===5&&j>=7?7:0),step*n-8,i===5&&j>=7?7:13)
     }
     x+=step*n
   })
 })
 let updateEditor
 import('/assets/editor-demo.js?v=4').then(({mount})=>{
   updateEditor=mount(screen,sk,qr)
   root.classList.add('rolling')
   measure()
 }).catch(error=>{
   console.error(error)
   laptop.hidden=true
   root.classList.add('no-editor')
   measure()
 })
 let frame=0,span=1,height=1,origin=0,lidFrom=0
 let previousTime=null,openness=-1,playhead=.18,target=.18
 let lastChapter=-1,scrubStart=0,scrubRange=1,pinned=false
 const scenes=[.225,.59,.886]
 // Scroll position -> demo time. Pinned (desktop): the scene holds while the steps play over the pin's length.
 // Not pinned (phones, short screens): the steps play while the section crosses the viewport.
 const scrubAt=y=>clamp((y-scrubStart)/scrubRange)
 function seek(t){
   previousTime=null
   if(motion.matches){target=playhead=t;queue();return}
   scrollTo({top:Math.round(scrubStart+t*scrubRange),behavior:'smooth'})
 }
 links.forEach((b,i)=>b.onclick=()=>seek(scenes[i]))
 const startGame=el('.try-invoice'),game=el('.challenge'),actions=el('.task-actions')
 const exitGame=el('.task-exit'),prompt=el('.task-prompt'),hint=el('.task-hint')
 const tasks=sk?[
   ['Komu patrí studio@example.com?',['Ateliér Lipa','Štúdio Sever'],0,'Pozri sa na kontakt v ponuke odberateľov.'],
   ['Koľko fakturuješ za 4 hodiny po 310 €?',['1 210 €','1 240 €'],1,'Dve hodiny stoja 620 €. Zdvojnásob túto sumu.'],
   ['Pošli vzorovú faktúru ako PDF.',['Odoslať v ukážke'],0,''],
   ['Hotovo! Všetky tri kroky máš za sebou.',['Skúsiť znova'],0,'']
 ]:[
   ['Komu patří studio@example.com?',['Ateliér Lípa','Studio Sever'],0,'Podívej se na kontakt v nabídce odběratelů.'],
   ['Kolik účtuješ za 4 hodiny po 7 750 Kč?',['30 100 Kč','31 000 Kč'],1,'Dvě hodiny stojí 15 500 Kč. Zdvojnásob tuto částku.'],
   ['Pošli vzorovou fakturu jako PDF.',['Odeslat v ukázce'],0,''],
   ['Hotovo! Všechny tři kroky máš za sebou.',['Zkusit znovu'],0,'']
 ]
 const checkpoints=[.225,.545,.895,1]
 let task=-1,advancing=false
 function showTask(index){
   task=index
   advancing=false
   sequence.classList.add('playing')
   game.hidden=false
   el('.task-count').textContent=index===3?'3 / 3  ✓':(index+1)+' / 3'
   const [title,options,correct,clue]=tasks[index]
   prompt.textContent=title
   hint.textContent=''
   actions.replaceChildren()
   links.forEach((b,i)=>{b.toggleAttribute('data-done',i<index);b.disabled=true})
   options.forEach((label,i)=>{
     const answer=document.createElement('button')
     answer.type='button'
     answer.textContent=label
     answer.onclick=()=>{
       if(advancing)return
       if(i!==correct){
         hint.textContent=clue
         return
       }
       if(task===3){begin();return}
       hint.textContent=''
       advancing=true
       for(const option of actions.children)option.disabled=true
       target=checkpoints[task+1]
       queue()
     }
     actions.append(answer)
   })
   prompt.focus({preventScroll:true})
 }
 function begin(){
   paused=true
   target=playhead=checkpoints[0]
   showTask(0)
   queue()
 }
 function leaveGame(restore){
   task=-1
   advancing=false
   game.hidden=true
   sequence.classList.remove('playing')
   links.forEach(b=>{b.removeAttribute('data-done');b.disabled=false})
   if(restore){
     startGame.focus({preventScroll:true})
     seek(scenes[0])
   }
 }
 startGame.onclick=begin
 exitGame.onclick=()=>leaveGame(true)
 game.addEventListener('keydown',e=>{if(e.key==='Escape')leaveGame(true)})
 function approach(value,goal,dt,tau){
   if(Math.abs(value-goal)<.0004)return goal
   return goal+(value-goal)*Math.exp(-dt/tau)
 }
 function pose(open){
   const closed=1-open,tilt=(8+8*closed)*Math.PI/180
   if(phone.matches){
     // Phone: the flat screen card swings up like a lid from its bottom edge.
     const lift=1-ease(open)
     lid.style.transform='translateY('+(18*lift)+'px) rotateX('+(-62*lift)+'deg) scale('+(1-.06*lift)+')'
     laptop.classList.remove('back-facing')
     screen.style.opacity=clamp((open-.2)/.5)
     return
   }
   if(mbp.ready){
     // Rendered MacBook: one frame per lid angle; the live screen switches on once the lid is fully open,
     // where the rendered display is an exact rectangle under it.
     const i=Math.round(open*(mbp.frames.length-1))
     if(i!==mbp.shown&&mbp.frames[i]){mbp.ctx.clearRect(0,0,mbp.canvas.width,mbp.canvas.height);mbp.ctx.drawImage(mbp.frames[i],0,0,mbp.canvas.width,mbp.canvas.height);mbp.shown=i;laptop.dataset.frame=i}
     laptop.style.transform='scale('+(1-.06*closed)+')'
     screen.style.opacity=i===mbp.frames.length-1?1:0
     return
   }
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
   // Opens over .62 of a screen of scroll: while the laptop rises through the viewport, or from the very
   // top when the page opens on it (closed at scroll 0, open as you start to scroll, closed again going up).
   const opening=clamp((y-lidFrom)/(height*.62))
   const closing=clamp(1-(distance-span-.25*height)/(.52*height))
   const goal=motion.matches||task!==-1?1:opening*closing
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
   const ready=!!updateEditor&&distance>-.45*height&&distance<span+.45*height
   if(task!==-1){
     if(advancing){
       playhead=motion.matches?target:Math.min(target,playhead+dt/2350)
       if(playhead===target)showTask(task+1)
       else queue()
     }
   }else if(!motion.matches){
     target=scrubAt(y)
     if(target>.9)target=.9+.1*glide(ramp(sendAt(y),.76,.96))
     playhead=ready?approach(playhead,target,dt,90):target
     if(playhead!==target)queue()
   }
   if(!updateEditor)return
   const t=playhead
   if(openness>0)updateEditor(t)
   const current=t<.305?0:t<.73?1:2
   if(current!==lastChapter){
     lastChapter=current
     links.forEach((b,i)=>i===current?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
   }
   captions.forEach((item,i)=>item.classList.toggle('is-current',i===current))
 }
 let lastPose=-1,lastY=null
 function render(now){
   frame=0
   if(document.hidden)return
   const dt=previousTime===null?16.67:Math.min(50,Math.max(1,now-previousTime))
   previousTime=now
   const y=scrollY
   const moved=layoutDirty||lastY!==y
   layoutDirty=false
   lastY=y
   chapter(y,dt)
   if(motion.matches){if(posed)sendClear()}
   else{
     const goal=sendAt(y)
     sendNow=sendNow<0?goal:approach(sendNow,goal,dt,90)
     if(sendNow!==lastSend||moved){sendPose(sendNow);lastSend=sendNow}
     if(sendNow!==goal)queue()
   }
   if(moved)reveal(dt)
   if(!frame)previousTime=null
 }
 function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
 function measure(){
   height=innerHeight
   origin=sequence.getBoundingClientRect().top+scrollY-88
   overlay=getComputedStyle(send).position==='absolute'
   if(overlay)seq.style.setProperty('--pin-h',el('.pin').offsetHeight+'px')
   const extra=overlay?height:send.offsetHeight+60
   span=Math.max(0,pin.offsetHeight-height+150)
   pinned=getComputedStyle(sequence).position==='sticky'
   lidFrom=Math.max(0,origin-height*.74)
   // The steps start .43 of a screen before the lid is fully open; the range ends where it did when the
   // laptop came after the hero, so the page opening on the laptop only adds a lead-in (the pin is longer).
   const base=pinned?origin-height*.1:origin-height*.55
   scrubStart=Math.max(base,lidFrom+height*.19)
   scrubRange=(pinned?Math.max(height*.6,pin.offsetHeight-height):Math.max(height*.9,(pin.offsetHeight-extra)*.8))-(scrubStart-base)
   scrubRange=Math.max(height*.6,scrubRange)
   // Send scene geometry at rest (layout boxes, transforms ignored), and its scroll range: right after the editor
   // reaches the send dialog while the laptop is held (desktop), or while the block crosses the viewport (in flow).
   envRel={x:env.offsetLeft,y:env.offsetTop,w:env.offsetWidth,h:env.offsetHeight}
   cardRel={x:envRel.x+card.offsetLeft,y:envRel.y+card.offsetTop,w:card.offsetWidth,h:card.offsetHeight}
   if(overlay){
     const edEnd=scrubStart+.9*scrubRange
     const held=pin.getBoundingClientRect().top+scrollY+pin.offsetHeight-parseFloat(getComputedStyle(pin).paddingBottom)-seq.offsetHeight-96
     sendStart=edEnd
     sendLen=Math.max(height*.5,Math.min(height*1.1,held-40-edEnd))
   }else{
     sendStart=send.getBoundingClientRect().top+scrollY-height*.8
     sendLen=height*.6
   }
   send.dataset.start=String(Math.round(sendStart))
   send.dataset.len=String(Math.round(sendLen))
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
   root.classList.toggle('sr-on',!motion.matches)
   if(motion.matches){playhead=target=task<0?scenes[0]:checkpoints[task+(advancing?1:0)]}
   measure()
 })
 document.fonts.ready.then(measure)
 if('ResizeObserver' in window){const layout=new ResizeObserver(measure);layout.observe(hero);layout.observe(pin)}
 measure()
 // Rendered MacBook (assets/3d): desktop only, fetched when the walkthrough is near. The CSS laptop stays
 // until every frame is decoded, so a slow or failed load never shows a half-built laptop.
 let near3d=false
 function load3d(){
   if(mbp.loading||mbp.ready||phone.matches)return
   mbp.loading=true
   fetch('/assets/3d/macbook.json').then(r=>r.ok?r.json():Promise.reject(r.status)).then(m=>{
     const last=m.frames-1,ids=motion.matches?[last]:Array.from({length:m.frames},(_,i)=>i)
     return Promise.all(ids.map(i=>{const im=new Image();im.decoding='async';im.src='/assets/3d/'+m.path.replace('###',String(i).padStart(3,'0'));return im.decode().then(()=>[i,im])})).then(list=>{
       const frames=new Array(m.frames).fill(null)
       list.forEach(([i,im])=>{frames[i]=im})
       for(let i=0;i<m.frames;i++)if(!frames[i])frames[i]=frames[last]
       mbp.canvas.width=m.width;mbp.canvas.height=m.height
       mbp.ctx=mbp.canvas.getContext('2d');mbp.frames=frames;mbp.shown=-1
       const s=m.screen
       Object.assign(hinge.style,{left:s.x*100+'%',top:s.y*100+'%',width:s.w*100+'%',height:s.h*100+'%',transform:''})
       lid.style.transform='';keyboard.style.transform=''
       laptop.style.setProperty('--mbp-aspect',m.width+'/'+m.height)
       laptop.classList.remove('back-facing');laptop.classList.add('is-3d')
       mbp.ready=true;lastPose=-1;measure()
     })
   }).catch(()=>{mbp.loading=false})
 }
 if(mbp.canvas&&'IntersectionObserver' in window){
   const watch=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();near3d=true;load3d()}},{rootMargin:'120% 0px'})
   watch.observe(sequence)
   phone.addEventListener('change',()=>{if(near3d)load3d();lastPose=-1;queue()})
 }
 const srGroups=[
   ['.walkthrough .chapter-title h2','heading'],['.walkthrough .anchors button','item'],['.walkthrough .step-copy','block'],
   ['.highlights .headline','heading'],['.tile','card'],['.stat-row>div','item'],
   ['.free-tools .headline','heading'],['.tool','card'],
   ['#otazky .split>div:first-child h2','heading'],['#otazky .split>div:first-child p','block'],['#otazky .postcard','media'],['.faq>details','item'],
   ['.closing .wrap>*','block'],['.footer-grid>*','item'],['.footer-base','block']
 ]
 const srItems=[]
 for(const [sel,kind] of srGroups){
   all(sel).forEach((e,i)=>{
     if(e.dataset.sr)return
     e.dataset.sr=kind
     e.style.setProperty('--i',String(i%6))
     if(kind==='heading'&&!e.querySelector('*')){
       // Words keep their natural wrapping; each one rises inside its own line mask.
       const words=e.textContent.trim().split(/\s+/)
       e.setAttribute('aria-label',e.textContent.trim())
       e.replaceChildren(...words.flatMap((w,j)=>{const m=document.createElement('span'),inner=document.createElement('span');m.className='sr-w';m.setAttribute('aria-hidden','true');inner.textContent=w;inner.style.setProperty('--j',String(j));m.append(inner);return j<words.length-1?[m,' ']:[m]}))
     }
     srItems.push({el:e,live:e.matches('.tile,.tool')})
   })
 }
 const depth=all('.tile .ill,#otazky .postcard')
 function reveal(){
   if(motion.matches)return
   const vh=height
   const tops=srItems.map(it=>it.el.getBoundingClientRect().top)
   const centres=depth.map(d=>{const r=d.getBoundingClientRect();return r.bottom<0||r.top>vh?null:(r.top+r.height/2-vh/2)/vh})
   const atEnd=scrollY>=document.documentElement.scrollHeight-vh-2
   srItems.forEach((it,i)=>{
     const on=it.el.classList.contains('sr-in')
     if(!on&&(tops[i]<vh*.88||atEnd&&tops[i]<vh)){it.el.classList.add('sr-in');if(it.live)it.el.classList.add('is-live')}
     else if(on&&tops[i]>vh){it.el.classList.remove('sr-in');if(it.live)it.el.classList.remove('is-live')}
   })
   depth.forEach((d,i)=>{if(centres[i]!==null)d.style.translate='0 '+(centres[i]*-22).toFixed(1)+'px'})
 }
 if(!motion.matches){root.classList.add('sr-on','m-on');layoutDirty=true;queue()}
})()
