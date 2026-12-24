const $=s=>document.querySelector(s)
const world=$('.world'),detail=$('#detail')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const mod=n=>(n%5+5)%5
const make=(tag,text,parent,cls)=>{
 const node=document.createElement(tag)
 if(cls)node.className=cls
 node.textContent=text
 parent.append(node)
 return node
}
const icon=id=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const use=document.createElementNS(svg.namespaceURI,'use')
 use.setAttribute('href','#'+id)
 svg.setAttribute('aria-hidden','true')
 svg.append(use)
 return svg
}
let active=0,home=false,position=0,destination=0,drag=null,frame=0,last=0
const current=()=>home?5:active
const asset=(i,small=false)=>Look.current.art[small?'thumb':'large'](i)
function loadLarge(i){
 const img=chapters[i].img
 if(img.getAttribute('src')!==asset(i))img.src=asset(i)
}
function activate(i,overview,source){
 if(i!==current())select(i,true)
 showDetail(i,overview,source)
}
const chapters=stories.map(({org,period,label,year},i)=>{
 const node=make('div','',world,'building')
 const halo=Halo.attach(node)
 const building=make('button','',node,'facade')
 building.setAttribute('aria-label',i===5?'My home office':'My experience at '+org)
 building.setAttribute('aria-haspopup','dialog')
 const img=new Image()
 img.width=1536;img.height=1024;img.alt='';img.draggable=false
 img.src=asset(i,i!==0)
 building.append(img)
 building.onclick=()=>activate(i,false,building)
 const info=make('button','',node,'info')
 info.setAttribute('aria-label','About '+org)
 info.setAttribute('aria-haspopup','dialog')
 info.dataset.tip='About '+org
 info.append(icon('info'))
 info.onclick=()=>activate(i,true,info)
 let stop
 if(i<5){
  stop=make('button','',$('.timeline'),'stop')
  stop.setAttribute('aria-label',org+' · '+period)
  make('strong',label,stop)
  make('span',year,stop)
  stop.onclick=()=>select(i)
 }
 return {node,building,img,info,stop,halo}
})
function select(i,immediate=false){
 home=i===5
 if(!home){
  active=mod(i)
  destination=active+5*Math.round((position-active)/5)
 }
 if(reduced.matches||immediate||home)position=destination
 const idx=current(),story=stories[idx]
 loadLarge(idx)
 Halo.show(chapters[idx].halo,chapters[idx].img,idx)
 $('.hint').style.visibility=home?'hidden':''
 $('#chapter time').textContent=story.period
 $('#city').textContent=story.setting
 $('#chapter use').setAttribute('href',home?'#house':idx?'#building':'#cap')
 $('h1').textContent=story.org
 $('#role').textContent=story.role
 $('#details span').textContent=home?'My workspace':'My experience'
 $('#homebase span').textContent=home?'Back to career':'Home in Austin, Texas'
 $('#homebase').dataset.tip=$('#homebase span').textContent
 $('#homebase').setAttribute('aria-pressed',home)
 $('.timeline').style.setProperty('--progress',active*25+'%')
 for(const [j,{node,stop,info}] of chapters.entries()){
  const on=idx===j
  node.hidden=(j===5)!==home
  node.classList.toggle('selected',on)
  info.hidden=!on||home
  if(stop){
   stop.classList.toggle('active',on);stop.classList.toggle('past',j<active)
   stop.setAttribute('aria-pressed',on)
  }
 }
 world.classList.toggle('transitioning',position!==destination)
 layout();run()
}
// Translate each entire building as a rigid unit. No perspective distortion
// or pointer tracking is applied to any part of its facade.
function layout(){
 const w=world.clientWidth,h=world.clientHeight
 if(!w||!h)return
 const stacked=h/w>.63 || (w<740 && h/w>.44)
 world.classList.toggle("stacked",stacked)
 const {bounds}=Look.current.art
 for(const [j,{node}] of chapters.entries()){
  if(node.hidden)continue
  // Fit the visible roof and snowline, excluding transparent image padding.
  const [canvasHeight,roof,ground]=bounds[j]
  // Every look shares the same footprint. Only transparent margins differ.
  const [,top,bottom]=Look.footprint[j]
  const aspect=1536/(bottom-top)
  const theta=(j-position)*Math.PI*.4
  const depth=home?1:(Math.cos(theta)+1)/2
  const priority=depth**10
  const side=Math.sin(theta),far=1-Math.min(1,depth/.655)
  const hero=Math.min(w*(home?.92:stacked?.94:.515),h*(stacked&&!home?.71:.91)*aspect)
  const nearSize=Math.min(w*(stacked?.225:.202),h*(stacked?.21:.425)*aspect)
  const farSize=Math.min(w*(stacked?.185:.116),h*(stacked?.18:.246)*aspect)
  const preview=nearSize+(farSize-nearSize)*far
  const width=preview+(hero-preview)*priority
  // On tall screens move all four previews above the main building.
  const x=home?w/2:w*(.5+side*(stacked?.388-.214*far:.397+.253*far))
  const previewY=stacked?.135:.578-.465*far
  const heroY=stacked&&!home?.618:.506
  const y=h*(previewY+(heroY-previewY)*priority)
  node.style.aspectRatio='1536 / '+canvasHeight
  node.style.setProperty('--ground',100*(1-ground/canvasHeight)+'%')
  if(node.classList.contains('selected')){
   // On narrow screens, let the glow fade out before the edge of the page.
   const spill=Math.max(0,width*Halo.share(j)-(w-width)/2)
   node.style.setProperty('--spill',spill+'px')
  }
  if(node.classList.contains('selected')&&!home){
   // Allow space for the circle and focus ring even with a tall alpha margin.
   const margin=(w-width)/2
   const roofY=y-width*(ground-roof)/3072
   const buttonY=Math.max(stacked?h*.245+6:10,roofY-(stacked?10:16))
   const origin=y-width*(ground+roof)/3072
   node.style.setProperty('--info-y',(buttonY-origin)+'px')
   const outside=Math.min(stacked?30:width*.045,Math.max(0,margin-11))
   node.style.setProperty('--info-x',-outside+'px')
  }
  node.style.width=width+'px'
  node.style.left=x+'px'
  node.style.top=(y+width*(canvasHeight-roof-ground)/3072)+'px'
  node.style.zIndex=String(Math.round(depth*100))
  // Fireworks sit behind the buildings, so distant ones stay nearly solid.
  const far0=Look.environment==='newyear'?.8:.46
  node.style.opacity=String(far0+(1-far0)*(.5*depth+.5*priority))
 }
}
function run(){
 if(!frame&&position!==destination&&!drag){
  last=performance.now()
  frame=requestAnimationFrame(tick)
 }
}
function tick(now){
 frame=0
 if(drag)return
 position+=(destination-position)*(1-Math.exp(-Math.max(1,now-last)/75))
 last=now
 if(Math.abs(position-destination)<.003)position=destination
 layout()
 if(position!==destination)frame=requestAnimationFrame(tick)
 else world.classList.remove('transitioning')
}
new ResizeObserver(layout).observe(world)
world.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||home||e.target.closest('.info'))return
 drag={id:e.pointerId,start:e.clientX,base:position,moved:false}
}
world.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 const dx=e.clientX-drag.start
 if(!drag.moved&&Math.abs(dx)>7){
  drag.moved=true
  world.setPointerCapture(e.pointerId)
  world.classList.add('moving')
 }
 if(drag.moved){
  position=drag.base-dx/Math.min(world.clientWidth*.44,435)
  layout()
 }
}
function release(e){
 if(!drag||e.pointerId!==drag.id)return
 const {moved,base}=drag
 drag=null
 world.classList.remove('moving')
 if(!moved){run();return}
 const d=position-base
 const places=Math.abs(d)>.16?Math.sign(d)*Math.max(1,Math.round(Math.abs(d))):0
 select(mod(Math.round(base)+places))
}
world.onpointerup=world.onpointercancel=world.onlostpointercapture=release
let wheelTime=-500
world.addEventListener('wheel',e=>{
 const delta=e.shiftKey?e.deltaY:e.deltaX
 if(home||!delta||(!e.shiftKey&&Math.abs(delta)<=Math.abs(e.deltaY)))return
 e.preventDefault()
 const t=performance.now()
 if(t-wheelTime>360&&Math.abs(delta)>4){select(mod(active+Math.sign(delta)));wheelTime=t}
},{passive:false})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||document.querySelector('dialog[open]')||e.metaKey||e.altKey||e.ctrlKey)return
 if(e.key==='Escape'&&home)select(active)
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  select(mod(active+(e.key==='ArrowLeft'?-1:1)))
 }
})
$('#prev').onclick=()=>select(mod(active-1))
$('#nextPlace').onclick=()=>select(mod(active+1))
$('#homebase').onclick=()=>select(home?active:5)
$('.brand').onclick=$('#journey').onclick=()=>select(0)
// Load and decode the next look first, then cross-fade the whole page to it.
// Nothing about the current selection is touched.
let wanted=[Look.environment,Look.theme],lookTicket=0
const decoded=img=>img.decode().catch(()=>{})
async function changeLook(environment,theme){
 wanted=[environment,theme]
 const ticket=++lookTicket,{art}=Look.at(environment,theme)
 const ahead=chapters.flatMap(({node},i)=>node.hidden?[]:[i===current()?art.large(i):art.thumb(i)])
  .map(src=>decoded(Object.assign(new Image(),{src})))
 await Promise.race([Promise.all(ahead),new Promise(done=>setTimeout(done,1500))])
 if(ticket!==lookTicket)return
 const swap=async()=>{
  Look.set(environment,theme)
  await Promise.race([Promise.all(chapters.filter(c=>!c.node.hidden).map(c=>decoded(c.img))),new Promise(done=>setTimeout(done,400))])
 }
 if(!document.startViewTransition||reduced.matches||document.hidden){swap();return}
 const change=document.startViewTransition(swap)
 fading=change
 change.ready.catch(()=>{})
 change.finished.catch(()=>{}).then(()=>{if(fading===change)fading=null})
}
// The browser sends clicks to the root element during a cross-fade. End the
// fade at once and pass the click on to the control under the pointer.
let fading=null,redirect=false
const page=document.documentElement
document.addEventListener('pointerdown',e=>{
 redirect=!!fading&&e.target===page
 if(redirect)fading.skipTransition()
},true)
document.addEventListener('click',e=>{
 if(!redirect)return
 redirect=false
 if(e.target===page)document.elementFromPoint(e.clientX,e.clientY)?.closest('button,a')?.click()
})
$('#mode').onclick=()=>changeLook(wanted[0],wanted[1]==='dark'?'light':'dark')

const looks=$('#look-menu'),lookButton=$('#look')
for(const [id,{label,icon:glyph}] of Object.entries(Look.environments)){
 const b=make('button','',looks)
 b.type='button';b.dataset.look=id
 b.setAttribute('role','menuitemradio')
 b.append(icon(glyph))
 make('span',label,b)
 b.append(icon('check'))
 b.onclick=()=>{openLooks(false);changeLook(id,wanted[1])}
}
function openLooks(open){
 const inside=looks.contains(document.activeElement)
 looks.hidden=!open
 lookButton.setAttribute('aria-expanded',open)
 if(open)looks.querySelector('[aria-checked=true]').focus({preventScroll:true})
 else if(inside)lookButton.focus({preventScroll:true})
}
lookButton.onclick=()=>openLooks(looks.hidden)
document.addEventListener('pointerdown',e=>{if(!looks.hidden&&!e.target.closest('.looks'))openLooks(false)})
looks.parentNode.addEventListener('focusout',e=>{if(!looks.hidden&&e.relatedTarget&&!looks.parentNode.contains(e.relatedTarget))openLooks(false)})
looks.addEventListener('keydown',e=>{
 const items=Array.from(looks.children),i=items.indexOf(document.activeElement)
 const move={ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:items.length-1}
 if(e.key==='Escape'){e.preventDefault();openLooks(false)}
 else if(Object.hasOwn(move,e.key)){e.preventDefault();items[(move[e.key]+items.length)%items.length].focus()}
})
function describeLook(){
 const dark=Look.theme==='dark',{label,icon:glyph}=Look.environments[Look.environment]
 const mode=$('#mode')
 mode.dataset.tip=dark?'Switch to light theme':'Switch to dark theme'
 mode.setAttribute('aria-label',mode.dataset.tip)
 mode.querySelector('use').setAttribute('href',dark?'#sun':'#moon')
 lookButton.setAttribute('aria-label','Environment: '+label)
 lookButton.querySelector('use').setAttribute('href','#'+glyph)
 for(const b of looks.children)b.setAttribute('aria-checked',b.dataset.look===Look.environment)
}
describeLook()
for(const b of document.querySelectorAll('[data-show]'))b.onclick=()=>document.getElementById(b.dataset.show).showModal()
for(const modal of document.querySelectorAll('dialog')){
 modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
 })
}
let returnTo
function showDetail(i,overview,source){
 const item=stories[i],body=$('.description'),toggle=$('#switchDetail')
 if(source)returnTo=source
 $('#portrait').src=asset(i,true)
 $('#eyebrow').textContent=overview?item.type+' overview':i===5?'My workspace':'My experience'
 $('#detailTitle').textContent=item.org
 $('#detail .org').textContent=overview||i===5?item.location:item.period+' · '+item.location
 body.replaceChildren()
 if(overview){
  make('p',item.summary,body)
 }else{
  const list=make('ol','',body,'roles')
  for(const [role,dates,description,...skills] of item.roles){
   const li=make('li','',list)
   make('h3',role,li)
   if(item.roles.length>1)make('time',dates,li)
   make('p',description,li)
   const tags=make('div','',li,'skills')
   for(const skill of skills)make('span',skill,tags)
  }
 }
 $('#website').hidden=!overview
 if(overview)$('#website').href=item.site
 $('.dialogActions').hidden=i===5
 toggle.textContent=overview?'My experience':'About '+item.org
 toggle.append(icon(overview?'arrow':'info'))
 toggle.onclick=()=>showDetail(i,!overview)
 if(!detail.open)detail.showModal()
 detail.scrollTop=0
}
detail.addEventListener('close',()=>returnTo?.focus({preventScroll:true}))
$('#details').onclick=e=>showDetail(current(),false,e.currentTarget)
stories.slice(0,5).forEach(({org,role,period},i)=>{
 const b=make('button','',$('#history'))
 const photo=new Image()
 photo.alt='';photo.src=asset(i,true);b.append(photo)
 const text=make('div','',b)
 make('time',period,text);make('strong',org,text);make('span',role,text)
 b.append(icon('next'))
 b.onclick=()=>{
  $('#work').close()
  select(i,true)
  showDetail(i,false,$('#details'))
 }
})
select(0,true)

document.addEventListener('lookchange',()=>{
 for(const [i,{img}] of chapters.entries()){
  const src=asset(i,i!==current())
  if(img.getAttribute('src')!==src)img.src=src
 }
 document.querySelectorAll('#history img').forEach((img,i)=>{img.src=asset(i,true)})
 const idx=current()
 Halo.show(chapters[idx].halo,chapters[idx].img,idx)
 describeLook()
 layout()
})
