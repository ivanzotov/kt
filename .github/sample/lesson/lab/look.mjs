// Opens the file again, as another program would, and reads what the shop has kept.
import {DatabaseSync} from 'node:sqlite'

const db = new DatabaseSync('data/shop.db', {readOnly: true})
const orders = db.prepare('SELECT * FROM orders').all()

for (const order of orders) {
  console.log(`${order.id}: ${order.book}, ${order.total}`)
}
console.log(db.prepare('PRAGMA integrity_check').get())
db.close()
