// What happens to two clicks at the same moment, with the data of every step: clicks.mjs <shop>
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const shop = path.resolve(process.argv[2]), load = (f) => import(pathToFileURL(path.join(shop, 'src', f)))
const [{carts, orders}, {OrderService}, {routes}, {Stock}, {StripeClient}] = await Promise.all(['memory.js', 'OrderService.js', 'routes.js', 'Stock.js', 'StripeClient.js'].map(load))
const say = (what, data) => console.log(`${what} ${JSON.stringify(data)}`)
let charged = 0
const table = orders(), save = table.save.bind(table), stock = new Stock([['Night Train', 3]])
table.save = (cart, payment) => { const order = save(cart, payment); say('order saved:', {order: order.id, cart: order.cart, payment: order.payment}); return order }
const post = async (url, body) => { say('to Stripe:', body); const answer = {id: `ch_${++charged}`}; await new Promise((r) => setTimeout(r, 20)); say('from Stripe:', answer); return answer }
const service = new OrderService({carts: carts([{id: 77, book: {title: 'Night Train', author: 'Ida Holm'}, total: 18.5}]), orders: table, stock, stripe: new StripeClient({post})})
const click = async (n) => { const request = {cart: 77, card: 'card'}; say(`click ${n}, POST /orders:`, request); const {status, body} = await routes(service)['POST /orders'](request); say(`click ${n}, answer ${status}:`, body) }
await Promise.all([click(1), click(2)])
say('in the end:', {payments: charged, orders: table.all.length, copies_left: stock.copies.get('Night Train')})
