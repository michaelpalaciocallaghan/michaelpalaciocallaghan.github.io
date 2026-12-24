// Fireworks for the New Year sky. One canvas, one fixed pool of sparks. A new
// shell reuses finished sparks, so nothing is allocated while it runs.
function createFireworks(canvas){
  const ctx=canvas.getContext('2d')
  const POOL=720,TAU=Math.PI*2
  const px=new Float32Array(POOL),py=new Float32Array(POOL)
  const vx=new Float32Array(POOL),vy=new Float32Array(POOL)
  const age=new Float32Array(POOL),life=new Float32Array(POOL)
  const size=new Float32Array(POOL),fall=new Float32Array(POOL),glint=new Float32Array(POOL)
  const hue=new Uint8Array(POOL)
  const shells=Array.from({length:5},()=>({on:false}))
  let width=0,height=0,ceiling=0,scale=1,quality=1,next=.3,cursor=0,alive=0,lastSide=1,fading=0
  const between=(a,b)=>a+Math.random()*(b-a)
  const palette=()=>Look.current.sparks||[]

  function spark(x,y,dx,dy,span,width,gravity,color){
    // Oldest slot first. Skip a spark instead of cutting a live one short.
    for(let k=0;k<24;k++){
      cursor=(cursor+1)%POOL
      if(age[cursor]>=life[cursor]){
        px[cursor]=x;py[cursor]=y;vx[cursor]=dx;vy[cursor]=dy
        age[cursor]=0;life[cursor]=span;size[cursor]=width
        fall[cursor]=gravity;glint[cursor]=Math.random()*TAU;hue[cursor]=color
        return
      }
    }
  }
  const DRAG=1.75
  function burst({x,y,radius,kind,color,second}){
    const n=Math.round((kind==='ring'?44:kind==='willow'?64:84)*quality)
    const tilt=between(.25,.8),turn=between(0,TAU)
    for(let i=0;i<n;i++){
      let dx,dy
      if(kind==='ring'){
        const a=i/n*TAU,ex=Math.cos(a),ey=Math.sin(a)*tilt
        dx=ex*Math.cos(turn)-ey*Math.sin(turn);dy=ex*Math.sin(turn)+ey*Math.cos(turn)
      }else{
        // Even directions on a sphere, seen from the ground.
        const z=1-2*(i+.5)/n,a=i*2.39996+turn,r=Math.sqrt(1-z*z)
        dx=r*Math.cos(a);dy=z
      }
      const inner=second!==color&&kind==='peony'&&i%3===0
      const speed=radius*DRAG*(inner?between(.42,.52):between(.9,1.04))*(kind==='willow'?.86:1)
      spark(x,y,dx*speed,dy*speed-radius*.12,kind==='willow'?between(2.1,2.9):between(1.25,1.95),
        (kind==='willow'?1.15:1.5)*Math.max(.8,scale),(kind==='willow'?44:30)*scale,inner?second:color)
    }
    flash(x,y,radius,color)
  }
  function flash(x,y,radius,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,radius*.55)
    const tone=palette()[color]
    g.addColorStop(0,tone+(Look.theme==='dark'?'59':'38'))
    g.addColorStop(.3,tone+'14');g.addColorStop(1,tone+'00')
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=1
    ctx.fillStyle=g
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
  function launch(fixed){
    const shell=shells.find(s=>!s.on)
    if(!shell)return
    // Alternate sides, and send most shells into the open sky beside the
    // selected building rather than straight behind it.
    lastSide=-lastSide
    const centre=Math.random()<.22
    const x=centre?between(.38,.62):.5+lastSide*between(.19,.42)
    const radius=between(78,150)*scale
    const top=ceiling+radius*.42
    const count=palette().length
    const color=Math.floor(Math.random()*count)
    Object.assign(shell,{
      on:true,t:0,span:between(.85,1.25),x:x*width,from:height*.94,
      y:between(top,Math.max(top+10,height*(centre?.3:.52))),drift:between(-26,26)*scale,radius,
      kind:['peony','peony','willow','ring','peony','willow'][Math.floor(Math.random()*6)],
      color,second:Math.floor(Math.random()*count)
    },fixed)
    if(shell.kind==='willow'&&!fixed)shell.color=0
  }
  function step(dt){
    if(!width)return
    const tones=palette(),dark=Look.theme==='dark'
    // Fade in fewer, larger steps. Small ones round to nothing in an 8-bit
    // canvas and leave a ghost of every flash behind.
    fading+=dt
    if(fading>.03){
      ctx.globalCompositeOperation='destination-out'
      ctx.globalAlpha=1
      ctx.fillStyle='rgba(0,0,0,'+(1-Math.exp(-fading/.13)).toFixed(3)+')'
      ctx.fillRect(0,0,width,height)
      fading=0
    }
    ctx.globalCompositeOperation=dark?'lighter':'source-over'
    ctx.lineCap='round'
    for(const s of shells){
      if(!s.on)continue
      const before=s.t/s.span
      s.t+=dt
      const u=Math.min(1,s.t/s.span),ease=v=>1-(1-v)**2.1
      if(u>=1){s.on=false;burst(s);ctx.globalCompositeOperation=dark?'lighter':'source-over';continue}
      ctx.globalAlpha=(dark?.5:.42)*(1-u*.7)
      ctx.strokeStyle=tones[0];ctx.lineWidth=1.3*scale
      ctx.beginPath()
      ctx.moveTo(s.x-s.drift*(1-ease(before)),s.from+(s.y-s.from)*ease(before))
      ctx.lineTo(s.x-s.drift*(1-ease(u)),s.from+(s.y-s.from)*ease(u))
      ctx.stroke()
    }
    alive=0
    const slow=Math.exp(-DRAG*dt)
    for(let i=0;i<POOL;i++){
      if(age[i]>=life[i])continue
      alive++
      age[i]+=dt
      const u=age[i]/life[i],x=px[i],y=py[i]
      vx[i]*=slow;vy[i]=vy[i]*slow+fall[i]*dt
      px[i]+=vx[i]*dt;py[i]+=vy[i]*dt
      // Sparks overlap completely at first, so bring them up as they separate.
      let glow=u<.09?.12+u*9.8:u<.5?1:(1-u)*2
      if(u>.55)glow*=.6+.4*Math.sin(age[i]*34+glint[i])
      if(glow<=.02)continue
      ctx.globalAlpha=glow*(dark?.86:.8)
      ctx.strokeStyle=dark&&u<.12?'#fffaf0':tones[hue[i]]||tones[0]
      ctx.lineWidth=size[i]*(1-.45*u)
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px[i],py[i]+.01);ctx.stroke()
    }
    ctx.globalAlpha=1
    if(!alive&&shells.every(s=>!s.on))ctx.clearRect(0,0,width,height)
  }
  function clear(){
    age.fill(1);life.fill(0)
    for(const s of shells)s.on=false
    next=.3
    ctx.clearRect(0,0,width||1,height||1)
  }
  return {
    // The sky ends where the ground begins. "ceiling" keeps bursts below the header.
    resize(w,h,top,detail){
      quality=detail
      const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1500000/(w*h)))*Math.max(.7,detail)
      const cw=Math.round(w*ratio),ch=Math.round(h*ratio)
      ceiling=top;scale=Math.max(.55,Math.min(1.3,Math.min(h/560,w/760)))
      if(canvas.width===cw&&canvas.height===ch&&width===w&&height===h)return
      canvas.width=cw;canvas.height=ch;width=w;height=h
      ctx.setTransform(cw/w,0,0,ch/h,0,0)
    },
    step(dt){
      next-=dt
      if(next<=0){
        launch()
        if(Math.random()<.26)launch()
        next=between(.75,2.1)
      }
      step(dt)
    },
    // One settled frame for reduced motion and for a paused scene.
    still(){
      clear()
      for(const [x,y,r,kind,color] of [[.17,.42,104,'peony',0],[.8,.36,118,'willow',0],[.71,.24,70,'peony',2],[.29,.2,66,'ring',1]])
        burst({x:x*width,y:Math.max(ceiling+r*scale*.5,y*height),radius:r*scale,kind,color,second:1})
      for(let i=0;i<46;i++)step(1/60)
    },
    clear
  }
}
