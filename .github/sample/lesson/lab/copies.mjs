// Copies the shop while it is open: once as a plain file, once with the command that is made for it.
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

fs.mkdirSync('data', {recursive: true})
for (const f of fs.readdirSync('data')) if (/^(open|plain|copy)\.db/.test(f)) fs.rmSync(`data/${f}`)
const show = (name, x) => console.log(`${name} ${JSON.stringify(x)}`)
const count = (file) => {
  const db = new DatabaseSync(file)
  try {
    return db.prepare('SELECT count(*) AS orders FROM orders').get()
  } catch (e) {
    return {error: e.message}
  } finally {
    db.close()
  }
}

const db = new DatabaseSync('data/open.db')
db.exec('PRAGMA journal_mode = WAL')
db.exec('CREATE TABLE orders (id INTEGER PRIMARY KEY, book TEXT NOT NULL)')
db.exec("INSERT INTO orders (book) VALUES ('The Long Road')")
show('log', {empty: fs.statSync('data/open.db-wal').size === 0})

fs.copyFileSync('data/open.db', 'data/plain.db')
show('plain', count('data/plain.db'))

db.exec("VACUUM INTO 'data/copy.db'")
show('copy', count('data/copy.db'))

show('checkpoint', db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get())
show('log', {empty: fs.statSync('data/open.db-wal').size === 0})
db.close()
show('left', fs.readdirSync('data').filter((f) => f.startsWith('open')))
