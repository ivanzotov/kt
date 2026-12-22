/** Returns money to the card. Support starts it by hand. */
export class RefundService {
  constructor({orders, payments, stripe}) {
    Object.assign(this, {orders, payments, stripe})
  }

  async refund(orderId) {
    const order = await this.orders.findById(orderId)
    await this.stripe.giveBack(order.paymentId)
    await this.payments.markReturned(order.paymentId)
  }
}
