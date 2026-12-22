// Runs the sample shop with one book in memory: serve_shop.mjs <shop> <port>. Only for the pictures of the sample.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const shop = path.resolve(process.argv[2]), load = (f) => import(pathToFileURL(path.join(shop, 'src', f)))
const [{OrderService}, {routes}, {Stock}, {StripeClient}] = await Promise.all(['OrderService.js', 'routes.js', 'Stock.js', 'StripeClient.js'].map(load))
const service = new OrderService({
  carts: {lockById: async (id) => ({id, book: 'The Long Road', total: 12}), unlock() {}}, stock: new Stock([['The Long Road', 9]]),
  stripe: new StripeClient({post: async () => ({id: 'ch_1'})}), payments: {save: async () => {}},
  orders: {findByCart: async () => null, save: async (cart, payment) => ({id: 1042, book: cart.book, paymentId: payment.id})},
})
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css'}
http.createServer(async (ask, answer) => {
  if (ask.method === 'POST') {
    let body = ''
    for await (const part of ask) body += part
    const got = await routes(service)[`POST ${ask.url}`](JSON.parse(body))
    return answer.writeHead(got.status, {'content-type': 'application/json'}).end(JSON.stringify(got.body))
  }
  const file = path.join(shop, 'web', ask.url === '/' ? 'index.html' : path.basename(ask.url))
  if (!fs.existsSync(file)) return answer.writeHead(404).end()
  answer.writeHead(200, {'content-type': types[path.extname(file)] ?? 'text/plain'}).end(fs.readFileSync(file))
}).listen(Number(process.argv[3]), '127.0.0.1')
