// One payment of the sample shop from the request to the answer, with the data of every step: trace.mjs <shop>
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const load = (f) => import(pathToFileURL(path.join(path.resolve(process.argv[2]), 'src', f)))
const [{OrderService}, {routes}, {Stock}, {StripeClient}] = await Promise.all(['OrderService.js', 'routes.js', 'Stock.js', 'StripeClient.js'].map(load))
const say = (what, data) => console.log(`${what} ${JSON.stringify(data)}`)
const carts = {lockById: async (id) => { say('locked:', {cart: id}); return {id, book: 'The Long Road', total: 12} }, unlock: (id) => say('unlocked:', {cart: id})}
const stock = new Stock([['The Long Road', 1]])
const post = async (url, body, seconds) => { say('kept:', {cart: 77, book: stock.kept.get(77)?.book}); say(`to Stripe, ${url}, waits ${seconds} seconds:`, body); const answer = {id: 'ch_1'}; say('from Stripe:', answer); return answer }
const payments = {save: async (cart, payment) => say('payment saved:', {cart, ...payment})}
const orders = {findByCart: async () => undefined, save: async (cart, payment) => { const order = {id: 1042, cart: cart.id, book: cart.book, paymentId: payment.id}; say('order saved:', order); return order }}
const request = {cart: 77, card: 'card'}
say('POST /orders:', request)
const {status, body} = await routes(new OrderService({carts, stock, payments, orders, stripe: new StripeClient({post})}))['POST /orders'](request)
say(`answer ${status}:`, body)
