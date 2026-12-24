// The selection glow. Each one is painted once from the building's own
// silhouette and sized from its bounding box, then reused as a plain bitmap.
// Nothing is blurred while the page is animating.
const Halo=(()=>{
  const REACH=.105, SCALE=.4, AWAY=9000
  // How far light travels, in artwork pixels. It grows with the building.
  const reach=([,roof,ground])=>REACH*Math.sqrt(1536*(ground-roof))
  function tint(ctx,colors,w,h){
    const wash=ctx.createLinearGradient(0,0,w,0)
    colors.forEach((c,i)=>wash.addColorStop(colors.length>1?i/(colors.length-1):0,c))
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle=wash
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation='source-over'
  }
  function layer(img,bounds,w,h,pad,sigma,passes,colors){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const ctx=c.getContext('2d')
    // A shadow is a blurred silhouette, and every browser can draw one.
    ctx.shadowColor='#000';ctx.shadowBlur=sigma*2*SCALE;ctx.shadowOffsetX=AWAY
    for(let i=0;i<passes;i++)
      ctx.drawImage(img,pad*SCALE-AWAY,(pad-bounds[1])*SCALE,1536*SCALE,bounds[0]*SCALE)
    ctx.shadowColor='transparent'
    tint(ctx,colors,w,h)
    return c
  }
  function build(img,bounds,{rim,bloom,pool,strength}){
    const pad=reach(bounds),tall=bounds[2]-bounds[1]
    const w=Math.ceil((1536+2*pad)*SCALE),h=Math.ceil((tall+2*pad)*SCALE)
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const ctx=c.getContext('2d')
    const base=(pad+tall)*SCALE
    ctx.save()
    ctx.translate(w/2,base-pad*.05*SCALE)
    ctx.scale(1,pad*.62*SCALE/(w/2))
    const ground=ctx.createRadialGradient(0,0,0,0,0,w/2)
    ground.addColorStop(0,pool+'a8');ground.addColorStop(.62,pool+'52');ground.addColorStop(1,pool+'00')
    ctx.fillStyle=ground
    ctx.fillRect(-w/2,-w/2,w,w)
    ctx.restore()
    // Light gathers around the roofline and thins out on the way down, so the
    // trees, the people and the ground sit in the scene without an outline.
    const glow=layer(img,bounds,w,h,pad,pad*.42,2,bloom),g=glow.getContext('2d')
    g.globalAlpha=.5
    g.drawImage(layer(img,bounds,w,h,pad,pad*.1,1,rim),0,0)
    g.globalAlpha=1
    g.globalCompositeOperation='destination-in'
    const fall=g.createLinearGradient(0,pad*SCALE,0,base)
    fall.addColorStop(0,'#000');fall.addColorStop(.3,'#000d');fall.addColorStop(.68,'#0005');fall.addColorStop(1,'#0002')
    g.fillStyle=fall
    g.fillRect(0,0,w,h)
    ctx.globalAlpha=strength
    ctx.drawImage(glow,0,0)
    return c
  }
  function attach(node){
    const holder=document.createElement('div')
    holder.className='halo'
    holder.setAttribute('aria-hidden','true')
    node.prepend(holder)
    return holder
  }
  // The key covers everything that changes the picture.
  function show(holder,img,index){
    const {art,halo}=Look.current,bounds=art.bounds[index]
    const key=Look.environment+Look.theme+index
    if(holder.dataset.key===key)return
    if(!img.complete||!img.naturalWidth||img.getAttribute('src')!==art.large(index)){
      img.addEventListener('load',()=>{if(holder.parentNode.classList.contains('selected'))show(holder,img,index)},{once:true})
      return
    }
    const pad=reach(bounds),[height,roof,ground]=bounds
    Object.assign(holder.style,{
      left:-100*pad/1536+'%',width:100*(1+2*pad/1536)+'%',
      top:100*(roof-pad)/height+'%',height:100*(ground-roof+2*pad)/height+'%'
    })
    holder.dataset.key=key
    holder.replaceChildren(build(img,bounds,halo))
  }
  return {attach,show,share:index=>reach(Look.current.art.bounds[index])/1536}
})()
