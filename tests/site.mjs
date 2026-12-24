// Static checks for the published folder: script syntax, missing files, broken
// icon references, duplicate ids, and a complete definition for all six looks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import {fileURLToPath} from 'node:url'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const read=f=>fs.readFileSync(path.join(dist,f),'utf8')
const exists=f=>assert(fs.statSync(path.join(dist,f.split('?')[0]),{throwIfNoEntry:false})?.size>0,'Missing file: '+f)
const html=read('index.html')
const local=[...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m=>m[1]).filter(u=>!/^(https?|mailto|tel):/.test(u))
local.forEach(exists)
const scripts=local.filter(u=>u.includes('.js')).map(u=>u.split('?')[0]),styles=local.filter(u=>u.includes('.css')).map(u=>u.split('?')[0])
const code=scripts.map(f=>{const text=read(f);new vm.Script(text,{filename:f});return text}).join('\n')
for(const f of styles){
  const css=read(f)
  assert.equal(css.split('{').length,css.split('}').length,'Unbalanced braces in '+f)
  for(const [,url] of css.matchAll(/url\(["']?([^"')]+)/g))exists(url)
}
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,ids.length,'Duplicate id')
for(const [,id] of html.matchAll(/<use href="#([^"]+)"/g))assert(ids.includes(id),'Unknown icon: '+id)
for(const [,id] of code.matchAll(/(?:icon|glyph)\('([a-z]+)'\)/g))assert(ids.includes(id),'Unknown icon: '+id)
// environment.js runs before anything else, so a tiny page is enough to load it.
const list={toggle(){}},page={
  documentElement:{classList:list},head:{append(){}},createElement:()=>({}),dispatchEvent(){},querySelector:()=>({})
}
const looks=vm.runInNewContext(read('environment.js')+';Look',{document:page,localStorage:{getItem:()=>null,setItem(){}},Event:class{}})
assert.deepEqual(Object.keys(looks.environments),['normal','christmas','newyear'])
for(const [name,environment] of Object.entries(looks.environments)){
  assert(ids.includes(environment.icon))
  for(const theme of ['light','dark']){
    const {art,halo,bar}=environment[theme]
    assert(bar&&halo.rim.length&&halo.bloom.length&&halo.pool&&halo.strength,name+' '+theme)
    assert.equal(art.bounds.length,6)
    for(let i=0;i<6;i++){exists(art.large(i));exists(art.thumb(i))}
    if(name==='newyear')assert(environment[theme].sparks.length>2)
  }
}
console.log('Passed script syntax, '+local.length+' page links, stylesheets, icons and artwork for all six looks')
