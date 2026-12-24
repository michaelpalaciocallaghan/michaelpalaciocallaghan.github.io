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

  // Anchors in 512px artwork coordinates. Keep all masonry and signage still.
  const christmasScenes=[
    {
      strings:[[46,55,227,85,21],[226,67,358,68,18,-22],[376,109,502,130,16],[208,206,294,202,11,5],[304,202,377,209,9,4]],
      windows:[[122,171,16],[183,171,15],[287,158,26],[335,239,13],[117,245,18]],
      trees:[[423,189,83,24]],boughs:[[47,141],[77,244],[472,200]]
    },{
      strings:[[69,111,273,61,24],[275,60,329,96,6],[152,193,208,190,8,7],[213,189,269,193,8,6]],
      windows:[[122,117,6],[151,111,7],[183,125,8],[229,97,9],[251,112,6],[208,227,15],[55,231,10]],
      trees:[[381,166,99,31]],boughs:[[489,215],[26,237]]
    },{
      strings:[[16,129,95,14,15],[97,11,477,66,42,-2],[99,156,474,181,49],[235,235,331,239,13,2]],
      windows:[[175,205,16],[242,210,15],[262,268,20],[411,126,10],[344,70,13]],
      trees:[[454,178,121,35]],boughs:[[90,201],[59,278],[428,239]]
    },{
      strings:[[43,95,88,90,7],[137,94,333,66,25],[338,48,451,31,15],[133,201,328,193,24],[181,207,226,207,8,8],[234,207,283,203,8,8]],
      windows:[[204,233,16],[256,236,17],[218,280,13],[194,273,7],[301,272,8],[205,116,10],[382,223,10]],
      trees:[[415,198,97,29]],boughs:[[35,251],[112,246],[353,250]]
    },{
      strings:[[4,148,74,38,15],[75,37,155,54,11],[196,39,312,67,15],[410,85,494,106,10],[195,220,263,218,9,5],[270,220,335,220,9,5]],
      windows:[[228,128,7],[271,133,7],[333,143,7],[363,152,7],[263,174,16],[247,266,14],[116,257,15]],
      trees:[[405,183,106,32],[188,233,39,12],[353,244,30,9]],boughs:[[45,163],[88,183],[462,175]]
    },{
      strings:[[78,169,284,169,25],[139,116,185,76,9],[187,75,229,114,8],[243,126,314,57,11],[315,57,383,124,10],[375,183,499,183,15]],
      windows:[[184,135,17],[314,133,21],[132,213,15],[312,215,15],[197,199,8],[258,199,8],[378,204,7],[486,205,7]],
      trees:[[70,16,229,54],[357,164,78,21]],boughs:[[65,45],[31,138],[328,223]]
    }
  ]
  // New Year lights follow the rooflines and canopies of the everyday artwork.
  // Here the anchors use its full 1536px coordinates: x, y, x2, y2, lamps, bend.
  const newYearScenes=[
    [[10,346,140,188,9],[140,188,690,278,28],[640,234,1088,264,24,-54],[1126,352,1504,412,20],[634,656,1122,666,26,-7]],
    [[216,318,820,173,32],[820,173,1034,318,13],[898,352,1190,304,15],[1290,312,1450,486,12],[52,560,316,534,14]],
    [[45,412,300,60,20],[300,60,440,30,8,-9],[440,30,1376,198,46],[345,460,745,488,21],[745,488,1282,533,27]],
    [[130,288,278,266,8],[284,184,387,168,6],[508,250,1004,185,25],[1006,144,1360,85,19],[1360,85,1446,270,11],[1448,302,1511,437,8],[36,405,150,385,7],[390,592,1004,552,31]],
    [[34,458,228,117,20],[228,117,473,165,13],[473,150,505,103,3],[505,103,588,122,5],[588,168,948,240,18],[905,180,998,124,6],[998,124,1253,188,14],[1253,262,1476,308,12],[612,333,1235,426,32]],
    [[270,499,862,498,30],[735,374,937,202,14],[937,202,1140,384,14],[1097,539,1466,539,19]]
  ].map(strings=>({
    strings:strings.map(([x,y,x2,y2,n,bend=0])=>[x/3,y/3,x2/3,y2/3,n,bend/3]),windows:[],trees:[],boughs:[]
  }))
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

  function rig(sites){
    return sites.map(site=>{
      const bulbs=[]
      for(const [x,y,x2,y2,n,bend=0] of site.strings){
        for(let j=0;j<=n;j++){
          const u=j/n
          bulbs.push([x+(x2-x)*u,y+(y2-y)*u+4*bend*u*(1-u),4.7])
        }
      }
      for(const [x,y,h,r] of site.trees){
        for(let j=1;j<h*.41;j++){
          const u=j/(h*.41)
          bulbs.push([x+sin(j*2.4)*r*u,y+u*h,4+1.5*sin(j)])
        }
      }
      return {bulbs,site}
    })
  }
  const rigs={christmas:rig(christmasScenes),newyear:rig(newYearScenes)}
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
  // Lights travel slowly along each roofline, gold with an occasional silver.
  function celebrate(c,bulbs,hero,i,t){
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
      if(Look.environment==='newyear'){celebrate(c,bulbs,i===current(),i,t);continue}
      if(i===1){
        if(!img.classList.contains('flying'))img.classList.add('flying')
        flags(c,img,t)
      }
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
        for(const [x,y] of site.trees){
          const r=7+3*sin(t*2.2+y)
          c.globalAlpha=.85
          c.drawImage(bulb,x-r,y-r,2*r,2*r)
        }
        // Wind shakes loose powder from different clusters of branches.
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
  // The New Year sky lies behind everything else on the page.
  const sky=document.createElement('canvas')
  sky.className='fireworks'
  sky.setAttribute('aria-hidden','true')
  sky.hidden=true
  document.body.prepend(sky)
  const fireworks=createFireworks(sky)
  const header=document.querySelector('header')
  function resizeSky(){
    if(sky.hidden)return
    const w=document.documentElement.clientWidth
    const h=Math.round(world.getBoundingClientRect().bottom+scrollY)
    sky.style.height=h+'px'
    if(w&&h)fireworks.resize(w,h,header.offsetHeight,quality)
  }

  let enabled=!reduced.matches, frame=0, last=0, clock=0, quality=1
  function resize() {
    if(canvas.hidden)return
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height)return
    const winter=Look.environment==='christmas'
    const ratio=Math.min(devicePixelRatio||1,1.6,winter?Math.sqrt(1600000/(width*height)):1350/width)*quality
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    count=Math.min(flakes.length,Math.ceil((58+width*height/4900)*quality))
    if(winter)ctx.setTransform(w/width,0,0,h/height,0,0)
    else ctx.setTransform(w/1920,0,0,h/1280,w*.1,h*.1)
  }
  function paint(dt,all){
    if(Look.environment==='christmas'){
      if(!canvas.hidden)flurry(clock)
      illuminate(clock,all)
    }else if(Look.environment==='newyear'){
      if(dt&&!sky.hidden)fireworks.step(dt)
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
    canvas.hidden=environment==='newyear'||!enabled||(everyday&&moving)
    const night=environment==='newyear'
    if(sky.hidden===night){sky.hidden=!night;fireworks.clear();stillKey=''}
    if(!canvas.hidden){
      if(everyday&&scene!==current())prepare(current())
      const parent=everyday?chapters[current()].node:document.body
      canvas.className=everyday?'outdoors':'flurry'
      if(canvas.parentNode!==parent)parent.appendChild(canvas)
    }
    resize()
    resizeSky()
    updateLayers(!moving)
    if(night&&!enabled)freeze()
    paint(0,true)
    // Behind a dialog or in a hidden tab the last frame stays, at no cost.
    if(!enabled||document.hidden||document.querySelector('dialog[open]')||(everyday&&canvas.hidden))return
    last=performance.now()
    frame=requestAnimationFrame(draw)
  }
  let stillKey=''
  function freeze(){
    const key=[Look.theme,sky.width,sky.height].join()
    if(key===stillKey)return
    stillKey=key
    fireworks.still()
  }
  function setMotion(on) {
    enabled=on
    if(on){stillKey='';fireworks.clear()}
    document.documentElement.classList.toggle("paused",!on)
    button.dataset.tip=on?'Pause effects':'Play effects'
    button.setAttribute('aria-label',button.dataset.tip)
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
  // Paused lights still need drawing once their artwork has arrived.
  for(const {img} of chapters)img.addEventListener('load',()=>{if(!frame&&Look.festive)sync()})
  document.addEventListener('lookchange',()=>{scene=-1;stillKey='';fireworks.clear();sync()})
  setMotion(enabled)
})()
