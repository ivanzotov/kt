// Links orders to buyers. Shows what the check refuses, and what happens in a program that has switched it off.
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const FILE = 'data/links.db'
fs.mkdirSync('data', {recursive: true})
fs.rmSync(FILE, {force: true})
const show = (name, x) => console.log(`${name} ${JSON.stringify(x)}`)

// Node switches the check on by itself. Without that the library starts with its own default.
const node = new DatabaseSync(':memory:')
show('node', node.prepare('PRAGMA foreign_keys').get())
const db = new DatabaseSync(FILE, {enableForeignKeyConstraints: false})
show('default', db.prepare('PRAGMA foreign_keys').get())
db.exec('PRAGMA foreign_keys = ON')
show('switched', db.prepare('PRAGMA foreign_keys').get())

db.exec(`CREATE TABLE buyers (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, book TEXT NOT NULL,
  buyer INTEGER NOT NULL REFERENCES buyers(id) ON DELETE RESTRICT);
CREATE TABLE letters (id INTEGER PRIMARY KEY,
  buyer INTEGER REFERENCES buyers(id) ON DELETE CASCADE)`)

const order = db.prepare('INSERT INTO orders (book, buyer) VALUES (?, ?)')
db.prepare('INSERT INTO buyers (id, name) VALUES (?, ?)').run(1, 'Vera')
order.run('The Long Road', 1)
try { order.run('The Long Road', 99) } catch (e) { show('new', {error: e.message}) }
try { db.exec('DELETE FROM buyers') } catch (e) { show('delete', {error: e.message}) }

// Another program has forgotten the setting.
const careless = new DatabaseSync(FILE, {enableForeignKeyConstraints: false})
careless.prepare('INSERT INTO orders (book, buyer) VALUES (?, ?)').run('Night Train', 99)
show('careless', careless.prepare('SELECT count(*) AS orders FROM orders').get())
careless.close()

show('broken', db.prepare('PRAGMA foreign_key_check').get())
db.close()
