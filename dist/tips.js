// One shared tooltip for every control with data-tip. Names for assistive
// technology come from aria-label, so the bubble itself is decorative.
;(() => {
  const tip=document.createElement('div')
  tip.id='tip'
  tip.setAttribute('aria-hidden','true')
  tip.hidden=true
  document.body.append(tip)
  const dock=document.querySelector('.feedback')
  let owner=null,timer
  function hide(){clearTimeout(timer);owner=null;tip.hidden=true}
  function show(el){
    if(!el.isConnected||!el.dataset.tip)return
    tip.textContent=el.dataset.tip
    tip.hidden=false
    const a=el.getBoundingClientRect(),b=tip.getBoundingClientRect()
    // Controls stacked in a column are labelled from the side.
    if(el.closest('.feedback')&&a.left>b.width+16&&!el.closest('#react-picker')){
      tip.style.left=dock.getBoundingClientRect().left-b.width-8+'px'
      tip.style.top=a.top+(a.height-b.height)/2+'px'
      return
    }
    const left=Math.max(8,Math.min(innerWidth-b.width-8,a.left+a.width/2-b.width/2))
    const above=a.top-b.height-8
    tip.style.left=left+'px'
    tip.style.top=(above>6?above:a.bottom+8)+'px'
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return
    const el=e.target.closest?.('[data-tip]')
    if(el===owner)return
    hide()
    if(el){owner=el;timer=setTimeout(show,320,el)}
  })
  document.addEventListener('focusin',e=>{
    const el=e.target.closest('[data-tip]')
    hide()
    if(el&&e.target.matches(':focus-visible')){owner=el;show(el)}
  })
  document.addEventListener('focusout',hide)
  document.addEventListener('pointerdown',hide)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},true)
  addEventListener('scroll',hide,{passive:true,capture:true})
  document.documentElement.addEventListener('pointerleave',hide)
  new ResizeObserver(()=>{if(owner&&!tip.hidden)show(owner)}).observe(dock)
})()
