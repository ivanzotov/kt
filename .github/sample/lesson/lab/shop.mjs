// The book shop keeps its orders in one SQLite file. Prints the data at every step.
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const FILE = 'data/shop.db'
fs.rmSync('data', {recursive: true, force: true})
fs.mkdirSync('data')
const show = (name, x) => console.log(`${name} ${JSON.stringify(x)}`)

const db = new DatabaseSync(FILE)
db.exec('PRAGMA journal_mode = WAL')
db.exec('CREATE TABLE orders (id INTEGER PRIMARY KEY, book TEXT NOT NULL, total INTEGER)')
show('empty', db.prepare('SELECT count(*) AS orders FROM orders').get())

db.exec('BEGIN IMMEDIATE')
db.prepare('INSERT INTO orders (book, total) VALUES (?, ?)').run('The Long Road', 12)
show('inside', db.prepare('SELECT id, book, total FROM orders').get())

// A second program wants to write while the first one has not finished.
const other = new DatabaseSync(FILE, {timeout: 100})
show('outside', other.prepare('SELECT count(*) AS orders FROM orders').get())
try { other.exec('BEGIN IMMEDIATE') } catch (e) { show('second', {error: e.message}) }

db.exec('COMMIT')
show('after', other.prepare('SELECT count(*) AS orders FROM orders').get())
other.close()
db.close()
