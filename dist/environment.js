// The one place that describes the six looks: three environments, each in a
// light and a dark theme. Colours for the page itself are tokens in theme.css.
// This file runs before first paint so a saved look never flashes.
const Look=(()=>{
  // [canvas height, roof, ground] of the visible artwork, in 1536 px units.
  const regular=[[1024,146,962],[1024,155,916],[1024,16,972],[1024,83,942],[1024,102,944],[1024,59,915]]
  const snowy=[[992,100,952],[1015,139,926],[1024,9,1012],[1024,70,996],[1024,82,980],[1024,30,973]]
  const daylight={large:i=>'campus'+i+'.webp',thumb:i=>'thumbs/'+i+'.webp',bounds:regular}
  const evening={large:i=>'night/'+i+'.webp',thumb:i=>'night/thumbs/'+i+'.webp',bounds:regular}
  const winter={large:i=>'winter/'+i+'.webp',thumb:i=>'winter/thumbs/'+i+'.webp',bounds:snowy}
  // halo: a crisp rim, a wide bloom (left to right), and the pool on the ground.
  const environments={
    normal:{
      label:'Normal',icon:'building',
      light:{art:daylight,bar:'#d7eaff',halo:{rim:['#ffffff'],bloom:['#6f7f96','#8c9ab0','#6f7f96'],pool:'#40516b',strength:.8}},
      dark:{art:evening,bar:'#0b1626',halo:{rim:['#e6eefb'],bloom:['#7fa5da','#b9cdea','#7fa5da'],pool:'#7da3d8',strength:.74}}
    },
    christmas:{
      label:'Christmas',icon:'tree',
      light:{art:winter,bar:'#d7e6f8',halo:{rim:['#ffffff'],bloom:['#d6434f','#fff6ea','#23946a'],pool:'#6d86a8',strength:.82}},
      dark:{art:winter,bar:'#071634',halo:{rim:['#ffe7bd'],bloom:['#e65f4c','#ffc06a','#58b487'],pool:'#b97a3a',strength:.8}}
    },
    newyear:{
      label:'New Year',icon:'sparkles',
      light:{art:daylight,bar:'#b4c6e4',halo:{rim:['#fff9e8'],bloom:['#c08a24','#aeb4c0','#c08a24'],pool:'#a9803a',strength:.86},
        sparks:['#a86f0c','#8d5a12','#b0475f','#5f6f8f','#c08a24']},
      dark:{art:evening,bar:'#060a18',halo:{rim:['#fff1c9'],bloom:['#dda43a','#f8e6bd','#dda43a'],pool:'#e2b25a',strength:.84},
        sparks:['#ffcb61','#ffe7b8','#dfe8ff','#ff9f8c','#93bcff']}
    }
  }
  const root=document.documentElement
  const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
  const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
  // Visitors who switched Christmas off in an earlier version keep that choice.
  let environment=read('environment')||(read('christmas')==='false'?'normal':'christmas')
  if(!Object.hasOwn(environments,environment))environment='christmas'
  let theme=read('theme')==='dark'?'dark':'light'
  function paint(){
    root.classList.toggle('christmas',environment==='christmas')
    root.classList.toggle('newyear',environment==='newyear')
    root.classList.toggle('night',theme==='dark')
    document.querySelector('meta[name="theme-color"]').content=environments[environment][theme].bar
  }
  paint()
  const hero=document.createElement('link')
  Object.assign(hero,{rel:'preload',as:'image',href:environments[environment][theme].art.large(0)})
  document.head.append(hero)
  return {
    environments,
    get environment(){return environment},
    get theme(){return theme},
    get current(){return environments[environment][theme]},
    get festive(){return environment!=='normal'},
    at:(env,mode)=>environments[env][mode],
    // Every look gives a building the same footprint on the page.
    footprint:snowy,
    set(env,mode){
      if(env===environment&&mode===theme)return
      environment=env;theme=mode
      save('environment',env);save('theme',mode)
      paint()
      document.dispatchEvent(new Event('lookchange'))
    }
  }
})()
