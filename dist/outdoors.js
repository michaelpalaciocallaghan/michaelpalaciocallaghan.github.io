// Outdoor effects share one animation loop. Coordinates are in the
// 1536 x 1024 illustration space. Window lines and building pixels stay fixed.
;(() => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.className = 'outdoors'
  canvas.setAttribute('aria-hidden','true')
  const button = $('#weather')
  const {sin,cos,PI} = Math
  const tau = 2*PI
  const wind = t => .48*sin(1.54*t)+.28*sin(2.54*t+1.5)+.38*sin(.81*t-.32)
  const clamp = x => Math.max(0, Math.min(1,x))
  const autumn = ['#942e0b','#bd430c','#e1600d','#eb7720','#fb9828','#cd4108','#ffb23e']
  const summer = ['#3c5818','#5f7820','#879b32','#a3ac43','#728a20','#557221']
  const oak = ['#3a4420','#63652a','#7c7e35','#979647','#595d23','#acaa60']
  // Where leaves fall from: crown centre, horizontal and vertical reach.
  const groves = [
    [[153,575,150,158,745],[1420,621,105,119,760]],
    [],
    [[298,669,190,145,827],[1380,641,126,153,798]],
    [[81,775,80,58,847],[361,745,87,69,820],[1064,766,83,64,844],[1294,767,106,77,844]],
    [[150,599,186,122,742],[1392,616,136,119,758]],
    [[303,198,292,120,387],[572,245,154,85,379]]
  ]
  let scene=-1, seed, palette, leaves=[], snow=[]
  function random() {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return seed / 4294967296
  }
  const pick = arr => arr[Math.floor(random()*arr.length)]
  function prepare(index) {
    scene=index
    seed=1267+index
    palette=index===0?autumn:index===2?summer:oak
    leaves=[]; snow=[]
    if (index===1) {
      for(let k=0;k<152;k++) {
        const depth=random()**2
        snow.push({x:random()*1850-160, y:random(), speed:.073+depth*.11+random()*.046,
          radius:1.6+depth*4.9, phase:random()*tau, opacity:.52+random()*.44})
      }
      return
    }
    for(const [cx,cy,rx,ry] of groves[index]) {
      for (let k=0;k<(index===0?10:index===3?2:4);k++) {
        const edge=cx<768?1:-1
        leaves.push({
          x:cx+rx*edge*(random()*1.55-.58),y:cy-ry*(random()*.92-.4),
          period:3.2+random()*3.5,phase:random(), end: index===5?803+random()*98:900+random()*42,
          hue:pick(palette.slice(1)),size:index===0?7+random()*8:5+random()*6,
          angle:random()*tau,spin:2.1+random()*3,sweep:edge*(80+random()*245)
        })
      }
    }
  }
  const maple=new Path2D('M0 2 L-1 10 L1 10 L1 3 L8 4 L7 2 L11 -2 L8 -2 L8 -6 L4 -4 L3 -3 L4 -10 L2 -8 L0 -13 L-2 -8 L-4 -10 L-3 -3 L-8 -6 L-8 -2 L-11 -2 L-7 2 L-8 4 Z')
  const blade=new Path2D('M-12 0 Q-1 -11 12 -1 Q2 10 -12 0')
  function foliage(t) {
    const gust=wind(t)
    for(const l of leaves) {
      const progress=(t/l.period+l.phase)%1
      const age=progress*l.period, roll=age*l.spin+l.angle
      const x=l.x+progress*l.sweep+37*sin(roll)+age*11+wind(t-l.phase)*29
      const y=l.y+(l.end-l.y)*progress+12*sin(roll*2)
      const size=l.size/10
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(1.05*sin(roll)+.54*roll+gust*.24)
      ctx.scale(size,size*(.17+.83*Math.abs(cos(roll*.92))))
      ctx.globalAlpha=clamp(progress*9)*clamp((1-progress)*11)*.97
      ctx.fillStyle=l.hue
      ctx.fill(scene===0?maple:blade)
      ctx.restore()
    }
  }
  function snowfall(t) {
    for(const flake of snow) {
      const p=(flake.y+t*flake.speed)%1
      const x=flake.x+93*(p-.5)+27*sin(flake.phase+t*1.6)+25*wind(t+flake.phase*.4)
      const y=-80+p*1010
      ctx.globalAlpha=flake.opacity*clamp(p*8)*clamp((1-p)*12)*clamp((950-Math.abs(x-768))/180)
      ctx.fillStyle='#fff'
      ctx.beginPath();ctx.arc(x,y,flake.radius,0,tau);ctx.fill()
    }
    ctx.globalAlpha=1
  }
  // A strip of fabric hangs from two fixed points on each pole. A travelling
  // wave changes the lift, the length in projection and the light on each fold.
  function cloth(t,us) {
    const x0=us?1197:1294, y0=us?208:205
    const phase=t*4.7+(us?0:1.1)+.7*sin(t*1.52)
    const breadth=(us?88:119)+4*sin(phase*.6)
    function point(u,v) {
      const a=phase-u*7+.55*v
      const ripple=sin(a)+.22*sin(2*a+.38)
      const x=x0+u*(breadth-7*v+3*cos(a))
      const y=y0+v*(us?98:97)+u*((us?52:36)-v*(us?6:1)+9*ripple+4*wind(t))
      return [x,y]
    }
    function patch(left,right,top,bottom,color) {
      ctx.beginPath()
      for(let k=0;k<=18;k++)ctx.lineTo(...point(left+(right-left)*k/18,top))
      for(let k=18;k>=0;k--)ctx.lineTo(...point(left+(right-left)*k/18,bottom))
      ctx.closePath();ctx.fillStyle=color;ctx.fill()
    }
    if (us) {
      patch(0,1,0,1,'#f4efe8')
      for(let k=0;k<13;k+=2)patch(0,1,k/13,(k+1)/13,'#ae2537')
      patch(0,.43,0,7/13,'#223b63')
      ctx.fillStyle='#fff'
      for(let row=0;row<9;row++)for(let col=0;col<6-row%2;col++){
        const [x,y]=point((col+.5+(row%2)*.5)*.071,.035+row*.058)
        ctx.fillRect(x-1,y-1,2.1,2.1)
      }
    } else {
      patch(0,1,0,1,'#183b60')
      const [x,y]=point(.49,.52)
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(.1*sin(phase-3.4))
      ctx.beginPath();ctx.ellipse(0,0,26,33,0,0,tau);ctx.clip()
      ctx.drawImage(chapters[1].img,1321,241,51,66,-26,-33,52,66)
      ctx.restore()
    }
    const folds=ctx.createLinearGradient(x0,y0,x0+breadth,y0+8)
    for(let i=0;i<=12;i++){
      const shade=cos(phase-i*7/12)
      folds.addColorStop(i/12,'rgba('+(shade>0?'255,247,227,':'6,12,32,')+Math.abs(shade)*.23+')')
    }
    patch(0,1,0,1,folds)
  }

  // Lit windows and snowy branches in 512px artwork coordinates. The fairy
  // lights come from lights.js, measured on the painted bulbs themselves.
  const christmasScenes=[
    {
      windows:[[122,171,16],[183,171,15],[287,158,26],[335,239,13],[117,245,18]],
      boughs:[[47,141],[77,244],[472,200]]
    },{
      windows:[[122,117,6],[151,111,7],[183,125,8],[229,97,9],[251,112,6],[208,227,15],[55,231,10]],
      boughs:[[489,215],[26,237]]
    },{
      windows:[[175,205,16],[242,210,15],[262,268,20],[411,126,10],[344,70,13]],
      boughs:[[90,201],[59,278],[428,239]]
    },{
      windows:[[204,233,16],[256,236,17],[218,280,13],[194,273,7],[301,272,8],[205,116,10],[382,223,10]],
      boughs:[[35,251],[112,246],[353,250]]
    },{
      windows:[[228,128,7],[271,133,7],[333,143,7],[363,152,7],[263,174,16],[247,266,14],[116,257,15]],
      boughs:[[45,163],[88,183],[462,175]]
    },{
      windows:[[184,135,17],[314,133,21],[132,213,15],[312,215,15],[197,199,8],[258,199,8],[378,204,7],[486,205,7]],
      boughs:[[65,45],[31,138],[328,223]]
    }
  ]
  function lampSprite(stops){
    const c=document.createElement('canvas')
    c.width=c.height=64
    const lamp=c.getContext('2d')
    const halo=lamp.createRadialGradient(32,32,0,32,32,32)
    for(const [pos,color] of stops)halo.addColorStop(pos,color)
    lamp.fillStyle=halo
    lamp.fillRect(0,0,64,64)
    return c
  }
  const bulb=lampSprite([[0,'#fffed5'],[.14,'#fff4a4da'],[.39,'#ffb33086'],[1,'#ff991000']])
  const gold=lampSprite([[0,'#fffdf2'],[.13,'#ffe9a8f0'],[.34,'#f3bd4d90'],[1,'#e2a22a00']])
  const silver=lampSprite([[0,'#ffffff'],[.13,'#f4f7ffee'],[.34,'#c3d0ea85'],[1,'#a9bbe000']])

  const rig=painted=>painted.map((spots,i)=>{
    const bulbs=[]
    for(let k=0;k<spots.length;k+=2)bulbs.push([spots[k]/3,spots[k+1]/3,3.4+(k%7)*.2])
    return {bulbs,site:christmasScenes[i]}
  })
  const rigs={christmas:rig(Bulbs.christmas),newyear:rig(Bulbs.newyear)}
  const lights=chapters.map(({building})=>{
    const layer=document.createElement('canvas')
    layer.className='illuminations'
    layer.setAttribute('aria-hidden','true')
    building.append(layer)
    return {layer,c:layer.getContext('2d')}
  })

  // Reuse the Vermont flag's own artwork, pinning its hoist to the pole.
  // A notch in the image removes the original flag only while it is moving.
  function flags(c,img,t){
    const phase=t*3.5+.55*sin(1.5*t)
    c.save()
    c.scale(1/3,1/3)
    const ratio=img.naturalWidth/1536
    for(let x=1296;x<1420;x+=2){
      const u=(x-1296)/124
      const dy=u*(10*sin(phase-5.4*u)+4*sin(phase*1.8-8*u))
      const yMax=300+(x-1296)*.9
      const height=Math.min(346,yMax)-182
      c.drawImage(img,x*ratio,182*ratio,2*ratio,height*ratio,x,182+dy,2.2,height)
    }
    // The US flag overlaps the stonework. Keep its silhouette and animate
    // the fabric and light inside its outline so the wall never ripples.
    c.beginPath()
    c.moveTo(1199,200);c.lineTo(1281,260);c.lineTo(1273,334)
    c.quadraticCurveTo(1231,296,1199,299);c.closePath();c.clip()
    for(let x=1199;x<1282;x+=2){
      const u=(x-1199)/83
      const wave=sin(phase-6*u)
      c.drawImage(img,x*ratio,190*ratio,2*ratio,152*ratio,x,190+u*wave*4,2.3,152)
      c.globalAlpha=Math.abs(wave)*.24
      c.fillStyle=wave>0?'#fff4db':'#191427'
      c.fillRect(x,190,2,152)
      c.globalAlpha=1
    }
    c.restore()
  }

  function updateLayers(on){
    on=on&&Look.festive
    for(const [i,{layer,c}] of lights.entries()){
      const {img,node}=chapters[i]
      const visible=on&&!!c&&!node.hidden
      layer.hidden=!visible
      img.classList.remove('flying')
      if(!visible)continue
      const tall=Look.current.art.bounds[i][0]
      const w=Math.max(1,Math.min(1280,Math.ceil(node.clientWidth*Math.min(1.5,devicePixelRatio)*quality)))
      const h=Math.round(w*tall/1536)
      if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
      c.setTransform(w/512,0,0,h*3/tall,0,0)
    }
  }
  // Wind shakes loose powder from different clusters of branches.
  function powder(c,site,t){
    c.fillStyle='#fff'
    for(const [x,y] of site.boughs){
      for(let k=0;k<18;k++){
        const p=(t*.19+x*.14+k*.016)%1
        if(p>.5)continue
        c.globalAlpha=.74*sin(p*tau)
        const px=x+sin(k*111)*13+p*(56+28*wind(t)+k*2)
        const py=y+cos(k*24)*15+130*p*p+5*sin(t*3+k)
        c.beginPath();c.arc(px,py,.5+(k%4)*.21,0,tau);c.fill()
      }
    }
  }
  // Lights travel slowly along each roofline, gold with an occasional silver.
  function celebrate(c,bulbs,site,hero,i,t){
    const {bounds}=Look.current.art,ground=bounds[i][2]/3
    c.globalCompositeOperation='lighter'
    if(hero)for(let k=0;k<5;k++){
      const x=62+97*k,r=54+5*sin(t*.7+k)
      c.globalAlpha=.15+.035*sin(t*.9+k*1.7)
      c.drawImage(gold,x-r,ground-12-r*.62,2*r,1.24*r)
    }
    c.globalCompositeOperation='source-over'
    const strength=hero?1:.62
    bulbs.forEach(([x,y],n)=>{
      const wave=Math.pow(.5+.5*sin(t*1.25-n*.31+i),5)
      const r=3.5+1.9*wave
      c.globalAlpha=strength*(.42+.58*wave)
      c.drawImage(n%4===3?silver:gold,x-r,y-r,2*r,2*r)
    })
    if(hero)powder(c,site,t)
    c.globalAlpha=1
  }
  let beat=0
  function illuminate(t,all){
    beat++
    const festive=rigs[Look.environment]
    for(const [i,{layer,c}] of lights.entries()){
      if(layer.hidden)continue
      // The small previews change slowly, so they take turns.
      if(!all&&i!==current()&&(beat+i)%4)continue
      const {bulbs,site}=festive[i]
      const {img}=chapters[i]
      c.clearRect(0,0,512,342)
      if(!img.complete||!img.naturalWidth)continue
      if(i===1){
        if(!img.classList.contains('flying'))img.classList.add('flying')
        flags(c,img,t)
      }
      if(Look.environment==='newyear'){celebrate(c,bulbs,site,i===current(),i,t);continue}
      const hero=current()===i
      const strength=hero?1:.68
      for(const [x,y,r] of site.windows){
        c.globalAlpha=strength*(.18+.39*(.5+.5*sin(t*.94+x*1.9+y)))
        c.drawImage(bulb,x-r,y-r,2*r,2*r)
      }
      let n=0
      for(const [x,y,r] of bulbs){
        const flash=Math.pow(.5+.5*sin(t*2.5+n++*.77+i),4)
        c.globalAlpha=strength*(.17+.82*flash)
        c.drawImage(bulb,x-r,y-r,2*r,2*r)
      }
      if(hero){
        powder(c,site,t)
      }
      c.globalAlpha=1
    }
  }

  // One low-resolution particle layer, independent of carousel motion.
  const flakes=Array.from({length:420},()=>{
    const d=Math.random()**2
    return {x:Math.random(),y:Math.random(),r:.8+d*2.25,
      speed:22+55*d+Math.random()*12,phase:tau*Math.random(),alpha:.44+Math.random()*.48}
  })
  let width=0,height=0,count=0
  function flurry(t) {
    ctx.clearRect(0,0,width,height)
    ctx.fillStyle='#fff'
    const gust=17*sin(t*.43)
    for(let i=0;i<count;i++){
      const {x,y,r,speed,phase,alpha}=flakes[i]
      const cx=(x*(width+80)+speed*t*.22)%(width+80)-40+gust+13*sin(t*.94+phase)
      const cy=(y*(height+12)+speed*t)%(height+12)-6
      ctx.globalAlpha=alpha*(.83+.17*sin(phase+t*1.35))
      ctx.beginPath()
      ctx.arc(cx,cy,r,0,tau)
      ctx.fill()
    }
    ctx.globalAlpha=1
  }
  // Gold and silver paper tumbles down with the New Year snow. Each piece shows
  // its bright face, its edge and its shaded back as it turns.
  const scraps=Array.from({length:46},(_,i)=>({
    x:Math.random(),y:Math.random(),long:5+Math.random()*5,wide:2.6+Math.random()*2.4,speed:26+Math.random()*30,
    phase:tau*Math.random(),spin:1.6+Math.random()*2.6,sway:14+Math.random()*26,tone:i%5
  }))
  const foil=[['#ffd873','#a87617'],['#fff0c4','#c0913a'],['#eef2ff','#8f9ab8'],['#f3b64a','#8d5a12'],['#ff9fb0','#a83c54']]
  function confetti(t){
    const n=Math.round(scraps.length*Math.min(1,width/1300+.25)*quality)
    for(let i=0;i<n;i++){
      const s=scraps[i],roll=t*s.spin+s.phase,face=cos(roll)
      const x=(s.x*(width+60)+t*7)%(width+60)-30+s.sway*sin(t*.9+s.phase)
      const y=(s.y*(height+40)+s.speed*t)%(height+40)-20
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(s.phase+.8*sin(t*.7+s.phase))
      ctx.scale(1,Math.max(.08,Math.abs(face)))
      ctx.globalAlpha=.9
      ctx.fillStyle=foil[s.tone][face>0?0:1]
      ctx.fillRect(-s.long/2,-s.wide/2,s.long,s.wide)
      ctx.restore()
    }
    ctx.globalAlpha=1
  }
  // The New Year sky lies behind everything else on the page.
  const sky=document.createElement('canvas')
  sky.className='fireworks'
  sky.setAttribute('aria-hidden','true')
  sky.hidden=true
  const haze=sky.cloneNode()
  document.body.prepend(haze,sky)
  const fireworks=createFireworks(sky,haze)
  // The greetings hang in front of the roofs, below the header.
  const words=document.createElement('canvas')
  words.className='wishes'
  words.setAttribute('aria-hidden','true')
  words.hidden=true
  document.body.append(words)
  const wishes=createWishes(words,fireworks)
  const header=document.querySelector('header')
  function resizeSky(){
    if(sky.hidden)return
    const w=document.documentElement.clientWidth
    const h=Math.round(world.getBoundingClientRect().bottom+scrollY)
    sky.style.height=haze.style.height=h+'px'
    if(!w||!h)return
    fireworks.resize(w,h,header.offsetHeight,quality)
    const i=current(),{node}=chapters[i],[tall,roof]=Look.current.art.bounds[i]
    const top=world.getBoundingClientRect().top+scrollY+node.offsetTop-node.offsetHeight*(.5-roof/tall)
    wishes.resize(w,header.offsetHeight,top,innerHeight)
  }

  let enabled=!reduced.matches, frame=0, last=0, clock=0, quality=1
  function resize() {
    if(canvas.hidden)return
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height)return
    const winter=Look.festive
    const ratio=Math.min(devicePixelRatio||1,1.6,winter?Math.sqrt(1600000/(width*height)):1350/width)*quality
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    // New Year snow is lighter, to leave the sky to the fireworks.
    count=Math.min(flakes.length,Math.ceil((58+width*height/4900)*quality*(Look.environment==='newyear'?.5:1)))
    if(winter)ctx.setTransform(w/width,0,0,h/height,0,0)
    else ctx.setTransform(w/1920,0,0,h/1280,w*.1,h*.1)
  }
  function paint(dt,all){
    if(enabled)Sway.draw(clock)
    if(Look.environment==='christmas'){
      if(!canvas.hidden)flurry(clock)
      illuminate(clock,all)
    }else if(Look.environment==='newyear'){
      if(dt&&!sky.hidden){fireworks.calm=wishes.busy;fireworks.step(dt);wishes.step(dt)}
      if(!canvas.hidden){flurry(clock);confetti(clock)}
      illuminate(clock,all)
    }else if(!canvas.hidden){
      ctx.clearRect(-192,-128,1920,1280)
      if(scene===1){
        const flagPhoto=chapters[1].img
        if(flagPhoto.complete && flagPhoto.naturalWidth===1536){
          cloth(clock,true)
          cloth(clock,false)
        }
        snowfall(clock)
      } else foliage(clock)
    }
  }
  // Lower the resolution and particle count if this device can't keep up.
  let slow=0,seen=0
  function measure(gap){
    if(gap>.25||quality<=.5)return
    seen++
    if(gap>.024)slow++
    if(seen<90)return
    if(slow>45){quality=quality===1?.75:.5;resize();resizeSky();updateLayers(true);paint(0,true)}
    seen=slow=0
  }
  function draw(now) {
    frame=requestAnimationFrame(draw)
    const gap=(now-last)*.001
    if(gap<.0125)return  // 60 frames are enough on a 120 Hz screen
    last=now
    measure(gap)
    const dt=Math.min(.05,gap)
    clock+=dt
    paint(dt)
  }
  new ResizeObserver(()=>{resize();if(!frame)sync()}).observe(canvas)
  new ResizeObserver(()=>{if(Look.festive)sync()}).observe(world)
  function sync() {
    cancelAnimationFrame(frame)
    frame=0
    const {environment}=Look
    const moving=world.matches('.moving,.transitioning')
    const everyday=environment==='normal'
    canvas.hidden=!enabled||(everyday&&moving)
    const night=environment==='newyear'
    if(sky.hidden===night){sky.hidden=haze.hidden=words.hidden=!night;fireworks.clear();wishes.clear();stillKey=''}
    if(!canvas.hidden){
      if(everyday&&scene!==current())prepare(current())
      const parent=everyday?chapters[current()].node:document.body
      canvas.className=everyday?'outdoors':'flurry'
      if(canvas.parentNode!==parent)parent.appendChild(canvas)
    }
    resize()
    resizeSky()
    updateLayers(!moving)
    // The trees of the selected building move, unless effects are paused.
    if(enabled&&!moving)Sway.show(chapters[current()].building,chapters[current()].img,current(),quality)
    else Sway.hide()
    if(night&&!enabled)freeze()
    paint(0,true)
    // Behind a dialog or in a hidden tab the last frame stays, at no cost.
    if(!enabled||document.hidden||document.querySelector('dialog[open]')||(everyday&&canvas.hidden))return
    last=performance.now()
    frame=requestAnimationFrame(draw)
  }
  let stillKey=''
  function freeze(){
    const key=[Look.theme,sky.width,sky.height,current()].join()
    if(key===stillKey)return
    stillKey=key
    fireworks.still()
    wishes.still()
  }
  function setMotion(on) {
    enabled=on
    if(on){stillKey='';fireworks.clear();wishes.clear()}
    document.documentElement.classList.toggle("paused",!on)
    button.dataset.tip=on?'Pause effects':'Play effects'
    button.setAttribute('aria-label',button.dataset.tip)
    setIcon(button.querySelector('use'),on?'pause':'play')
    sync()
  }
  button.hidden=false
  button.onclick=()=>setMotion(!enabled)
  reduced.addEventListener('change',()=>setMotion(!reduced.matches))
  document.addEventListener('visibilitychange',sync)
  const watch=new MutationObserver(sync)
  for (const el of [world,...chapters.map(ch=>ch.node),...document.querySelectorAll('dialog')]) {
    watch.observe(el,{attributes:true,attributeFilter:['open','class']})
  }
  // Paused lights still need drawing once their artwork has arrived.
  // A newly loaded picture also has to reach the moving copy.
  for(const [i,{img}] of chapters.entries())img.addEventListener('load',()=>{if(i===current()||(!frame&&Look.festive))sync()})
  document.addEventListener('lookchange',()=>{scene=-1;stillKey='';fireworks.clear();wishes.clear();sync()})
  setMotion(enabled)
})()
