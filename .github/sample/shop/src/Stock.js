export const KEEP_MINUTES = 15

export class BookIsGone extends Error {}

/** Keeps a book for one cart while its owner is paying. */
export class Stock {
  constructor(copies) {
    this.copies = new Map(copies)
    this.kept = new Map()
  }

  async setAside(book, cartId) {
    if (this.kept.has(cartId)) return
    const left = this.copies.get(book) ?? 0
    if (!left) throw new BookIsGone()
    this.copies.set(book, left - 1)
    this.kept.set(cartId, {book, since: Date.now()})
  }

  releaseOld(now) {
    for (const [cartId, {book, since}] of this.kept) {
      if (now - since < KEEP_MINUTES * 60_000) continue
      this.copies.set(book, this.copies.get(book) + 1)
      this.kept.delete(cartId)
    }
  }
}
