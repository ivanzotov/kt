// How often is the card charged? charges.mjs <shop> <servers>: two clicks at the same moment, spread over the servers.
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const [shop, servers] = [path.resolve(process.argv[2]), Number(process.argv[3])]
const load = (f) => import(pathToFileURL(path.join(shop, 'src', f)))
const [{carts, orders}, {OrderService}, {Stock}, {StripeClient}] = await Promise.all(['memory.js', 'OrderService.js', 'Stock.js', 'StripeClient.js'].map(load))
let charged = 0
const table = orders(), stock = new Stock([['Night Train', 3]]), stripe = new StripeClient({post: async () => ({id: `ch_${++charged}`})})
const all = Array.from({length: servers}, () => new OrderService({carts: carts([{id: 77, book: {title: 'Night Train', author: 'Ida Holm'}, total: 18.5}]), orders: table, stock, stripe}))
await Promise.all([0, 1].map((click) => all[click % servers].pay(77, 'card')))
console.log(`${servers} server(s), two clicks: the card is charged ${charged} time(s), ${table.all.length} order(s)`)
