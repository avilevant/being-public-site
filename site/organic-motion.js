import { startHero } from './hero-intro.js'

// Public presentation only. Scope observers and animations to one route.
export function startMotion(){
 const controller=new AbortController()
 const {signal}=controller
 const listen=(event,fn,opts={})=>window.addEventListener(event,fn,{...opts,signal})
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement
 if(reduce.matches||!window.IntersectionObserver||!Element.prototype.animate)return
 // Adopt the parser-started animation once. Client navigations start their own.
 const stopHero=window.__beingHeroStop || startHero()
 delete window.__beingHeroStop
 const active=new Set(),ease='cubic-bezier(.31,.06,.16,1)'
 function animate(el,frames,duration,delay=0,easing=ease,fill='backwards'){
   const a=el.animate(frames,{duration,delay,easing,fill})
   active.add(a);a.onfinish=a.oncancel=()=>active.delete(a)
   return a
 }
 const fadeArt='main img:not(.being-hero__art,.person),main .being-inner__article-item > svg'
 root.dataset.slowArt=''
 root.dataset.motionReady=''
 let artObserver
 const artRuns=new Set()
 function showArt(){
   delete root.dataset.slowArt
   artObserver?.disconnect()
   for(const a of artRuns)a.cancel()
 }
 function setupArt(){
   // Start decoding offscreen artwork before the reveal observer needs it.
   const warm=new IntersectionObserver(entries=>{
     for(const {target:img,isIntersecting} of entries){
       if(!isIntersecting)continue
       warm.unobserve(img)
       img.loading='eager'
       img.decode().catch(()=>{})
     }
   },{rootMargin:'1400px 0px'})
   signal.addEventListener('abort',()=>warm.disconnect(),{once:true})
   document.querySelectorAll('main img[loading="lazy"]').forEach(img=>warm.observe(img))
   artObserver=new IntersectionObserver(entries=>{
     for(const {target:el,isIntersecting:on} of entries){
       if(!on)continue
       artObserver.unobserve(el)
       const ready=el instanceof HTMLImageElement?el.decode():Promise.resolve()
       ready.then(()=>{
         if(stopped)return
         el.dataset.arrived=''
         const r=el.getBoundingClientRect()
         if(stopped||r.bottom<0||r.top>=innerHeight)return
         const a=animate(el,[{opacity:.025},{opacity:getComputedStyle(el).opacity}],2400,0,'cubic-bezier(.35,0,.26,1)')
         artRuns.add(a)
         a.finished.then(()=>artRuns.delete(a),()=>artRuns.delete(a))
       },()=>{el.dataset.arrived=''})
     }
   })
   document.querySelectorAll(fadeArt).forEach(e=>artObserver.observe(e))
 }
 let stopped=false,io,grid
 function stop(){
   if(stopped)return
   stopped=true
   controller.abort()
   stopHero?.()
   delete root.dataset.reading
   showArt();io?.disconnect()
   for(const a of active)a.cancel()
   document.querySelectorAll('.flow-trace,.flow-dot,.flow-depth').forEach(e=>e.remove())
   grid?.classList.remove('tracing');document.querySelectorAll('.flow-band').forEach(el=>el.classList.remove('flow-band'))
 }
 reduce.addEventListener('change',stop,{signal})
 listen('keydown',e=>{if(e.key==='Escape')stop()})
 listen('pagehide',stop)
 let lastY=scrollY
 listen('scroll',()=>{
   if(Math.abs(scrollY-lastY)>.65*innerHeight){
     for(const a of active)a.cancel()
   }
   lastY=scrollY
 },{passive:true})
 listen('focusin',e=>{if(e.target.matches(':focus-visible'))stop()})
 function mount(){
  if(stopped)return
  setupArt()
  function reading(){
  if(stopped)return
  grid=document.querySelector('.being-process__grid')
  function trace(){
   const steps=[...grid.querySelectorAll('.being-step')]
   const ys=steps.map(s=>{const r=s.querySelector('.being-step__marker').getBoundingClientRect();return r.top+r.height/2-grid.getBoundingClientRect().top})
   const h=ys.at(-1)-ys[0];if(!(h>0))return
   grid.classList.add('tracing')
   function mark(cls,y){
    const el=document.createElement('span');el.className=cls;el.ariaHidden='true';el.style.top=y+'px';grid.append(el);return el
   }
   const line=mark('flow-trace',ys[0]);line.style.height=h+'px'
   animate(line,[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],2850,0,'linear')
   steps.forEach((s,i)=>{
    const delay=(ys[i]-ys[0])/h*2850
    animate(mark('flow-dot',ys[i]-4),[{scale:0},{scale:1}],420,delay)
    animate(s.querySelector('.being-step__content'),[{translate:'0 5px',opacity:.86},{translate:'0 0',opacity:1}],750,delay)
    animate(s.querySelector('.being-step__num'),[{color:'#a34e39',scale:1.035},{scale:1}],850,delay)
   })
   const reset=()=>{grid.classList.remove('tracing');grid.querySelectorAll('.flow-trace,.flow-dot').forEach(x=>x.remove())}
   listen('resize',reset,{once:true})
  }
  if(stopped)return
  root.dataset.reading='ready'
  const chunks='.payload-richtext > :is(h2,h3),.being-inner__article > .being-inner__cta-row,.privacy-section > :is(h2,h3)'
  const cards='.being-topic,.being-inner__topic,.being-inner__article-item,.a1-symptom,.a1-step,.being-inner__price-col,.being-faq__items > details,.video-card'
  const bands='main :is(.being-inner,.being-home) > section,main > .page-hero + .section,main .practice > p:last-of-type + *'
  function enter(el){
    if(el===grid){trace();return}
    if(el.matches(chunks)){
      animate(el,[{translate:'0 12px',opacity:.88},{translate:'0 0',opacity:1}],1050)
      return
    }
    const card=el.matches(cards)
    const rect=el.getBoundingClientRect()
    if(rect.bottom<0||el.contains(document.activeElement))return
    if(card){
      const siblings=[...el.parentElement.children].filter(c=>c.matches(cards))
      const index=siblings.filter(e=>Math.abs(e.offsetTop-el.offsetTop)<4&&e.offsetLeft>el.offsetLeft).length
      const delay=Math.min(index,3)*105
      animate(el,[{translate:'0 13px',opacity:.78},{translate:'0 0',opacity:1}],940,delay)
      return
    }
    for(const child of el.children){
      if(child.matches(cards+',.flow-depth,.being-closing__svg,.being-about__transition,.being-process__grid,svg,script,style')||!child.offsetHeight||getComputedStyle(child).position==='absolute')continue
      animate(child,[{translate:'0 17px',opacity:.86},{translate:'0 0',opacity:1}],1120)
    }
  }
  io=new IntersectionObserver(entries=>{
    for(const {target:el,isIntersecting:on} of entries){
      if(!on)continue
      io.unobserve(el)
      enter(el)
    }
  },{rootMargin:'0px 0px 2% 0px'})
  for(const el of document.querySelectorAll(bands)){
    if(!getComputedStyle(el,'::before').maskImage.includes('svg'))continue
    el.classList.add('flow-band')
    const depth=document.createElement('span')
    depth.className='flow-depth'
    depth.ariaHidden='true'
    el.append(depth)
  }
  for(const el of document.querySelectorAll(bands+','+chunks+','+cards+',.being-process__grid')){
    if(el===grid||el.getBoundingClientRect().top>=innerHeight)io.observe(el)
  }
  }
  reading()
 }
 mount()
 return stop
}
