/** What the buyer sees after the payment. */
export function showOrder(place, {order, book, paid}) {
  place.innerHTML = `<section class="order">
    <header><h1>Order ${order}</h1>${paid ? '<span class="paid">Paid</span>' : ''}</header>
    <dl><dt>Book</dt><dd>${book}</dd></dl>
    <button>Continue shopping</button>
  </section>`
}
