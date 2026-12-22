export const WAIT_FOR_STRIPE_SECONDS = 10

export class CardRefused extends Error {}
export class StripeSilent extends Error {}

/** The only place that knows how to talk to Stripe. */
export class StripeClient {
  constructor(http) {
    this.http = http
  }

  async charge(card, total, seconds) {
    const answer = await this.http.post('/v1/charges', {card, amount: total}, seconds).catch(() => null)
    if (!answer) throw new StripeSilent()
    if (answer.status === 402) throw new CardRefused()
    return {id: answer.id, amount: total}
  }

  async giveBack(paymentId) {
    return this.http.post('/v1/refunds', {charge: paymentId}, WAIT_FOR_STRIPE_SECONDS)
  }
}
