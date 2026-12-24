// The D1 calls the counter worker uses, backed by a throwaway SQLite database.
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function memoryDb(){
  const sqlite=new DatabaseSync(':memory:')
  sqlite.exec(fs.readFileSync(new URL('../drizzle/0000_ambitious_risque.sql',import.meta.url),'utf8'))
  return {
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
}
