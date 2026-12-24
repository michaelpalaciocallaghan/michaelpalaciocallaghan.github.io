// Fireworks for the New Year sky. The sharp canvas keeps the light trails. The
// small one behind it is redrawn every frame with everything soft: the glow
// around the sparks, the flash of a shell, its smoke and its light on the snow.
// Sparks live in one fixed pool, so nothing is allocated for them while it runs.
function createFireworks(canvas,haze){
  const ctx=canvas.getContext('2d'),soft=haze.getContext('2d')
  const POOL=3200,TAU=Math.PI*2,LEVELS=5
  const field=()=>new Float32Array(POOL)
  const px=field(),py=field(),vx=field(),vy=field(),age=field(),life=field()
  const size=field(),fall=field(),drag=field(),glint=field(),shed=field()
  const hue=new Uint8Array(POOL),turn=new Uint8Array(POOL),mode=new Uint8Array(POOL)
  const FADE=0,TWINKLE=1,EMBER=2,CRACKLE=3
  const shells=Array.from({length:10},()=>({on:false}))
  const flashes=Array.from({length:12},()=>({t:1,span:1}))
  const puffs=Array.from({length:14},()=>({t:1,span:1}))
  let width=0,height=0,ceiling=0,scale=1,quality=1
  let calm=false,clock=0,next=.4,acts=0,cursor=0,alive=0,side=1,fading=0,breeze=0
  const queue=[]
  const between=(a,b)=>a+Math.random()*(b-a)
  const any=list=>list[Math.floor(Math.random()*list.length)]
  const tones=()=>Look.current.sparks
  const dark=()=>Look.theme==='dark'
  const tone=()=>1+Math.floor(Math.random()*(tones().length-1))

  function spark(x,y,dx,dy,o){
    // Oldest slot first. Skip a spark instead of cutting a live one short.
    for(let k=0;k<30;k++){
      cursor=(cursor+1)%POOL
      const i=cursor
      if(age[i]<life[i])continue
      px[i]=x;py[i]=y;vx[i]=dx;vy[i]=dy;age[i]=0;life[i]=o.life
      size[i]=o.size;fall[i]=o.fall;drag[i]=o.drag;glint[i]=Math.random()*TAU
      shed[i]=o.shed||0;hue[i]=o.color;turn[i]=o.turn??o.color;mode[i]=o.mode||FADE
      return
    }
  }
  // ---- Shells. Stars leave the centre fast, lose speed to the air, then sink.
  const star={x:0,y:0}
  function aim(kind,i,n,tilt,spin){
    if(kind==='ring'){
      const a=i/n*TAU,ex=Math.cos(a),ey=Math.sin(a)*tilt
      star.x=ex*Math.cos(spin)-ey*Math.sin(spin);star.y=ex*Math.sin(spin)+ey*Math.cos(spin)
    }else{
      // Even directions on a sphere, seen from the ground.
      const z=1-2*(i+.5)/n,a=i*2.39996+spin,r=Math.sqrt(1-z*z)
      star.x=r*Math.cos(a);star.y=z
    }
  }
  function burst(s){
    const {x,y,radius,kind,color,second}=s,big=Math.max(.8,scale)
    const sphere=(n,k,make)=>{
      const tilt=between(.25,.7),spin=between(0,TAU)
      for(let i=0;i<n;i++){
        aim(k,i,n,tilt,spin)
        const o=make(i),v=radius*o.reach*o.drag
        spark(x,y,star.x*v,star.y*v-radius*.1,o)
      }
    }
    const count=n=>Math.round(n*quality)
    if(kind==='willow')sphere(count(76),'ball',()=>({life:between(2.7,3.7),size:1.15*big,fall:52*scale,drag:1.55,reach:between(.8,1),color:0,shed:15,mode:TWINKLE}))
    else if(kind==='palm')sphere(count(17),'ball',()=>({life:between(1.9,2.5),size:2.3*big,fall:62*scale,drag:1.5,reach:between(.88,1.05),color:0,turn:color,shed:46}))
    else if(kind==='chrysanthemum'){
      sphere(count(104),'ball',()=>({life:between(1.6,2.3),size:1.4*big,fall:32*scale,drag:2,reach:between(.94,1.03),color,turn:second,shed:5}))
      sphere(count(26),'ball',()=>({life:between(1.2,1.7),size:1.7*big,fall:28*scale,drag:2,reach:between(.36,.42),color:0,mode:TWINKLE}))
    }else if(kind==='saturn'){
      sphere(count(70),'ball',()=>({life:between(1.4,1.9),size:1.5*big,fall:28*scale,drag:2.1,reach:between(.54,.6),color}))
      sphere(count(54),'ring',()=>({life:between(1.5,2),size:1.5*big,fall:28*scale,drag:2.1,reach:between(.99,1.03),color:second}))
    }else if(kind==='crackle')sphere(count(88),'ball',()=>({life:between(1.5,2.4),size:1.2*big,fall:36*scale,drag:2,reach:between(.72,1.04),color:0,mode:CRACKLE,shed:3}))
    else if(kind==='salute')sphere(count(34),'ball',()=>({life:between(.7,1.3),size:1.5*big,fall:34*scale,drag:2.4,reach:between(.5,1.05),color:0,turn:color,shed:4}))
    else sphere(count(122),'ball',i=>({life:between(1.35,2.05),size:1.6*big,fall:32*scale,drag:2.05,reach:i%4===0?between(.44,.5):between(.93,1.03),color:i%4===0?second:color,turn:i%4===0?second:Math.random()<.5?color:second}))
    bloom(x,y,radius,kind==='willow'||kind==='palm'||kind==='crackle'?0:color)
  }
  function bloom(x,y,radius,color){
    const f=flashes.find(f=>f.t>=f.span)
    if(f)Object.assign(f,{x,y,radius,color,t:0,span:.85})
    const p=puffs.find(p=>p.t>=p.span)
    if(p)Object.assign(p,{x,y,radius:radius*between(.5,.7),color,t:0,span:between(4,5.5)})
  }
  // ---- Launching. Positions are fractions of the sky.
  function launch(o={}){
    const shell=shells.find(s=>!s.on)
    if(!shell)return
    side=-side
    // Most shells rise into the open sky beside the selected building.
    const x=o.x??(!calm&&Math.random()<.2?between(.4,.6):.5+side*between(.2,.43))
    const radius=(o.radius||between(128,218))*scale
    const top=ceiling+radius*.5
    const y=o.y===undefined?between(top,Math.max(top+10,height*.46)):Math.max(top,o.y*height)
    const color=o.color??tone()
    Object.assign(shell,{
      on:true,t:0,span:o.span||between(1,1.45),x:Math.max(radius*.5,Math.min(width-radius*.5,x*width)),y,from:height*.9,
      lean:o.lean??between(-34,34)*scale,radius,color,second:o.second??tone(),shed:0,
      kind:o.kind||any(['peony','peony','chrysanthemum','chrysanthemum','willow','saturn','palm','crackle'])
    })
  }
  // The shells that carry a greeting: exactly there, exactly then.
  function salute(x,y,radius,span){
    const shell=shells.find(s=>!s.on)
    if(shell)Object.assign(shell,{on:true,t:0,span,x,y,from:height*.9,lean:between(-26,26)*scale,radius,color:tone(),second:0,shed:0,kind:'salute'})
  }
  const later=(wait,o)=>queue.push({at:clock+wait,o})
  // A show is a string of short scenes with room to breathe between them.
  function perform(){
    acts++
    if(acts%7===0){
      const color=tone()
      for(let k=0;k<5;k++)later(k*.16,{x:.12+.19*k,y:.3-.1*Math.abs(k-2)/2+.04,kind:k%2?'peony':'chrysanthemum',radius:150,color:k%2?color:0,span:1.15})
      later(1.4,{x:.22,y:.2,kind:'willow',radius:225});later(1.6,{x:.78,y:.2,kind:'willow',radius:225})
      later(2.5,{x:.5,y:.12,kind:'chrysanthemum',radius:230,color:0,second:tone(),span:1.3})
      return 6.2
    }
    const pick=(acts*5+3)%7
    if(pick===0){ // a matching pair
      const o={kind:any(['chrysanthemum','saturn']),color:tone(),second:tone(),radius:between(150,195),span:1.25,y:between(.2,.32)}
      later(0,{...o,x:.2});later(0,{...o,x:.8});return 1.7
    }
    if(pick===2){ // a fan of comets
      const x=any([.2,.8]),color=tone()
      for(let k=-2;k<=2;k++)later(Math.abs(k)*.12,{x:x+k*.055,y:.3+Math.abs(k)*.035,lean:k*70*scale,kind:'peony',radius:98,color,span:1.1})
      return 1.9
    }
    if(pick===4){later(0,{kind:'willow',radius:between(195,240)});later(.6,{kind:'crackle',radius:135});return 2}
    launch()
    if(Math.random()<.6)later(between(.25,.6),{})
    return between(.7,1.35)
  }

  // ---- Drawing. Strokes are grouped by colour and brightness, so thousands of
  // sparks cost a few dozen draw calls.
  const groups=Array.from({length:8*LEVELS*2},()=>[])
  function draw(){
    const list=tones(),night=dark()
    ctx.globalCompositeOperation=night?'lighter':'source-over'
    ctx.lineCap='round'
    for(let g=0;g<groups.length;g++){
      const lines=groups[g]
      if(!lines.length)continue
      const thick=g%2,level=(g>>1)%LEVELS,c=Math.floor(g/(2*LEVELS))
      ctx.globalAlpha=(level+1)/LEVELS*(night?1:.95)
      ctx.strokeStyle=c===7?'#fffaf0':list[c]||list[0]
      ctx.lineWidth=(thick?2.5:1.35)*Math.max(.8,scale)*(night?1:1.25)
      ctx.beginPath()
      for(let k=0;k<lines.length;k+=4){ctx.moveTo(lines[k],lines[k+1]);ctx.lineTo(lines[k+2],lines[k+3])}
      ctx.stroke()
      lines.length=0
    }
    ctx.globalAlpha=1
  }
  function line(color,glow,thick,x,y,x2,y2){
    if(glow<=.05)return
    const level=Math.min(LEVELS-1,Math.floor(glow*LEVELS))
    groups[(color*LEVELS+level)*2+(thick?1:0)].push(x,y,x2,y2+.01)
  }
  function step(dt){
    if(!width)return
    clock+=dt
    breeze=9*scale*Math.sin(clock*.21)
    for(let k=queue.length-1;k>=0;k--)if(queue[k].at<=clock)launch(queue.splice(k,1)[0].o)
    // Fade in fewer, larger steps. Small ones round to nothing in an 8-bit
    // canvas and leave a ghost of every trail behind.
    fading+=dt
    if(fading>.03){
      ctx.globalCompositeOperation='destination-out'
      ctx.globalAlpha=1
      ctx.fillStyle='rgba(0,0,0,'+(1-Math.exp(-fading/.145)).toFixed(3)+')'
      ctx.fillRect(0,0,width,height)
      fading=0
    }
    const ease=v=>1-(1-v)**2.2
    for(const s of shells){
      if(!s.on)continue
      const before=Math.min(1,s.t/s.span)
      s.t+=dt
      const u=Math.min(1,s.t/s.span),a=ease(before),b=ease(u)
      const x=s.x-s.lean*(1-a),y=s.from+(s.y-s.from)*a,x2=s.x-s.lean*(1-b),y2=s.from+(s.y-s.from)*b
      if(u>=1){s.on=false;burst(s);continue}
      line(0,.9-.55*u,true,x,y,x2,y2)
      // The rising comet sheds a tail of falling embers.
      s.shed+=dt*70*quality*(1-u*.7)
      while(s.shed>1){s.shed--;spark(x2,y2,between(-9,9)*scale,between(6,34)*scale,{life:between(.25,.7),size:.8,fall:40*scale,drag:1.5,color:0,mode:EMBER})}
    }
    alive=0
    for(let i=0;i<POOL;i++){
      if(age[i]>=life[i])continue
      alive++
      age[i]+=dt
      const u=age[i]/life[i],x=px[i],y=py[i],m=mode[i],slow=Math.exp(-drag[i]*dt)
      vx[i]=vx[i]*slow+breeze*dt*.6;vy[i]=vy[i]*slow+fall[i]*dt
      px[i]+=vx[i]*dt;py[i]+=vy[i]*dt
      // Stars overlap completely at first, so bring them up as they separate.
      let glow=u<.07?.2+u*11.4:u<.5?1:(1-u)*2
      let c=u<.1&&m!==EMBER?7:u<.55?hue[i]:turn[i]
      if(m===EMBER)glow=(1-u)*.62
      else if(m===TWINKLE&&u>.35)glow*=.45+.55*Math.sin(age[i]*21+glint[i])
      else if(m===CRACKLE&&u>.45){glow=Math.sin(age[i]*47+glint[i]*3)>.55?1:.06;c=7}
      else if(u>.6)glow*=.7+.3*Math.sin(age[i]*33+glint[i])
      line(c,glow,m!==EMBER&&size[i]*(1-.4*u)>1.25*Math.max(.8,scale),x,y,px[i],py[i])
      if(shed[i]&&u<.72&&Math.random()<shed[i]*dt*quality)
        spark(px[i],py[i],vx[i]*.12+between(-5,5),vy[i]*.12+between(-5,5),{life:between(.35,1),size:.7,fall:26*scale,drag:1.2,color:0,mode:EMBER})
    }
    draw()
    mist(dt)
  }
  const sprites=new Map()
  function glowSprite(color){
    if(sprites.has(color))return sprites.get(color)
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=c.height=64
    const r=g.createRadialGradient(32,32,0,32,32,32)
    r.addColorStop(0,color);r.addColorStop(.25,color+'8c');r.addColorStop(.6,color+'26');r.addColorStop(1,color+'00')
    g.fillStyle=r;g.fillRect(0,0,64,64)
    sprites.set(color,c)
    return c
  }
  const mid=document.createElement('canvas'),half=mid.getContext('2d')
  const tiny=document.createElement('canvas'),small=tiny.getContext('2d')
  function mist(dt){
    const w=haze.width,h=haze.height,k=w/width,list=tones(),night=dark()
    soft.setTransform(1,0,0,1,0,0)
    soft.globalCompositeOperation='source-over'
    soft.clearRect(0,0,w,h)
    // Smoke drifts away on the wind, still lit by its own shell at first.
    for(const p of puffs){
      if(p.t>=p.span)continue
      p.t+=dt
      const u=Math.min(1,p.t/p.span),r=p.radius*(.7+1.1*Math.sqrt(u))*k
      const x=(p.x+breeze*p.t*2.4)*k,y=(p.y+p.t*5*scale)*k
      soft.globalAlpha=Math.sin(Math.PI*Math.min(1,u*1.6+.12)*.5)*(1-u)*(night?.17:.13)
      const s=glowSprite(night?'#7d86a8':'#eef0fb')
      for(let j=0;j<4;j++)soft.drawImage(s,x-r+Math.cos(j*2.1+p.x)*r*.5,y-r*.8+Math.sin(j*2.7+p.y)*r*.35,2*r,1.6*r)
    }
    if(night)soft.globalCompositeOperation='lighter'
    // Two quick reductions of the sharp canvas make a wide, cheap glow.
    if(alive){
      half.clearRect(0,0,mid.width,mid.height)
      half.drawImage(canvas,0,0,mid.width,mid.height)
      small.clearRect(0,0,tiny.width,tiny.height)
      small.drawImage(mid,0,0,tiny.width,tiny.height)
      soft.globalAlpha=night?.5:.36
      for(const [dx,dy] of [[-1.4,-.8],[1.4,-.8],[0,1.6]])soft.drawImage(tiny,dx,dy,w,h)
    }
    for(const f of flashes){
      if(f.t>=f.span)continue
      f.t+=dt
      const u=Math.min(1,f.t/f.span),power=(1-u)**2.4,s=glowSprite(list[f.color]||list[0])
      const r=f.radius*(1.5+u)*k
      soft.globalAlpha=power*(night?.7:.6)
      soft.drawImage(s,f.x*k-r,f.y*k-r,2*r,2*r)
      // The snow below takes the colour of the shell for a moment.
      const wide=f.radius*3.4*k
      soft.globalAlpha=power*(night?.30:.16)
      soft.drawImage(s,f.x*k-wide,h*.84-wide*.17,2*wide,wide*.34)
    }
    soft.globalAlpha=1
  }
  function clear(){
    age.fill(1);life.fill(0)
    for(const s of shells)s.on=false
    for(const f of [...flashes,...puffs])f.t=f.span=1
    for(const g of groups)g.length=0
    queue.length=0;next=.4;alive=0;acts=0
    ctx.clearRect(0,0,width||1,height||1)
    soft.setTransform(1,0,0,1,0,0)
    soft.clearRect(0,0,haze.width,haze.height)
  }
  return {
    salute,
    set calm(on){calm=on},
    // The sky ends where the ground begins. "ceiling" keeps bursts below the header.
    resize(w,h,top,detail){
      quality=detail
      const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1600000/(w*h)))*Math.max(.7,detail)
      const cw=Math.round(w*ratio),ch=Math.round(h*ratio)
      ceiling=top;scale=Math.max(.5,Math.min(1.35,Math.min(h/560,w/800)))
      if(canvas.width===cw&&canvas.height===ch&&width===w&&height===h)return
      canvas.width=cw;canvas.height=ch;width=w;height=h
      ctx.setTransform(cw/w,0,0,ch/h,0,0)
      haze.width=Math.max(1,Math.round(w/7));haze.height=Math.max(1,Math.round(h/7))
      mid.width=Math.ceil(w/3);mid.height=Math.ceil(h/3)
      tiny.width=Math.ceil(w/9);tiny.height=Math.ceil(h/9)
    },
    step(dt){
      next-=dt
      if(next<=0)next=perform()*(calm?1.5:1)
      step(dt)
    },
    // One settled frame for reduced motion and for a paused scene.
    still(){
      clear()
      for(const [x,y,r,kind,color] of [[.17,.36,128,'chrysanthemum',2],[.81,.3,150,'willow',0],[.68,.2,84,'peony',4],[.3,.17,80,'saturn',1]])
        burst({x:x*width,y:Math.max(ceiling+r*scale*.5,y*height),radius:r*scale,kind,color,second:1})
      for(let i=0;i<52;i++)step(1/60)
    },
    clear
  }
}
