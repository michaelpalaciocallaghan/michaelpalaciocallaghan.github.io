// Accept a single named increment per action. Never accept a client total.
const kinds=['visit','up','down','heart','star','smile','fire','cheer','rocket']
const external=new Set([
  'https://michaelpalaciocallaghan.github.io',
  'https://alex-orbit-folio-8d754.esteemedreed8.chatgpt.site',
  'http://localhost:4173','http://127.0.0.1:4173'
])
const snapshot='SELECT kind, total FROM portfolio_totals'
const increase=`INSERT INTO portfolio_totals (kind,total)
  SELECT ?,1 WHERE NOT EXISTS(SELECT 1 FROM portfolio_receipts WHERE id=?)
  ON CONFLICT(kind) DO UPDATE SET total=total+1`
const record='INSERT OR IGNORE INTO portfolio_receipts (id,created) VALUES (?,?)'
const prune=`DELETE FROM portfolio_receipts WHERE id IN (
  SELECT id FROM portfolio_receipts WHERE created < ? ORDER BY created LIMIT 256)`

export async function counts(request,db){
  const origin=request.headers.get('origin')
  const headers=new Headers({'Cache-Control':'no-store, max-age=0','Vary':'Origin',
    'X-Content-Type-Options':'nosniff'})
  const send=(body,status=200)=>Response.json(body,{status,headers})
  if(origin){
    if(origin!==new URL(request.url).origin&&!external.has(origin))return send({error:'Origin not allowed'},403)
    headers.set('Access-Control-Allow-Origin',origin)
    headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers','Content-Type')
    headers.set('Access-Control-Max-Age','3600')
  }
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(!db)return send({error:'Database unavailable'},503)
  let rows
  try{
    if(request.method==='GET'){
      rows=await db.prepare(snapshot).all()
    }else if(request.method==='POST'){
      if(Number(request.headers.get('content-length'))>300)return send({error:'Request too large'},413)
      const event=await request.json().catch(()=>null)
      if(!event||!kinds.includes(event.kind)||typeof event.id!=='string'||
         !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(event.id)){
        return send({error:'Invalid event'},400)
      }
      const now=Math.floor(Date.now()/1000)
      // D1 batches are transactional. Retransmitting the same ID never adds
      // another vote within the retry window, even under simultaneous requests.
      const statements=[
        db.prepare(increase).bind(event.kind,event.id),
        db.prepare(record).bind(event.id,now)
      ]
      if(event.id[0]==='0')statements.push(db.prepare(prune).bind(now-86400))
      statements.push(db.prepare(snapshot))
      const batch=await db.batch(statements)
      rows=batch[batch.length-1]
    }else return send({error:'Method not allowed'},405)
    if(!rows?.success||!Array.isArray(rows.results))throw new Error('Missing totals')
    const totals=Object.fromEntries(kinds.map(key=>[key,0]))
    for(const {kind,total} of rows.results)if(kinds.includes(kind))totals[kind]=total
    return send({totals})
  }catch{
    return send({error:'Could not access totals'},503)
  }
}
