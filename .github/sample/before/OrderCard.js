/** What the buyer sees after the payment. */
export function showOrder(place, {order}) {
  place.innerHTML = `<section class="order">
    <header><h1>Thank you!</h1></header>
    <dl><dt>Your order</dt><dd>${order}</dd></dl>
    <button>Close</button>
  </section>`
}
