(()=>{
 const demo=document.querySelector('.hero .demo')
 if(!demo)return
 const find=s=>demo.querySelector(s)
 const sk=document.documentElement.lang==='sk'
 const labels=sk?['Vystavenie','QR platba','Uhradené']:['Vystavení','QR platba','Uhrazeno']
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const phone=matchMedia('(max-width:600px)')
 const total=find('.amount-label'),due=total.textContent
 const steps=[0,1800,4200,5800],end=steps[3]
 let time=0,active=-1
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>1-(1-x)**3
 const qr=find('.qr'),finder=find('.finder'),laser=find('.laser'),receipt=find('.receipt'),tick=find('.receipt path')
 const stack=find('.paper-stack')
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
   stack.style.translate='0 '+(-4*lift)+'%'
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
 let frame=0,start=0,travel=1,lastProgress=-1,span=1,height=1,origin=0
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
   // Opens while the laptop rises through the lower part of the viewport, so the lid move is seen.
   const opening=clamp(1+(distance+height*.12)/(height*.62))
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
   const edges=[0,.305,.73,1]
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
   const goal=motion.matches?0:clamp((y-start)/travel)
   const progress=motion.matches||lastProgress<0||y>origin-height*.72?goal:approach(lastProgress,goal,dt,67)
   if(progress!==lastProgress){
     time=progress*end
     draw()
     lastProgress=progress
   }
   if(progress!==goal)queue()
   chapter(y,dt)
   if(moved)reveal(dt)
   if(!frame)previousTime=null
 }
 function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
 function measure(){
   height=innerHeight
   origin=sequence.getBoundingClientRect().top+scrollY-88
   span=Math.max(0,pin.offsetHeight-height+150)
   pinned=getComputedStyle(sequence).position==='sticky'
   scrubStart=pinned?origin-height*.1:origin-height*.55
   scrubRange=pinned?Math.max(height*.6,pin.offsetHeight-height):Math.max(height*.9,pin.offsetHeight*.8)
   travel=Math.max(180,hero.offsetHeight*.52)
   start=Math.max(0,origin-hero.offsetHeight*.92)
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
 const heroDemo=el('.hero .demo')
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
   // Hand-off: the envelope drifts up and settles back as the walkthrough slides over the hero.
   const h=clamp(scrollY/Math.max(1,hero.offsetHeight))
   heroDemo.style.translate='0 '+(-60*h).toFixed(1)+'px'
   heroDemo.style.scale=String(1-.05*h)
 }
 if(!motion.matches){root.classList.add('sr-on','m-on');layoutDirty=true;queue()}
})()
