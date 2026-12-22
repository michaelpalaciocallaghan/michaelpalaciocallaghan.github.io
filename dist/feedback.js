// Icons and counts belong to the portfolio as a whole. A season change only
// changes the visible SVG. It never starts a visit or resets a reaction.
;(() => {
  const dock=document.querySelector('.feedback')
  const toggle=dock.querySelector('#react-toggle')
  const picker=dock.querySelector('#react-picker')
  const list=dock.querySelector('#reaction-list')
  const message=dock.querySelector('#reaction-message')
  const visits=dock.querySelector('.visits')
  const options=[
    ['up','Thumbs up'],['down','Thumbs down'],['heart','Heart'],['star','Star'],
    ['smile','Smile'],['fire','Fire'],['cheer','Celebrate'],['rocket','Rocket']
  ]
  const host=location.hostname
  const shared=location.protocol==='https:'&&!host.endsWith('.chatgpt.site')&&
    !['localhost','127.0.0.1','[::1]'].includes(host)
  const short=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:0})
  const full=new Intl.NumberFormat('en-US')
  const compact=n=>n<1000?String(n):short.format(n)
  // Size the stack from the scene's lower edge. Use whole, scrollable
  // rows when there isn't room for all eight reactions.
  const stage=document.querySelector('.world')
  const section=document.querySelector('#experience')
  function fitDock(){
    const css=getComputedStyle(dock)
    const bottom=parseFloat(css.bottom)
    const inset=parseFloat(css.paddingTop)*2+2+3*parseFloat(css.rowGap)
    const button=parseFloat(css.getPropertyValue('--button'))
    const edge=stage.classList.contains('stacked')?1:.815
    const room=section.clientHeight-stage.clientHeight*edge-bottom-inset-button-6
    const row=Math.min(35,Math.max(29,Math.floor(room/(options.length+2))))
    dock.style.setProperty('--item-size',row+'px')
    dock.style.setProperty('--visible-rows',Math.max(2,Math.min(options.length,Math.floor(room/row)-2)))
  }
  const observer=new ResizeObserver(fitDock)
  observer.observe(stage)
  observer.observe(section)
  fitDock()
  const ns='http://www.w3.org/2000/svg'
  function glyph(key){
    const svg=document.createElementNS(ns,'svg')
    svg.setAttribute('viewBox','0 0 32 32')
    svg.setAttribute('aria-hidden','true')
    svg.setAttribute('class','glyph')
    for(const season of ['c','w']){
      const use=document.createElementNS(ns,'use')
      use.setAttribute('href','#'+season+'-'+key)
      svg.append(use)
    }
    return svg
  }
  toggle.append(glyph('plus'))
  visits.prepend(glyph('eye'))
  dock.querySelector('#homebase').prepend(glyph('home'))

  // Anonymous counters use separate keys for page loads and each reaction.
  // Reading a reaction must never itself count as a vote.
  async function counter(key,readOnly=false){
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),4500)
    try {
      const url='https://counterapi.com/api/'+encodeURIComponent(host)+'/view/'+key
      const res=await fetch(url+(readOnly?'?readOnly=true':''),{
        credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
        signal:controller.signal,keepalive:!readOnly
      })
      if(res.ok){
        const {value}=await res.json()
        if(Number.isSafeInteger(value)&&value>=(readOnly?0:1))return value
      }
    } catch {} finally {clearTimeout(timeout)}
    // Don't retry an uncertain increment. It may already have reached the server.
    return null
  }
  function read(key){
    try{
      const n=Number(localStorage.getItem(key))
      if(Number.isSafeInteger(n)&&n>0)return n
    }catch{}
    return 0
  }
  function write(key,n){try{localStorage.setItem(key,String(n))}catch{}}
  async function visit(){
    const key='mp.browserViews'
    const local=read(key)+1
    write(key,local)
    const total=shared?await counter('mp-portfolio'):null
    const n=total??local
    visits.querySelector('span').textContent=compact(n)
    visits.title=full.format(n)+(total===null?' local':'')+(n===1?' visit':' visits')+
      (total===null?' in this browser':' since the counter was added')
    visits.setAttribute('aria-label',visits.title)
  }

  function setPicker(open,returnFocus=false){
    picker.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    if(open)picker.firstElementChild.focus({preventScroll:true})
    else if(returnFocus)toggle.focus({preventScroll:true})
  }
  toggle.onclick=()=>setPicker(picker.hidden)
  document.addEventListener('pointerdown',e=>{
    if(!picker.hidden&&!picker.contains(e.target)&&!toggle.contains(e.target))setPicker(false)
  })
  document.addEventListener('focusin',e=>{
    if(!picker.hidden&&!picker.contains(e.target)&&e.target!==toggle)setPicker(false)
  })
  document.addEventListener('keydown',e=>{
    if(picker.hidden)return
    if(e.key==='Escape'){
      e.preventDefault();setPicker(false,true);return
    }
    const buttons=Array.from(picker.children)
    const i=buttons.indexOf(document.activeElement)
    const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4,Home:-i,End:buttons.length-1-i}
    if(Object.hasOwn(move,e.key)){
      e.preventDefault()
      buttons[(i+move[e.key]+buttons.length)%buttons.length].focus()
    }
  },true)

  function reveal(el){
    const item=el.getBoundingClientRect(),box=list.getBoundingClientRect()
    if(item.top<box.top)list.scrollTop+=item.top-box.top
    if(item.bottom>box.bottom)list.scrollTop+=item.bottom-box.bottom
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&el.animate){
      el.firstElementChild.animate([
        {transform:'scale(.76)'},{transform:'scale(1.28) rotate(-9deg)'},{transform:'scale(1)'}
      ],{duration:310,easing:'ease-out'})
    }
  }
  function reaction([key,name]){
    const id='mp.reaction.'+key
    const apiKey='mp-reaction-'+key
    const choice=document.createElement('button')
    choice.type='button'
    choice.title=name
    choice.setAttribute('aria-label',name)
    choice.append(glyph(key))
    picker.append(choice)
    const row=document.createElement('button')
    row.type='button'
    row.className='reaction'
    const label=document.createElement('span')
    row.append(glyph(key),label)
    row.hidden=true
    list.append(row)
    let local=read(id),total=null,pending=0,version=0,best=null
    function render(){
      const count=total===null?local:total+pending
      row.hidden=count===0
      list.hidden=!list.querySelector('button:not([hidden])')
      label.textContent=compact(count)
      row.title=name+' · '+full.format(count)+(total===null?' in this browser':'')+'. Add one more'
      row.setAttribute('aria-label',row.title)
      return count
    }
    async function add(){
      ++version
      local=Math.max(local,read(id))+1
      write(id,local)
      pending++
      const count=render()
      message.textContent=name+', '+full.format(count)
      reveal(row)
      if(!shared){pending--;return}
      const value=await counter(apiKey)
      pending--
      // Keep rapid taps visible even if the network responds out of order.
      if(value!==null)best=Math.max(best??0,value)
      if(!pending){
        if(best===null)message.textContent=name+' saved in this browser only'
        total=best
        best=null
        render()
      }
    }
    choice.onclick=()=>{setPicker(false,true);add()}
    row.onclick=add
    window.addEventListener('storage',e=>{
      if(e.key!==id||shared)return
      local=read(id);render()
    })
    render()
    return async()=>{
      if(!shared||version)return
      const value=await counter(apiKey,true)
      if(!version&&value!==null){total=value;render()}
    }
  }
  const initReactions=options.map(reaction)
  function start(){
    visit()
    initReactions.forEach(load=>load())
  }
  if(document.prerendering)document.addEventListener('prerenderingchange',start,{once:true})
  else start()
})()
