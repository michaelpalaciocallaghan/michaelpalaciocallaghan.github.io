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
    if (index===1) {
      for(let k=0;k<152;k++) {
        const depth=random()**2
        snow.push({x:random()*1850-160, y:random(), speed:.073+depth*.11+random()*.046,
          radius:1.6+depth*4.9, phase:random()*tau, opacity:.52+random()*.44})
      }
      return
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
  let enabled=!reduced.matches, timer, frame, last=0, clock=0
  function resize() {
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height)return
    const winter=isHoliday()
    const ratio=Math.min(devicePixelRatio||1,1.6,winter?Math.sqrt(1600000/(width*height)):1350/width)
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    count=Math.min(flakes.length,Math.ceil(58+width*height/4900))
    if(winter)ctx.setTransform(w/width,0,0,h/height,0,0)
    else ctx.setTransform(w/1920,0,0,h/1280,w*.1,h*.1)
  }
  function draw(now) {
    clock+=Math.min(.1,(now-last)*.001)
    last=now
    if(isHoliday())flurry(clock)
    else {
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
    timer=setTimeout(()=>{frame=requestAnimationFrame(draw)},30)
  }
  new ResizeObserver(resize).observe(canvas)
  function sync() {
    clearTimeout(timer);cancelAnimationFrame(frame)
    const winter=isHoliday()
    canvas.hidden=!!(document.hidden || !enabled || document.querySelector('dialog[open]') ||
      (!winter && world.matches('.moving,.transitioning')))
    if(canvas.hidden)return
    if(!winter && scene!==current())prepare(current())
    const parent=winter?document.body:chapters[current()].node
    canvas.className=winter?'flurry':'outdoors'
    if(canvas.parentNode!==parent)parent.appendChild(canvas)
    resize()
    last=performance.now()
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
