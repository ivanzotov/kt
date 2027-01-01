// Looks for the orders of one buyer, before and after an index. Prints how the library finds them.
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const FILE = 'data/search.db'
fs.mkdirSync('data', {recursive: true})
fs.rmSync(FILE, {force: true})
const db = new DatabaseSync(FILE)
db.exec('CREATE TABLE orders (id INTEGER PRIMARY KEY, buyer TEXT, day TEXT, total INTEGER)')

db.exec('BEGIN')
const add = db.prepare('INSERT INTO orders (buyer, day, total) VALUES (?, ?, ?)')
for (let i = 0; i < 20000; i++) add.run(`buyer${i % 500}`, `2026-01-${10 + i % 20}`, i % 40)
db.exec('COMMIT')

const plan = (name, sql) => {
  const step = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).get()
  console.log(`${name}: ${step.detail}`)
}
const QUERY = "SELECT * FROM orders WHERE buyer = 'buyer7'"

plan('before', QUERY)
db.exec('CREATE INDEX orders_buyer ON orders (buyer, day)')
plan('after', QUERY)
plan('both', `${QUERY} AND day = '2026-01-17'`)
plan('day', "SELECT * FROM orders WHERE day = '2026-01-17'")
plan('hidden', "SELECT * FROM orders WHERE lower(buyer) = 'buyer7'")
plan('covered', "SELECT day FROM orders WHERE buyer = 'buyer7'")
plan('key', 'SELECT * FROM orders WHERE id = 7')
db.close()
