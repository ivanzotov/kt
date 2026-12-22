import {BookIsGone} from './Stock.js'
import {CardRefused, StripeSilent} from './StripeClient.js'

/** POST /orders is the button "Pay" in the cart. */
export const routes = (service) => ({
  'POST /orders': async ({cart, card}) => {
    try {
      const order = await service.pay(cart, card)
      return {status: 201, body: {order: order.id, book: order.book, paid: true}}
    } catch (error) {
      if (error instanceof CardRefused) return {status: 402}
      if (error instanceof BookIsGone) return {status: 410}
      if (error instanceof StripeSilent) return {status: 503}
      throw error
    }
  },
})
