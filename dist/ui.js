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
const isHoliday=()=>document.documentElement.classList.contains('christmas')
const winterBounds=[
 [992,100,952],[1015,139,926],[1024,9,1012],
 [1024,70,996],[1024,82,980],[1024,30,973]
]
const regularBounds=[
 [1024,146,962],[1024,155,916],[1024,16,972],
 [1024,83,942],[1024,102,944],[1024,59,915]
]
function asset(i,small=false){
 if(isHoliday())return 'winter/'+(small?'thumbs/':'')+i+'.webp'
 return (small?'thumbs/':'campus')+i+'.webp'
}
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
 info.title='About '+org
 info.append(icon('infoIcon'))
 info.onclick=()=>activate(i,true,info)
 let stop
 if(i<5){
  stop=make('button','',$('.timeline'),'stop')
  stop.setAttribute('aria-label',org+' · '+period)
  make('strong',label,stop)
  make('span',year,stop)
  stop.onclick=()=>select(i)
 }
 return {node,building,img,info,stop}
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
 $('.hint').style.visibility=home?'hidden':''
 $('#chapter time').textContent=story.period
 $('#city').textContent=story.setting
 $('#chapter use').setAttribute('href',home?'#house':idx?'#office':'#cap')
 $('h1').textContent=story.org
 $('#role').textContent=story.role
 $('#details span').textContent=home?'My workspace':'My experience'
 $('#homebase span').textContent=home?'Back to career':'Home in Austin, Texas'
 $('#homebase').title=$('#homebase span').textContent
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
 const winter=isHoliday()
 for(const [j,{node}] of chapters.entries()){
  if(node.hidden)continue
  // Fit the visible roof and snowline, excluding transparent image padding.
  const [canvasHeight,roof,ground]=winter?winterBounds[j]:regularBounds[j]
  // Both seasons share the same footprint. Only transparent margins differ.
  const [,top,bottom]=winterBounds[j]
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
  node.style.opacity=String(.39+.32*depth+.29*priority)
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
$('#mode').onclick=()=>{
 const dark=document.documentElement.classList.toggle('night')
 const b=$('#mode');b.title=dark?'Switch to daylight':'Switch to night'
 b.setAttribute('aria-label',b.title)
 b.querySelector('use').setAttribute('href',dark?'#sun':'#eclipse')
}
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
 toggle.append(icon(overview?'arrow':'infoIcon'))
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

document.addEventListener('seasonchange',()=>{
 chapters.forEach(({img},i)=>{img.src=asset(i,i!==current())})
 document.querySelectorAll('#history img').forEach((img,i)=>{img.src=asset(i,true)})
 layout()
})
