// Serialized into the initial home HTML. Keep this function self-contained.
export function startHero(){
 const controller=new AbortController()
 const {signal}=controller
 const listen=(event,fn,opts={})=>window.addEventListener(event,fn,{...opts,signal})
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement
 if(reduce.matches||!window.IntersectionObserver||!Element.prototype.animate)return
 if(location.pathname!=='/'||location.hash)return
 root.dataset.flow='waiting'
 const active=new Set(),ease='cubic-bezier(.31,.06,.16,1)'
 function animate(el,frames,duration,delay=0,easing=ease,fill='backwards'){
   const a=el.animate(frames,{duration,delay,easing,fill})
   active.add(a);a.onfinish=a.oncancel=()=>active.delete(a)
   return a
 }
 let stopped=false,hero
 function finish(){delete root.dataset.flow;hero?.disconnect()}
 function stop(){
   if(stopped)return
   stopped=true
   controller.abort()
   clearTimeout(watchdog)
   finish()
   for(const a of active)a.cancel()
 }
 reduce.addEventListener('change',stop,{signal})
 listen('keydown',e=>{if(e.key==='Escape')stop()})
 listen('pagehide',stop)
 const watchdog=setTimeout(stop,10000)
 let lastY=scrollY
 listen('scroll',()=>{
   if(Math.abs(scrollY-lastY)>.65*innerHeight){
     finish()
     for(const a of active)a.cancel()
   }
   lastY=scrollY
 },{passive:true})
 listen('focusin',e=>{if(e.target.matches(':focus-visible'))stop()})
 function mount(){
  if(stopped)return

  const visual=document.querySelector('.being-hero__visual')
  if(visual){
   const art=visual.querySelector('.being-hero__art'),stage=visual.querySelector('.stage')
   hero=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    hero.disconnect()
    if(stopped||!root.dataset.flow)return
    root.dataset.flow='playing'
    const layers=[...stage.querySelectorAll('.layer')]
    const animations=layers.map((el,i)=>{
      const c=getComputedStyle(el),x=parseFloat(c.getPropertyValue('--x'))+parseFloat(c.getPropertyValue('--w'))/2-50
      const y=parseFloat(c.getPropertyValue('--y'))+parseFloat(c.getPropertyValue('--h'))/2-50
      const angle=Math.atan2(y,x)
      return animate(el,[{translate:Math.cos(angle)*visual.clientWidth*.59+'px '+Math.sin(angle)*visual.clientHeight*.59+'px',rotate:(i%2?13:-12)+'deg',opacity:0,scale:.78},{opacity:.21,offset:.42},{translate:'0px 0px',rotate:'0deg',opacity:c.getPropertyValue('--a'),scale:1}],2680,i*75,'cubic-bezier(.32,.08,.24,1)','both')
    })
    Promise.all([...animations.map(a=>a.finished),art.decode()]).then(async()=>{
      if(stopped||!root.dataset.flow)return
      performance.mark('layers-settled')
      const reveal=animate(art,[{opacity:0},{opacity:1}],1450,65,ease,'both')
      animate(stage,[{opacity:1},{opacity:0}],1320,160,ease,'both')
      await reveal.finished
      finish();clearTimeout(watchdog)
      for(const a of [...animations,reveal,...stage.getAnimations()])a.cancel()
    }).catch(()=>{if(!stopped)finish()})
   },{threshold:.08})
   hero.observe(visual)
  }
 }
 mount()
 return stop
}
