(()=>{
 const demo=document.querySelector('.hero .demo')
 if(!demo)return
 const find=s=>demo.querySelector(s)
 const sk=document.documentElement.lang==='sk'
 const journey=document.createElement('div')
 journey.className='journey'
 journey.setAttribute('role','group')
 journey.setAttribute('aria-label',sk?'Ukážka platby':'Ukázka platby')
 const labels=sk?['Vystavenie','QR platba','Uhradené']:['Vystavení','QR platba','Uhrazeno']
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const total=find('.amount-label'),due=total.textContent,cap=find('.qr-cap'),format=cap.textContent
 const steps=[0,1800,4200,5800],end=steps[3]
 let time=0,frame=0,last=null,active=-1,visible=false,playing=true
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='playback'
 journey.append(toggle)
 const buttons=labels.map((text,i)=>{
   const btn=document.createElement('button')
   btn.type='button'
   btn.className='stage'
   btn.textContent=text
   btn.onclick=()=>select(i)
   journey.append(btn)
   return btn
 })
 demo.append(journey)
 function controls(){
   const done=time===end
   const label=playing?(sk?'Pozastaviť':'Pozastavit'):done?(sk?'Prehrať znova':'Přehrát znovu'):(sk?'Pokračovať':'Pokračovat')
   toggle.title=label
   toggle.setAttribute('aria-label',label)
   const path=playing?'M8 5v14M16 5v14':done?'M4 10a8 8 0 1 1 2 8M4 4v6h6':'M7 5l11 7-11 7Z'
   toggle.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 }
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>1-(1-x)**3
 const rows=['.doc-parties','.doc-line','.doc-foot'].map(find)
 const qr=find('.qr'),finder=find('.finder'),laser=find('.laser'),receipt=find('.receipt'),tick=find('.receipt path')
 function draw(){
   const i=time<steps[1]?0:time<steps[2]?1:2
   if(i!==active){
     active=i
     demo.classList.toggle('is-paid',i===2)
     total.textContent=i===2?labels[2]:due
     cap.textContent=i===2?(sk?'Prijatá platba':'Přijatá platba'):format
     find('.sheet-doc').setAttribute('aria-label',[(sk?'Ukážka faktúry':'Ukázka faktury'),find('.doc-no').textContent,find('.doc-total').textContent,labels[i]].join(', '))
     buttons.forEach((b,j)=>{
       b.setAttribute('aria-pressed',String(i===j))
       if(i===j)b.setAttribute('aria-current','step')
       else b.removeAttribute('aria-current')
     })
   }
   buttons.forEach((b,j)=>b.style.setProperty('--progress',clamp((time-steps[j])/(steps[j+1]-steps[j]))))
   rows.forEach((row,n)=>{
     const p=ease(clamp((time-150*n)/650))
     row.style.opacity=p
     row.style.transform='translateY('+((1-p)*14)+'px)'
   })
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
 function step(now){
   if(last!==null)time=Math.min(end,time+now-last)
   last=now
   draw()
   if(time===end){playing=false;controls();return}
   frame=requestAnimationFrame(step)
 }
 function sync(){
   cancelAnimationFrame(frame)
   last=null
   if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(step)
   controls()
 }
 function select(i){
   playing=false
   time=[1400,2700,end][i]
   draw()
   sync()
 }
 toggle.onclick=()=>{
   if(time===end)time=0
   playing=!playing
   sync()
 }
 if(motion.matches)select(2)
 else{draw();controls()}
 motion.addEventListener('change',()=>{if(motion.matches)select(2)})
 document.addEventListener('visibilitychange',sync)
 if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{
     visible=entry.intersectionRatio>=.4
     sync()
   },{threshold:.4}).observe(demo)
 }else{visible=true;sync()}
})()
