// Wind in the trees. The picture of the selected building is drawn through a
// small shader that bends only the crowns: nothing at the foot of a trunk, most
// at the top. Walls, windows, signs and people have no weight and never move.
// Without WebGL 2 the plain picture simply stays in place.
const Sway=(()=>{
  // ['cone', centre, top, foot, half width] or ['crown', centre, middle, rx, ry, foot]
  const snowy=[
    [['cone',152,345,880,132],['cone',1445,445,835,74],['cone',1270,565,815,80]],
    [['cone',58,600,812,54],['cone',1469,570,806,58]],
    [['cone',275,560,932,122],['cone',100,798,916,46],['cone',1362,525,925,122],['cone',1232,752,924,62]],
    [['crown',107,795,82,78,892],['crown',378,788,76,82,870],['crown',1048,775,80,84,874],['cone',1246,585,892,86],['crown',1442,785,76,66,872]],
    [['crown',218,592,220,132,870],['crown',1392,605,138,114,862],['cone',1213,535,892,108],['cone',564,692,808,42],['cone',1056,712,808,42]],
    [['cone',195,30,785,178],['cone',1072,460,746,86],['crown',1486,705,46,54,760]]
  ]
  const green=[
    [['crown',165,560,176,200,890],['crown',1425,620,126,156,878]],
    [['cone',58,606,820,56],['cone',1470,586,808,58]],
    [['crown',298,669,205,152,960],['crown',1380,641,142,160,950]],
    [['crown',86,775,96,74,862],['crown',366,768,88,74,850],['crown',1068,772,92,74,858],['crown',1302,770,104,80,860]],
    [['crown',205,600,206,130,900],['crown',1384,622,158,136,900]],
    [['crown',330,250,410,205,840]]
  ]
  const vertex=`#version 300 es
    in vec2 at;out vec2 uv;
    void main(){uv=vec2(at.x,1.-at.y);gl_Position=vec4(at*2.-1.,0,1);}`
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D art,bend;uniform float time;uniform vec2 give;
    in vec2 uv;out vec4 color;
    void main(){
      float w=texture(bend,uv).r;
      if(w<.004){color=texture(art,uv,-.7);return;}
      float t=time-uv.x*1.5;
      float gust=.55*sin(t*1.1)+.3*sin(t*1.83+1.4)+.22*sin(t*.47-.6)+.3;
      float leaf=sin(t*4.3+uv.x*61.+uv.y*47.)*.5+sin(t*6.1-uv.x*83.+uv.y*29.)*.5;
      vec2 move=vec2(gust*give.x+leaf*give.y,leaf*give.y*.7+abs(gust)*give.x*.12);
      color=texture(art,uv-move*w,-.7);
    }`
  const canvas=document.createElement('canvas')
  canvas.className='sway'
  canvas.setAttribute('aria-hidden','true')
  let gl=null,places={},showing='',host=null,lost=false,tried=false
  function start(){
    tried=true
    gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true})
    if(!gl)return
    const program=gl.createProgram()
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source.trim());gl.compileShader(shader);gl.attachShader(program,shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl=null;return}
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW)
    const at=gl.getAttribLocation(program,'at')
    gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0)
    places={time:gl.getUniformLocation(program,'time'),give:gl.getUniformLocation(program,'give')}
    gl.uniform1i(gl.getUniformLocation(program,'art'),0)
    gl.uniform1i(gl.getUniformLocation(program,'bend'),1)
    for(const unit of [0,1]){
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
    }
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;hide()})
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;showing='';start()})
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  // How far each part of the picture may bend, from 0 to 1.
  function weights(trees,tall){
    const w=256,h=Math.round(w*tall/1536),data=new Uint8Array(w*h*4),unit=1536/w
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i+.5)*unit,y=(j+.5)*unit
      let most=0
      for(const [shape,cx,a,b,c,d] of trees){
        let inside,lift
        if(shape==='cone'){
          if(y>b||y<a-40)continue
          const half=Math.max(16,c*Math.min(1,(y-a)/(b-a)*1.12+.05))
          inside=ease((half*1.18+14-Math.abs(x-cx))/(half*.3+14));lift=(b-y)/(b-a)
        }else{
          if(y>d)continue
          const r=Math.hypot((x-cx)/b,(y-a)/c)
          inside=ease((1.22-r)/.3);lift=(d-y)/(d-a+c)
          // The trunk below the crown bends with it.
          if(y>a)inside=Math.max(inside,ease((b*.3-Math.abs(x-cx))/(b*.14)))
        }
        most=Math.max(most,inside*Math.min(1,Math.max(0,lift))**1.35)
      }
      data[(j*w+i)*4]=most*255
    }
    return {w,h,data}
  }
  function hide(){
    showing=''
    canvas.remove()
    host?.classList.remove('swaying')
    host=null
  }
  // Attach to the selected building once its full picture has arrived.
  function show(building,img,index,detail){
    if(lost)return
    if(!img.complete||!img.naturalWidth||img.getAttribute('src')!==Look.current.art.large(index)){hide();return}
    if(!tried)start()
    if(!gl)return
    const {art}=Look.current,snow=art.bounds===Look.footprint,tall=art.bounds[index][0]
    const w=Math.max(1,Math.min(1536,Math.round(building.clientWidth*Math.min(devicePixelRatio||1,2)*detail))),h=Math.max(1,Math.round(w*tall/1536))
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
    const src=img.getAttribute('src')
    if(showing!==src){
      gl.activeTexture(gl.TEXTURE0)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      // A page opened straight from a folder may not read its own pictures.
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)}catch{gl=null;hide();return}
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.activeTexture(gl.TEXTURE1)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      const map=weights((snow?snowy:green)[index],tall)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,map.w,map.h,0,gl.RGBA,gl.UNSIGNED_BYTE,map.data)
      // Snow makes branches heavy. Leaves flutter more than needles.
      gl.uniform2f(places.give,...(snow||index===1?[.0042,.0005]:[.0058,.0011]))
      showing=src
    }
    if(host!==building){
      host?.classList.remove('swaying')
      host=building
      img.after(canvas)
    }
  }
  function draw(time){
    if(!host||lost)return
    gl.uniform1f(places.time,time)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    host.classList.add('swaying')
  }
  return {show,draw,hide,get on(){return !!host}}
})()
