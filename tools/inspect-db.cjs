const path = require('path')
const os = require('os')
const Database = require('better-sqlite3')

const dbPath = path.join(os.homedir(), 'AppData', 'Roaming', 'phoenix-music-player', 'PhoenixData', 'lx.data.db')
const db = new Database(dbPath)
const tables = db.prepare("select name from sqlite_master where type='table'").all()
console.log('tables:', tables.map(t => t.name))
for (const t of tables) {
  const cols = db.prepare(`pragma table_info(${t.name})`).all()
  console.log(t.name, cols.map(c => c.name).join(','))
}
const main = db.prepare('select * from main limit 3').all().map(r => ({ ...r, value: String(r.value).slice(0, 80) }))
console.log('main rows:', main)
db.close()
