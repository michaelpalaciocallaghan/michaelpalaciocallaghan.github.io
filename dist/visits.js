// One page load = one view. No requests on carousel, theme or dialog changes.
;(() => {
  const field=document.querySelector('.visits')
  const label=field.querySelector('span')
  const key='mp.browserViews'
  const format=new Intl.NumberFormat('en-US')
  function display(n,local){
    const count=format.format(n)
    const unit=n===1?'visit':'visits'
    label.textContent=count+(local?' local '+unit:' '+unit)
    field.title=local?'Page loads in this browser only':'Page loads on this site since the counter was installed'
    field.setAttribute('aria-label',label.textContent+'. '+field.title)
  }
  async function countView(){
    let local=0
    try {
      const previous=Number(localStorage.getItem(key))
      const next=Number.isSafeInteger(previous)&&previous>0?previous+1:1
      localStorage.setItem(key,String(next))
      local=next
    } catch {}
    // Keep offline checks and private previews separate from public traffic.
    const host=location.hostname
    if(location.protocol==='https:' && !host.endsWith('.chatgpt.site') &&
       !['localhost','127.0.0.1','[::1]'].includes(host)){
      const request=new AbortController()
      const timeout=setTimeout(()=>request.abort(),4500)
      try {
        const url='https://counterapi.com/api/'+encodeURIComponent(host)+'/view/mp-portfolio'
        const res=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:request.signal})
        if(res.ok){
          const {value}=await res.json()
          if(Number.isSafeInteger(value)&&value>0){display(value,false);return}
        }
      } catch {} finally {clearTimeout(timeout)}
    }
    if(local)display(local,true)
    else label.textContent='Visits unavailable'
  }
  if(document.prerendering)document.addEventListener('prerenderingchange',countView,{once:true})
  else countView()
})()
