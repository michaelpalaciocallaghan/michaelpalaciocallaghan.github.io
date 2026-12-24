// Icons and counts belong to the portfolio as a whole. Changing the look only
// restyles the icons. It never starts a visit or resets a reaction.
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
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    svg.setAttribute('class','glyph')
    const use=document.createElementNS(ns,'use')
    setIcon(use,key)
    svg.append(use)
    return svg
  }
  toggle.append(glyph('react'))
  visits.prepend(glyph('eye'))
  dock.querySelector('#homebase').prepend(glyph('house'))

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
  // Each click gets an independent receipt. Only the server owns the totals.
  const endpoint=dock.dataset.counts
  const note=dock.querySelector('#sync-note')
  const keys=['visit',...options.map(([k])=>k)]
  const rows=new Map()
  // One of each reaction per person. The server keeps no record of people, so
  // this browser remembers which ones it has sent.
  const given='mp.given.v1',mine=new Set()
  function recall(){
    try{for(const k of JSON.parse(localStorage.getItem(given)||'[]'))if(keys.includes(k))mine.add(k)}catch{}
  }
  const remember=()=>{try{localStorage.setItem(given,JSON.stringify([...mine]))}catch{}}
  recall()
  window.addEventListener('storage',e=>{if(e.key===given){recall();render()}})
  let totals=null,reading=false,sending=false,revision=0,timer,notice
  const outbox='mp.unsent.v23'
  const queue=[]
  function storeQueue(){
    try{sessionStorage.setItem(outbox,JSON.stringify(queue))}catch{}
  }
  try{
    const saved=JSON.parse(sessionStorage.getItem(outbox)||'[]')
    for(const item of saved){
      if(item&&keys.includes(item.kind)&&typeof item.id==='string'&&Date.now()-item.created<43200000)queue.push(item)
    }
  }catch{}
  function showNote(text,temporary=false){
    clearTimeout(notice)
    note.textContent=text
    note.hidden=!text
    if(temporary)notice=setTimeout(()=>showNote(''),3600)
  }
  function render(){
    const n=totals?.visit
    visits.querySelector('span').textContent=n===undefined?'…':compact(n)
    visits.dataset.tip=n===undefined?'Connecting to visit totals':full.format(n)+(n===1?' visit':' visits')
    visits.setAttribute('aria-label',visits.dataset.tip)
    const pending=Object.create(null)
    for(const item of queue)pending[item.kind]=(pending[item.kind]||0)+1
    let visible=false
    for(const [key,{name,row,label,choice}] of rows){
      const count=(totals?.[key]||0)+(pending[key]||0)
      row.hidden=count===0
      if(count)visible=true
      label.textContent=compact(count)
      row.dataset.tip=name+' · '+full.format(count)+(pending[key]?' · saving':'')+(mine.has(key)?' · You added this':'. Add yours')
      row.setAttribute('aria-label',row.dataset.tip)
      row.classList.toggle('saving',!!pending[key])
      for(const b of [row,choice]){
        b.classList.toggle('mine',mine.has(key))
        b.setAttribute('aria-disabled',mine.has(key))
      }
      choice.dataset.tip=name+(mine.has(key)?' · You added this':'')
      choice.setAttribute('aria-label',choice.dataset.tip)
    }
    list.hidden=!visible
  }
  for(const [key,name] of options){
    const choice=document.createElement('button')
    choice.type='button'
    choice.dataset.tip=name
    choice.dataset.kind=key
    choice.setAttribute('aria-label',name)
    choice.append(glyph(key))
    picker.append(choice)
    const row=document.createElement('button')
    row.type='button'
    row.className='reaction'
    row.dataset.kind=key
    const label=document.createElement('span')
    row.append(glyph(key),label)
    list.append(row)
    rows.set(key,{name,row,label,choice})
    choice.onclick=()=>{setPicker(false,true);add(key)}
    row.onclick=()=>add(key)
  }
  async function request(event){
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),7000)
    try{
      const write=Boolean(event)
      const res=await fetch(endpoint,{
        cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer',
        method:write?'POST':'GET',signal:controller.signal,
        body:write?JSON.stringify({kind:event.kind,id:event.id}):undefined,
        keepalive:write
      })
      if(!res.ok)throw Error('Request failed')
      const data=(await res.json()).totals
      if(!data||keys.some(k=>!Number.isSafeInteger(data[k])||data[k]<0))throw Error('Invalid totals')
      return data
    }finally{clearTimeout(timeout)}
  }
  function accept(snapshot){
    const previous=totals
    // Monotonic counters also protect against a delayed or stale read.
    totals=Object.fromEntries(keys.map(k=>[k,Math.max(previous?.[k]||0,snapshot[k])]))
    showNote('')
    render()
    if(!previous)return
    for(const [k,{row,name}] of rows){
      if(totals[k]>previous[k]){
        reveal(row)
        message.textContent=name+', '+full.format(totals[k])
      }
    }
  }
  function schedule(ms=5000){
    clearTimeout(timer)
    if(!document.hidden)timer=setTimeout(sync,ms)
  }
  async function sync(){
    if(sending)return
    if(queue.length){send();return}
    if(reading||document.hidden)return
    reading=true
    const before=revision
    let delay=5000
    try{
      const result=await request()
      if(before===revision)accept(result)
    }catch{
      if(before===revision)showNote(totals?'Reconnecting…':'Counts unavailable. Retrying…',true)
      delay=12000
    }finally{
      reading=false
      if(before===revision)schedule(delay)
    }
  }
  let failures=0
  async function send(){
    if(sending||!queue.length)return
    sending=true
    clearTimeout(timer)
    try{
      while(queue.length){
        const item=queue[0]
        if(Date.now()-item.created>43200000){
          queue.shift();storeQueue();mine.delete(item.kind);remember();render();showNote('An unsent action expired.',true);continue
        }
        const result=await request(item)
        failures=0
        queue.shift()
        storeQueue()
        accept(result)
      }
    }catch{
      failures+=1
      const hasVote=queue.some(item=>item.kind!=='visit')
      showNote(hasVote?'Reaction pending. Retrying…':'Reconnecting to counts…',!hasVote)
    }finally{
      sending=false
      schedule(failures?Math.min(30000,1500*2**Math.min(5,failures-1)):5000)
    }
  }
  function add(kind){
    if(kind!=='visit'){
      recall()
      if(mine.has(kind)){
        const {name,row}=rows.get(kind)
        message.textContent='You already added '+name
        showNote('You already added this one',true)
        reveal(row)
        return
      }
      mine.add(kind);remember()
    }
    revision++
    queue.push({kind,id:crypto.randomUUID(),created:Date.now()})
    storeQueue()
    render()
    if(kind!=='visit')reveal(rows.get(kind).row)
    send()
  }
  function start(){
    add('visit')
    document.addEventListener('visibilitychange',()=>document.hidden?clearTimeout(timer):sync())
    window.addEventListener('online',sync)
    window.addEventListener('focus',sync)
    window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
  }
  if(document.prerendering)document.addEventListener('prerenderingchange',start,{once:true})
  else start()
})()
