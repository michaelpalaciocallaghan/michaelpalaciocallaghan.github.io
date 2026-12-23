import {DatabaseSync} from 'node:sqlite'
import {counts} from '../worker/counts.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(fs.readFileSync(new URL('../drizzle/0000_ambitious_risque.sql',import.meta.url),'utf8'))
const db={
  prepare(sql){
    const stmt=sqlite.prepare(sql)
    return {
      bind(...v){this.args=v;return this},
      all(){return {success:true,results:stmt.all(...(this.args||[]))}}
    }
  },
  batch(stmts){
    sqlite.exec('BEGIN')
    try{
      const out=stmts.map(s=>s.all())
      sqlite.exec('COMMIT')
      return out
    }catch(e){sqlite.exec('ROLLBACK');throw e}
  }
}
const origin='https://michaelpalaciocallaghan.github.io'
const send=(body,method=body?'POST':'GET',site=origin)=>counts(new Request('https://portfolio.example/api/counts',{
  method,body:JSON.stringify(body),headers:{Origin:site}
}),db)
const totals=async()=> (await (await send()).json()).totals
assert.equal((await send(undefined,'OPTIONS')).status,204)
assert.equal((await send()).headers.get('access-control-allow-origin'),origin)
assert.equal((await send(undefined,'GET','https://outside.example')).status,403)
assert.equal((await send({kind:'bad',id:crypto.randomUUID()})).status,400)
assert.equal((await send({kind:'up',id:'abc'})).status,400)
const events=Object.keys(await totals()).map(kind=>({kind,id:crypto.randomUUID()}))
assert.equal(events.length,9)
const all=await Promise.all([...events,...events,...events].map(event=>send(event)))
assert(all.every(r=>r.status===200))
assert(Object.values(await totals()).every(n=>n===1))
await Promise.all(Array.from({length:50},()=>send({kind:'heart',id:crypto.randomUUID()})))
assert.equal((await totals()).heart,51)
assert.equal((await totals()).visit,1)
assert.equal((await totals()).up,1)
console.log('Passed all counters, repeated requests, simultaneous actions, reads, invalid events and origin checks')
