// The scrolling display and the grouped list use the same 52 entries.
;(() => {
  const root = document.documentElement
  const holiday = $('#holiday')
  function setHoliday(on) {
    root.classList.toggle('christmas',on)
    holiday.setAttribute('aria-pressed',String(on))
    holiday.title = on ? 'Turn off Christmas theme' : 'Turn on Christmas theme'
    document.dispatchEvent(new Event('seasonchange'))
  }
  holiday.onclick=()=>{
    const next=!root.classList.contains('christmas')
    setHoliday(next)
    try{localStorage.setItem('christmas',String(next))}catch{}
  }
  try{if(localStorage.getItem('christmas')==='false')setHoliday(false)}catch{}
  function tint() {
    $('meta[name="theme-color"]').content=root.classList.contains('night')?'#071634':'#d7eaff'
  }
  $('#mode').addEventListener('click',tint)

  const categories=[
    ['Languages','M8 6 2 12l6 6m8-12 6 6-6 6M14 3l-4 18',
      ['C#','Java','Core Java','JavaScript','TypeScript','Python','SQL']],
    ['Frameworks & runtimes','m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10',
      ['.NET','.NET Core','.NET Framework','ASP.NET','ASP.NET MVC','JVM','Java EE','Spring Boot','Spring MVC','Node.js','FastAPI','Django']],
    ['Front end','M3 4h18v16H3zM3 9h18M7 6.5h.01M10 6.5h.01M7 13l2 2-2 2m5 0h4',
      ['React','Angular','Vue.js','Razor','Blazor']],
    ['Data & messaging','M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
      ['SQL Server','MS SQL','Oracle','Cosmos DB','Dynamo DB','Entity Framework','Entity Framework Core','Hibernate','Apache Kafka']],
    ['Cloud & delivery','M6 18a4 4 0 0 1-1-8 7 7 0 0 1 13.7-1A4.6 4.6 0 0 1 18 18ZM9 14l3-3 3 3m-3-3v9',
      ['AWS','S3','Azure','Azure DevOps','Azure AI','Jenkins','Docker','Kubernetes','CI/CD','Ansible']],
    ['Architecture & testing','M9 3h6v5H9zM3 16h6v5H3zm12 0h6v5h-6zM12 8v4M6 16v-4h12v4',
      ['REST API','Microservices','DDD','TDD']],
    ['Collaboration','M3 5h18v14H3zM9 5v14m6-14v14M6 9v4m6-4v2m6-2v6',
      ['Jira','Confluence','Agile','Scrum','Kanban']]
  ]
  const svg='http://www.w3.org/2000/svg'
  const catalog=$('#catalog'), ribbons=$('#ribbons'), expand=$('#expand')
  const badges=new Map()
  categories.forEach(([title,path,names],index)=>{
    const section=make('section','',catalog)
    make('h3',title,section)
    const group=make('ul','',section,'badge-set')
    for (const name of names) {
      const badge=make('li',name,group,'tech tone-'+index)
      const mark=document.createElementNS(svg,'svg')
      mark.setAttribute('viewBox','0 0 24 24')
      mark.setAttribute('aria-hidden','true')
      const d=document.createElementNS(svg,'path')
      d.setAttribute('d',path)
      mark.append(d)
      badge.prepend(mark)
      badges.set(name,badge)
    }
  })
  $('#skill-count').textContent=badges.size+' skills'
  const order=['C#','.NET','React','TypeScript','Spring Boot','Python','SQL Server','Azure','Java','Docker','AWS','Kubernetes']
  const skills=[...order.filter(s=>badges.has(s)),...Array.from(badges.keys()).filter(s=>!order.includes(s))]
  for(let n=0;n<2;n++){
    const lane=make('div','',ribbons,'lane')
    const track=make('div','',lane,'track')
    const list=make('ul','',track,'badge-set')
    const items=skills.filter((_,k)=>k%2===n)
    if(n)items.reverse()
    for(const name of items)list.append(badges.get(name).cloneNode(true))
    const clone=list.cloneNode(true)
    clone.setAttribute('aria-hidden','true')
    track.append(clone)
  }
  function showAll(open) {
    catalog.hidden=!open
    ribbons.hidden=open
    expand.textContent=open?'Show two rows':'Show all'
    expand.setAttribute('aria-expanded',String(open))
    $('#skills').scrollTop=0
  }
  expand.onclick=()=>showAll(catalog.hidden)
  $('#skills').addEventListener('close',()=>showAll(false))
})()
