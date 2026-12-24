// The New Year greetings, written in sparks. Shells climb and burst above the
// selected building, their stars settle into letters, the words stay for ten
// seconds, then the stars burn out and fall. The next greeting follows.
function createWishes(canvas,fireworks){
  const ctx=canvas.getContext('2d')
  const RISE=1.15,FORM=1.7,HOLD=10,FALL=2.6,REST=4,TAU=Math.PI*2,MOST=2600
  const family='"Cormorant Greeting",Georgia,serif'
  const texts=['Happy New Year '+$('.for-newyear b').textContent,'Welcome to visit']
  const field=()=>new Float32Array(MOST)
  const tx=field(),ty=field(),ox=field(),oy=field(),bx=field(),by=field(),wait=field(),glint=field()
  const tone=new Uint8Array(MOST)
  // Embers that drop from the letters while they burn.
  const embers=Array.from({length:90},()=>({t:1,span:1}))
  const colors={dark:['#ffd27a','#fff3cf','#ffb347'],light:['#8a4300','#a80f3c','#6b3500']}
  let ready=false,index=0,phase='rest',time=REST-1.4,n=0,spacing=2.5,shed=0
  let width=0,height=0,size=0,middle=0,shift=0,wanted=0,glow=null
  document.fonts.load('700 60px '+family,texts.join('')).catch(()=>{}).then(()=>{ready=true})
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const between=(a,b)=>a+Math.random()*(b-a)
  const measure=text=>{ctx.font='700 100px '+family;return ctx.measureText(text).width/100}

  // Turn the words into star positions, and into the soft light around them.
  function write(){
    const text=texts[index],w=Math.ceil(measure(text)*size+size),h=Math.ceil(size*1.7)
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
    c.width=w*2;c.height=h*2;g.scale(2,2)
    g.font='700 '+size+'px '+family;g.textAlign='center';g.textBaseline='middle'
    g.fillText(text,w/2,h/2)
    const {data}=g.getImageData(0,0,w*2,h*2),left=width/2-w/2,top=middle-h/2
    // The thin strokes of the letters need stars close together.
    spacing=Math.max(1.15,size/30)
    const spots=[]
    for(let y=0;y<h;y+=spacing)for(let x=(Math.round(y/spacing)%2)*spacing/2;x<w;x+=spacing){
      if(data[(Math.floor(y*2)*w*2+Math.floor(x*2))*4+3]>105)spots.push(x,y)
    }
    const keep=Math.min(1,MOST/(spots.length/2))
    const bursts=Math.max(3,Math.min(5,Math.round(w/130)))
    n=0
    for(let k=0;k<spots.length&&n<MOST;k+=2){
      if(Math.random()>keep)continue
      const x=left+spots[k],y=top+spots[k+1]
      // Each star comes from the nearest shell, thrown out in its own direction.
      const b=Math.min(bursts-1,Math.floor(spots[k]/w*bursts)),a=Math.random()*TAU,r=size*between(.3,1.7)
      tx[n]=x+between(-.22,.22)*spacing;ty[n]=y+between(-.22,.22)*spacing
      ox[n]=left+w*(b+.5)/bursts;oy[n]=middle-size*.1
      bx[n]=Math.cos(a)*r;by[n]=Math.sin(a)*r*.8
      wait[n]=between(0,.3);glint[n]=Math.random()*TAU
      tone[n]=Math.random()<.62?0:Math.random()<.7?1:2
      n++
    }
    const soft=document.createElement('canvas'),s=soft.getContext('2d'),pad=size
    soft.width=Math.ceil(w+pad*2);soft.height=Math.ceil(h+pad*2)
    s.shadowOffsetX=9000
    const light=Look.theme==='dark'?['#ffb84d','#ff9a2e']:['#ffffff','#fff3d6']
    for(const [i,blur] of [size*.55,size*.16].entries()){
      s.shadowColor=light[1-i];s.shadowBlur=blur*2
      s.drawImage(c,pad-9000,pad,w,h);s.drawImage(c,pad-9000,pad,w,h)
    }
    // A faint solid core joins the stars into smooth strokes.
    s.shadowColor='transparent'
    s.globalCompositeOperation='source-over'
    const core=document.createElement('canvas'),q=core.getContext('2d')
    core.width=c.width;core.height=c.height
    q.drawImage(c,0,0);q.globalCompositeOperation='source-in'
    q.fillStyle=Look.theme==='dark'?'#ffcf73':'#8f2b18';q.fillRect(0,0,c.width,c.height)
    glow={core,x0:left,y0:top,h,image:soft,x:left-pad,y:top-pad,left,w,bursts}
  }
  function cloud(alpha){
    // Smoke from the shells hangs behind the letters and keeps them readable.
    if(alpha<=0)return
    const {left,w}=glow,ry=size*1.05
    const c=Look.theme==='dark'?'8,11,34':'255,252,246'
    ctx.save();ctx.translate(left+w/2,middle);ctx.scale(w*.6/ry,1)
    const g=ctx.createRadialGradient(0,0,0,0,0,ry)
    g.addColorStop(0,'rgba('+c+','+.62*alpha+')');g.addColorStop(.55,'rgba('+c+','+.46*alpha+')');g.addColorStop(1,'rgba('+c+',0)')
    ctx.fillStyle=g;ctx.fillRect(-ry,-ry,2*ry,2*ry);ctx.restore()
  }
  const paths=Array.from({length:9},()=>[])
  function draw(){
    ctx.clearRect(0,0,width,height)
    if(phase==='rest'||phase==='rise'||!glow)return
    const night=Look.theme==='dark',list=colors[Look.theme]
    const shown=phase==='form'?ease((time-.5)/1.1):phase==='hold'?1:ease(1-time/.9)
    ctx.save();ctx.translate(0,shift)
    cloud(shown)
    ctx.globalAlpha=shown*(night?.62+.08*Math.sin(time*2.3):.95)
    ctx.drawImage(glow.image,glow.x,glow.y)
    ctx.globalAlpha=shown**3*(night?.6:.72)
    ctx.drawImage(glow.core,glow.x0,glow.y0,glow.w,glow.h)
    if(night)ctx.globalCompositeOperation='lighter'
    // A gleam runs along the words every few seconds.
    const gleam=glow.left+glow.w*(((time+1)%4.2)/1.7)
    for(let i=0;i<n;i++){
      let x=tx[i],y=ty[i],bright=1
      if(phase==='form'){
        const t=Math.max(0,time),u=ease((t-.12-wait[i])/1.2),out=1-Math.exp(-4.2*t)
        x=(ox[i]+bx[i]*out)*(1-u)+x*u
        y=(oy[i]+by[i]*out+22*t*t)*(1-u)+y*u
        bright=.55+.45*Math.sin(t*24+glint[i])*(1-u)+.45*u
      }else if(phase==='hold'){
        x+=.3*Math.sin(time*1.7+glint[i]);y+=.3*Math.cos(time*1.3+glint[i]*2)
        bright=.8+.2*Math.sin(time*5.2+glint[i])
        if(Math.abs(x-gleam)<size*.3)bright=1.3
      }else{
        const t=Math.max(0,time-wait[i]*2.4)
        x+=bx[i]*.32*(1-Math.exp(-1.4*t))+5*t*Math.sin(glint[i]);y+=30*t*t+by[i]*.12*t
        bright=t?(1-t/1.7)*(.7+.3*Math.sin(t*27+glint[i])):1
        if(bright<=.06)continue
      }
      const level=bright>1.1?2:bright>.62?1:0
      paths[(bright>1.1?1:tone[i])*3+level].push(x,y)
    }
    const r=spacing*(night?.5:.56)
    for(const [k,p] of paths.entries()){
      if(!p.length)continue
      const level=k%3,s=r*[.8,1,1.3][level]
      ctx.globalAlpha=[.45,.95,1][level]
      ctx.fillStyle=level===2&&!night?'#d9870f':list[Math.floor(k/3)]
      ctx.beginPath()
      for(let j=0;j<p.length;j+=2){ctx.moveTo(p[j]+s,p[j+1]);ctx.arc(p[j],p[j+1],s,0,TAU)}
      ctx.fill();p.length=0
    }
    ctx.fillStyle=list[night?0:2]
    for(const e of embers){
      if(e.t>=e.span)continue
      ctx.globalAlpha=(1-e.t/e.span)*.8
      ctx.beginPath();ctx.arc(e.x+e.dx*e.t,e.y+e.t*e.t*26,.95,0,TAU);ctx.fill()
    }
    ctx.restore()
    ctx.globalAlpha=1
  }
  const enter=next=>{phase=next;time=0}
  function step(dt){
    if(!width||!ready)return
    time+=dt
    shift+=(wanted-shift)*(1-Math.exp(-dt*6))
    for(const e of embers)e.t+=dt
    if(phase==='rest'&&time>=REST){
      middle=middle+wanted;shift=wanted=0
      write();enter('rise')
      for(let b=0;b<glow.bursts;b++)fireworks.salute(glow.left+glow.w*(b+.5)/glow.bursts,middle-size*.1,size*1.9,RISE)
    }else if(phase==='rise'&&time>=RISE)enter('form')
    else if(phase==='form'&&time>=FORM)enter('hold')
    else if(phase==='hold'){
      shed+=dt*11
      while(shed>1){
        shed--
        const e=embers.find(e=>e.t>=e.span),i=Math.floor(Math.random()*n)
        if(e)Object.assign(e,{x:tx[i],y:ty[i],dx:between(-7,7),t:0,span:between(.7,1.7)})
      }
      if(time>=HOLD)enter('fall')
    }else if(phase==='fall'&&time>=FALL){enter('rest');index=(index+1)%texts.length}
    draw()
  }
  return {
    step,
    // The words hang over the roof of the selected building, below the header.
    resize(w,header,roof,tall){
      const longest=ready?Math.max(...texts.map(measure)):9
      const next=Math.round(Math.min(tall*.084,Math.min(w*.9,760)/longest,66))
      const place=Math.round(Math.max(header+next*.62,roof-next*.42))
      if(w===width&&next===size){wanted=place-middle;return}
      width=w;size=next;middle=place;shift=wanted=0
      height=Math.ceil(place+next*1.2+190)
      const ratio=Math.min(devicePixelRatio||1,2)
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(height*ratio)
      canvas.style.height=height+'px'
      ctx.setTransform(canvas.width/w,0,0,canvas.height/height,0,0)
      if(phase!=='rest'&&ready){write();draw()}
    },
    // The finished first greeting, for a paused scene.
    still(){
      document.fonts.load('700 60px '+family,texts[0]).catch(()=>{}).then(()=>{
        if(!width||canvas.hidden||!document.documentElement.classList.contains('paused'))return
        index=0;enter('hold');time=2.6;middle+=wanted;shift=wanted=0;write();draw()
      })
    },
    get busy(){return phase!=='rest'},
    clear(){index=0;phase='rest';time=REST-1.4;for(const e of embers)e.t=e.span;if(width)ctx.clearRect(0,0,width,height)}
  }
}
