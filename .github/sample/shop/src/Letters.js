/** Sends the receipt. A failed letter never cancels an order. */
export class Letters {
  constructor(mail, log) {
    Object.assign(this, {mail, log})
  }

  async send(address, text) {
    await this.mail(address, text).catch((error) => this.log.push({address, error: error.message}))
  }
}
