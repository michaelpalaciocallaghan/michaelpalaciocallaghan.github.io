// Outdoor effects share a single transparent canvas. Coordinates are in the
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
  // Crown centre, horizontal and vertical reach, trunk base at the crown.
  const groves = [
    [[153,575,150,158,745],[1420,621,105,119,760]],
    [],
    [[298,669,190,145,827],[1380,641,126,153,798]],
    [[81,775,80,58,847],[361,745,87,69,820],[1064,766,83,64,844],[1294,767,106,77,844]],
    [[150,599,186,122,742],[1392,616,136,119,758]],
    [[303,198,292,120,387],[572,245,154,85,379]]
  ]
  let scene=-1, seed, palette, sprays=[], leaves=[], snow=[]
  function random() {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0
    return seed / 4294967296
  }
  const pick = arr => arr[Math.floor(random()*arr.length)]
  function prepare(index) {
    scene=index
    seed=1267+index
    palette=index===0?autumn:index===2?summer:oak
    leaves=[]; sprays=[]; snow=[]
    if (index===1 || festive()) {
      for(let k=0;k<152;k++) {
        const depth=random()**2
        snow.push({x:random()*1850-160, y:random(), speed:.073+depth*.11+random()*.046,
          radius:1.6+depth*4.9, phase:random()*tau, opacity:.52+random()*.44})
      }
      if (index===1) return
    }
    for(const [cx,cy,rx,ry,base] of groves[index]) {
      // Each short branch has a fixed root, a weighted tip, and leaf clusters
      // that trail the larger bough. Cache the leaf detail between frames.
      for (let i=0;i<26;i++) {
        const a=i/26*tau+random()*.21
        const reach=.59+random()*.31
        const x=cx+cos(a)*rx*reach, y=cy+sin(a)*ry*reach
        const len=Math.min(62,.25*rx+random()*.13*rx)
        const tuft=document.createElement('canvas')
        tuft.width=tuft.height=96
        const brush=tuft.getContext('2d')
        brush.lineWidth=1.3
        brush.strokeStyle=index===0?'#76350f':'#514f25'
        brush.beginPath();brush.moveTo(12,48);brush.quadraticCurveTo(45,49,78,44);brush.stroke()
        for (let n=0;n<86;n++) {
          const u=random()*tau, d=Math.sqrt(random())
          const px=57+cos(u)*d*32, py=48+sin(u)*d*24
          brush.fillStyle=pick(palette)
          brush.beginPath()
          brush.ellipse(px,py,2+random()*4,1.3+random()*2,u+.5,0,tau)
          brush.fill()
        }
        sprays.push({x,y,a,len,base,tuft,phase:random()*tau})
      }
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
    for(const s of sprays) {
      const sway=wind(t-s.x*.00052)*.86+.17*sin(4.5*t+s.phase)
      ctx.save()
      ctx.translate(s.x+(.038*(s.base-s.y)+3)*sway, s.y+3*sin(2*t+s.phase))
      ctx.rotate(s.a+sway*.22)
      ctx.globalAlpha=.87
      ctx.drawImage(s.tuft,-s.len*.66,-s.len*.62,s.len*1.24,s.len*1.24)
      ctx.restore()
    }
    if (festive()) return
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

  // Roof points and wreaths are measured on the 384 x 256 previews.
  // Each string follows that location's perspective, with slack between hooks.
  const decorations=[
    {w:[210,126,45], strings:[
      [[6,91],[42,45],[99,50],[161,62]],[[162,60],[180,52],[211,49],[243,51],[269,63]],
      [[271,78],[321,94],[370,104]],[[161,163],[216,161],[279,165]]]},
    {w:[159,122,41], strings:[
      [[43,89],[103,73],[162,58],[205,48],[249,79]],[[257,89],[295,79]],[[325,96],[362,131]],
      [[50,133],[99,118]]]},
    {w:[181,162,36],strings:[
      [[11,108],[45,67],[81,25],[110,22],[175,33],[241,44],[300,55],[339,62],[355,69]],
      [[100,124],[162,128],[222,132],[285,136]]]},
    {w:[182,177,36],strings:[
      [[20,90],[64,83]],[[100,78],[151,70],[201,63],[250,57]],
      [[270,70],[331,61],[373,106]],[[119,157],[183,151],[250,145]]]},
    {w:[202,164,48],strings:[
      [[15,106],[58,38],[115,47]],[[147,54],[194,62],[239,70]],[[276,92],[321,100],[365,106]],
      [[133,95],[153,78],[214,85],[275,92]]]},
    {w:[237,145,32],strings:[
      [[69,122],[169,122],[210,122]],[[180,104],[209,78],[235,52],[259,75],[286,100]],
      [[271,132],[319,132],[366,132]]]}
  ]
  const festive=()=>document.documentElement.classList.contains('christmas')
  const garlands=decorations.map(({strings,w:[x,y,d]},index)=>{
    const wreath=document.createElement('img')
    wreath.className='wreath'
    wreath.alt=''
    wreath.draggable=false
    wreath.src='wreath.webp'
    wreath.style.left=(x/384*100)+'%'
    wreath.style.top=(y/256*100)+'%'
    wreath.style.width=(d/384*100)+'%'
    chapters[index].node.appendChild(wreath)
    const wire=new Path2D(), bulbs=[]
    for(const hooks of strings) {
      wire.moveTo(hooks[0][0],hooks[0][1])
      for(let i=1;i<hooks.length;i++){
        const [x0,y0]=hooks[i-1], [x1,y1]=hooks[i]
        const count=Math.round(Math.hypot(x1-x0,y1-y0)/7)
        const sag=Math.min(4,count*.45)
        for(let j=1;j<=count;j++) {
          const u=j/count
          const x=x0+(x1-x0)*u, y=y0+(y1-y0)*u+4*sag*u*(1-u)
          wire.lineTo(x,y)
          bulbs.push([x,y+1.35])
        }
      }
    }
    return {wire,bulbs}
  })
  const lamps=['#ffbf47','#ff5a38','#ffe294'].map((color,i)=>{
    const lamp=document.createElement('canvas')
    lamp.width=lamp.height=64
    const c=lamp.getContext('2d')
    const g=c.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#fffbd1');g.addColorStop(.2,color+'ef')
    g.addColorStop(.4,color+'7a');g.addColorStop(1,color+'00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
    c.fillStyle=i===1?'#ff9273':'#ffffdd'
    c.beginPath();c.arc(32,32,6.6,0,tau);c.fill()
    return lamp
  })
  function sparkle(t) {
    const {wire,bulbs}=garlands[scene]
    ctx.save()
    ctx.scale(4,4)
    ctx.strokeStyle='#183022b8'
    ctx.lineWidth=.9
    ctx.stroke(wire)
    for(let i=0;i<bulbs.length;i++){
      const [x,y]=bulbs[i]
      const power=.5+.5*sin(t*2.15-i*.46+sin(i*22))
      const r=5+power*2
      ctx.globalAlpha=.74+power*.26
      ctx.drawImage(lamps[i%5===1?1:i%3===0?2:0],x-r,y-r,2*r,2*r)
    }
    ctx.restore()
  }

  let enabled=!reduced.matches, timer, frame, last=0, clock=0, observing
  const maxWidth=1350
  function resize() {
    const width=Math.min(maxWidth,Math.ceil(canvas.clientWidth*Math.min(window.devicePixelRatio||1,1.65)))
    if(!width||width===canvas.width)return
    canvas.width=width;canvas.height=Math.round(width/1.5)
    ctx.setTransform(width/1920,0,0,canvas.height/1280,width*.1,canvas.height*.1)
  }
  function draw(now) {
    clock+=Math.min(.1,(now-last)*.001)
    last=now
    ctx.clearRect(-192,-128,1920,1280)
    if (scene===1 && enabled) {
      const flagPhoto=chapters[1].img
      if(flagPhoto.complete && flagPhoto.naturalWidth===1536) {
        cloth(clock,true)
        cloth(clock,false)
      }
    } else if(enabled) foliage(clock)
    if(festive())sparkle(clock)
    if(!enabled)return
    if(scene===1 || festive())snowfall(clock)
    // Don't poll at the monitor refresh rate on high refresh displays.
    timer=setTimeout(()=>{frame=requestAnimationFrame(draw)},34)
  }
  const sizeWatch=new ResizeObserver(()=>{
    resize()
    if(!enabled && !canvas.hidden)draw(last)
  })
  function sync() {
    clearTimeout(timer);cancelAnimationFrame(frame)
    const hero=chapters[current()].node
    const hidden=document.hidden || (!enabled && !festive()) || document.querySelector('dialog[open]') ||
      world.matches('.moving,.transitioning')
    if(hidden) {
      canvas.hidden=true
      sizeWatch.disconnect()
      observing=null
      return
    }
    if(scene!==current())prepare(current())
    if(canvas.parentNode!==hero)hero.appendChild(canvas)
    canvas.hidden=false
    if(observing!==hero) {
      sizeWatch.disconnect()
      sizeWatch.observe(hero)
      observing=hero
    }
    resize()
    last=performance.now()
    // Paint before the canvas can appear over a newly selected building.
    draw(last)
  }
  function setMotion(on) {
    enabled=on
    button.title=on?'Pause outdoor effects':'Play outdoor effects'
    button.setAttribute('aria-label',button.title)
    button.querySelector('use').setAttribute('href',on?'#pause':'#play')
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
  document.addEventListener('seasonchange',()=>{scene=-1;sync()})
  setMotion(enabled)
})()
