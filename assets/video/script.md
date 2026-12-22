# Script

SAMPLE: a made-up book shop. Replace all of it.

One `### N. Title` per scene. Plain spoken text, no lists. The text is also the subtitles.

## Narration

### 1. What this video is about
Anna opens a book shop and buys a novel. It takes her five seconds. In this video we follow those five seconds: first the idea, then the code, and then what happens when something breaks.

### 2. Who takes part
Anna presses the button, and the browser sends her order to our shop. The shop does not touch her card. It asks Stripe, the payment service, to charge it. When the money is there, the shop writes the order into PostgreSQL.

### 3. Step by step
Let's look at the same path in time. The browser calls the shop. The shop asks for the money and answers right away: the order is accepted. A moment later the payment is confirmed. The browser asks again, and now the order is paid.

### 4. The request
Here is the request itself. Anna sends one field, the book. The answer has an order number and the word paid. Right now it says false, and that is normal: the money is still on its way.

### 5. The method that pays an order
Now the code. First we lock the cart, so a second click has to wait. Then we look for an order that already exists. Only if there is none do we charge the card. This order of steps is why Anna never pays twice.

### 6. When the payment service is down
What if Stripe does not answer? The book is already set aside for Anna. The payment fails, and she sees an error. She presses the button again, and the work continues from the same place.

### 7. How good is this
So what do we think of this design? Paying again is safe, and that is good. But the shop checks the stock too late, so sometimes it says sorry after the click. And refunds are made by hand, so that one should change.

### 8. Check yourself
Now a question for you. Anna pressed the button twice. How many times will she pay? Think for a moment.

[pause 3]

### 9. The answer
Just once: the second click waited for the lock and then found the order.
