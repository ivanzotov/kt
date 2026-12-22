# Voice

How the texts of a document sound. Read it before writing, and give it to whoever reads the texts afterwards.

The reader is a new developer. They want to know what the module does. Write like good product documentation: neutral, plain and complete. Not like a talk, a story or an advertisement.

## Rules

1. **The subject is the module, the service, the user or the table.** Not "we", not a person with a name, not an empty "it".
2. **A program has no will and no feelings.** It does not know, believe, stay silent, make mistakes or ask. It stores, returns, checks, sends, shows.
3. **Full sentences.** One thought, a subject and a verb, 6 to 20 words. Not three fragments in a row.
4. **Name things.** Not "there", "everything needed", "the rest", but the table, the page, the field.
5. **The plain word of the trade.** "Unavailable", not "down". "Overwrites", not "wipes out". "Manually", not "by hands".
6. **A title says what the page shows**, so that it is clear in the contents, where nobody has read anything yet. No names, no riddles, no jokes, no "without which it will be hard".
7. **A made-up person appears only after an introduction** and only where the page follows the example. Everything else is about "the user", "the buyer", "the administrator".

## Bad and good

| Bad | Good |
|---|---|
| Ten minutes with the code for somebody who has never seen it | A short introduction for new developers |
| Anna opens the cart and sees at once where she is needed | The cart shows the items that need attention |
| Six words without which it gets hard | Glossary |
| The shop is silent about it | The shop does not show an error |
| Stripe went down, the cart does not care | The cart works while Stripe is unavailable |
| We take the prices from the warehouse | The service reads the prices from the warehouse database |
| Everything needed is already there | The order and its items are already in the database |
| The forgotten case quietly becomes `new` | A status that the method does not handle is shown as `new` |

The same in Russian:

| Плохо | Хорошо |
|---|---|
| Десять минут с кодом для того, кто его ещё не видел | Краткое введение для новых разработчиков |
| Анна открывает корзину и сразу видит, где нужна она | Корзина показывает товары, которые требуют внимания |
| Шесть слов, без которых дальше будет трудно | Словарь |
| Магазин об этом молчит | Магазин не показывает ошибку |
| Stripe упал, а корзине всё равно | Корзина работает, даже если Stripe недоступен |
| Цены берём со склада | Сервис читает цены из базы склада |
| Всё нужное уже лежит в базе | Заказ и его товары уже сохранены в базе |
| Забытый случай молча станет `new` | Статус, который метод не обрабатывает, показывается как `new` |

Also in Russian: a dash between two nouns ("Агент — это программа"), no participle chains, the usual order of words.

## Reading by somebody else

The writer does not hear their own mistakes. `kt.mjs read` puts every text into one list without the layout. Give the list and this page to a fresh agent, and nothing else: no code, no pages, no explanation. If you cannot start one, read the list yourself, aloud, one text at a time.

The task for the reader:

> Read each numbered text as a new developer. Answer with JSON: `"ok"` if it sounds like good documentation and is clear without the page around it, otherwise the new wording. Do not change facts, names in backticks, `{numbers}` or links. Follow the rules and the examples of voice.md. Do not be polite: most first drafts need work in at least one text out of five.

Then `kt.mjs read --answers <file.json>` puts the new wordings into the pages. Check that they are still true. A text that changes later comes back into the list.
