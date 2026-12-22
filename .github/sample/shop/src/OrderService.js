import {WAIT_FOR_STRIPE_SECONDS} from './StripeClient.js'

/** Turns a cart into a paid order, exactly once. */
export class OrderService {
  constructor({carts, orders, payments, stock, stripe, letters}) {
    Object.assign(this, {carts, orders, payments, stock, stripe, letters})
  }

  async pay(cartId, card) {
    const cart = await this.carts.lockById(cartId)
    try {
      const paid = await this.orders.findByCart(cart.id)
      if (paid) return paid

      await this.stock.setAside(cart.book, cart.id)
      const payment = await this.stripe.charge(card, cart.total, WAIT_FOR_STRIPE_SECONDS)
      await this.payments.save(cart.id, payment)
      return await this.orders.save(cart, payment)
    } finally {
      this.carts.unlock(cartId)
    }
  }

  async sendReceipt(order) {
    await this.letters.send(order.email, `Your order ${order.id} is paid`)
  }
}
