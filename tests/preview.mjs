// Local preview: npm run preview. The page talks to an in-memory copy of the
// counter worker, so reloading it never adds to the live visit totals.
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {counts} from '../worker/counts.js'
import {memoryDb} from './memory-db.mjs'
const root=fileURLToPath(new URL('../dist/',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.webp':'image/webp','.woff':'font/woff','.pdf':'application/pdf','.txt':'text/plain'}
export function preview(port=4173){
  const db=memoryDb()
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://'+req.headers.host)
    if(url.pathname==='/api/counts'){
      const chunks=[]
      for await(const c of req)chunks.push(c)
      const body=chunks.length?Buffer.concat(chunks):undefined
      const reply=await counts(new Request(url,{method:req.method,body,headers:req.headers.origin?{origin:req.headers.origin}:{}}),db)
      res.writeHead(reply.status,Object.fromEntries(reply.headers))
      return res.end(await reply.text())
    }
    const file=path.join(root,decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
    try{
      if(!file.startsWith(root))throw Error('Outside dist')
      let data=await fs.readFile(file)
      if(file.endsWith('index.html'))data=String(data).replace(/data-counts="[^"]*"/,'data-counts="/api/counts"')
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
      res.end(data)
    }catch{res.writeHead(404);res.end('Not found')}
  })
  return new Promise(done=>server.listen(port,'127.0.0.1',()=>done(server)))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const server=await preview(Number(process.env.PORT)||4173)
  console.log('Preview: http://127.0.0.1:'+server.address().port)
}
