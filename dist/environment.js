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
  const winterNight={large:i=>'winter/night/'+i+'.webp',thumb:i=>'winter/night/thumbs/'+i+'.webp',bounds:snowy}
  // The same snow without Santa, wreaths and garlands. See tools/bake-winter.py.
  const eve=time=>({large:i=>'newyear/'+time+'/'+i+'.webp',thumb:i=>'newyear/'+time+'/thumbs/'+i+'.webp',bounds:snowy})
  // halo: a crisp rim, a wide bloom (left to right), and the pool on the ground.
  const environments={
    normal:{
      label:'Normal',icon:'building',
      light:{art:daylight,bar:'#d7eaff',halo:{rim:['#ffffff'],bloom:['#6f7f96','#8c9ab0','#6f7f96'],pool:'#4c5a34',strength:.62}},
      dark:{art:evening,bar:'#0b1626',halo:{rim:['#e6eefb'],bloom:['#7fa5da','#b9cdea','#7fa5da'],pool:'#7da3d8',strength:.74}}
    },
    christmas:{
      label:'Christmas',icon:'tree',
      light:{art:winter,bar:'#d7e6f8',halo:{rim:['#ffffff'],bloom:['#d6434f','#fff6ea','#23946a'],pool:'#6d86a8',strength:.82}},
      dark:{art:winterNight,bar:'#071634',halo:{rim:['#ffe7bd'],bloom:['#e65f4c','#ffc06a','#58b487'],pool:'#b97a3a',strength:.8}}
    },
    newyear:{
      label:'New Year',icon:'firework',
      light:{art:eve('day'),bar:'#a9c3ec',halo:{rim:['#fffdf6'],bloom:['#e0a83c','#fff4dc','#e0a83c'],pool:'#8a86b4',strength:.8},
        sparks:['#ffe9a6','#ffffff','#e8175d','#6d28d9','#ff7a00','#0b5fc4']},
      dark:{art:eve('night'),bar:'#04081c',halo:{rim:['#ffeabf'],bloom:['#dda43a','#f8e6bd','#dda43a'],pool:'#a9855f',strength:.72},
        sparks:['#ffc65c','#f4f6ff','#ff5f7e','#6fb4ff','#c58bff','#5fe3b4']}
    }
  }
  const root=document.documentElement
  const read=(key,store='localStorage')=>{try{return window[store].getItem(key)}catch{return null}}
  const save=(key,value,store='localStorage')=>{try{window[store].setItem(key,value)}catch{}}
  // The calendar picks the environment, using the visitor's own date:
  // Christmas from 22 to 26 December, New Year from 27 December to 15 January.
  function season(date=new Date()){
    const day=(date.getMonth()+1)*100+date.getDate()
    return day>=1222&&day<=1226?'christmas':day>=1227||day<=115?'newyear':'normal'
  }
  // A visitor can try another one. That choice lasts for this browser tab, and
  // ends early if the calendar moves on. The next visit follows the date again.
  function chosen(){
    const [id,during]=(read('effect','sessionStorage')||'').split('@')
    return Object.hasOwn(environments,id)&&during===season()?id:null
  }
  let environment=chosen()||season()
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
    season,
    get chosen(){return chosen()},
    choose(env){save('effect',env+'@'+season(),'sessionStorage')},
    set(env,mode){
      if(env===environment&&mode===theme)return
      environment=env;theme=mode
      save('theme',mode)
      paint()
      document.dispatchEvent(new Event('lookchange'))
    }
  }
})()
