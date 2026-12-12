(()=>{
 const hero=document.querySelector('.hero'), demo=hero?.querySelector('.demo')
 if(!demo || !demo.querySelector('.qr-wrap')) return
 const sk=document.documentElement.lang.startsWith('sk')
 const journey=document.createElement('div')
 journey.className='journey'
 hero.before(journey)
 journey.append(hero)
 const track=document.createElement('div')
 track.className='track'
 track.setAttribute('role','group')
 track.setAttribute('aria-label',sk?'Priebeh platby':'Průběh platby')
 for(const label of (sk?['Vystavenie','QR platba','Uhradené']:['Vystavení','QR platba','Uhrazeno'])){
   const step=document.createElement('button')
   step.type='button'
   const progress=[0,.5,.92][track.childElementCount]
   step.onclick=()=>{
     const top=scrollY+journey.getBoundingClientRect().top-72
     scrollTo({top:top+progress*(journey.offsetHeight-hero.offsetHeight),behavior:reduce.matches?'instant':'smooth'})
   }
   step.textContent=label
   track.append(step)
 }
 const paper=demo.querySelector('.paper-stack')
 const scan=document.createElement('div')
 scan.className='scan-line'
 demo.querySelector('.qr-wrap').append(scan)
 const receipt=document.createElement('div')
 receipt.className='receipt'
 receipt.setAttribute('aria-hidden','true')
 receipt.innerHTML='<i>✓</i><div>'+(sk?'Prijatá platba':'Přijatá platba')+'<b></b></div>'
 receipt.querySelector('b').textContent='+ '+demo.querySelector('.doc-total').textContent
 demo.append(receipt)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=x=>Math.max(0,Math.min(x,1))
 let pinned=false, pending=false, previous=-1
 function render(){
   pending=false
   const rect=journey.getBoundingClientRect()
   const p=reduce.matches?1:pinned?clamp((72-rect.top)/(rect.height-hero.offsetHeight)):
     clamp((Math.min(innerHeight*.68,journey.offsetHeight*.62)-demo.getBoundingClientRect().top)/(demo.offsetHeight*.92))
   if(previous===p) return
   previous=p
   const paid=clamp((p-.69)*6)
   const phase=p<.28?0:p<.72?1:2
   Array.from(track.children).forEach((el,i)=>{
     if(i===phase)el.setAttribute('aria-current','step')
     else el.removeAttribute('aria-current')
     el.style.setProperty('--fill',clamp((p-[0,.28,.72][i])/[.28,.44,.2][i])*100+'%')
   })
   const tilt=pinned?1-clamp(p*3):0
   paper.style.transform='rotateY('+(-12*tilt)+'deg) rotateZ('+(3*tilt)+'deg) scale('+(1+.055*Math.sin(p*Math.PI)+.055*tilt)+')'
   scan.style.top=clamp((p-.28)/.43)*85+'%'
   scan.style.opacity=phase===1?1:0
   demo.classList.toggle('is-paid',phase===2)
   receipt.style.opacity=paid
   receipt.style.transform='translateY('+((1-paid)*22)+'px)'
 }
 function layout(){
   previous=-1
   pinned=!reduce.matches && innerWidth>=1080 && innerHeight>=hero.querySelector('.hero-grid').offsetHeight+198
   journey.classList.toggle('pinned',pinned)
   if(pinned && !track.isConnected)hero.append(track)
   else if(!pinned)track.remove()
   render()
 }
 layout()
 document.fonts.ready.then(layout)
 addEventListener('resize',layout)
 reduce.addEventListener('change',layout)
 addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(render)}},{passive:true})
})()
