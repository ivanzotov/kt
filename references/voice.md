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
8. **Nothing is used before it is explained.** The reader knows only the pages before this one. A name, an abbreviation or a special word gets a few words in the same sentence, at its first place.
9. **Say how things are connected.** "Because", "so that", "only then": two facts side by side leave the reader guessing. One or two full sentences are better than three short remarks.
10. **Every page can be opened alone.** Say who starts it, what they send or do, to whom and when, and where the result is kept. A request has a sender and a receiver, a name is the name of something, a row stands in a table of a named database, a button is on a named page. The writer sees all of that while writing, the reader does not.
11. **Clear comes before short.** A sentence more that tells where the reader is costs five seconds. A sentence that is missing costs the whole page. Take away a fact, never the surroundings.
12. **A problem is called a problem.** A text about a limit, a failure or a gap says whether it is a mistake of today or a decision. A neutral description leaves the reader guessing.

## Bad and good

| Bad | Good |
|---|---|
| Ten minutes with the code for somebody who has never seen it | A short introduction for new developers |
| Anna opens the cart and sees at once where she is needed | The cart shows the items that need attention |
| Six words without which it gets hard | Glossary |
| The shop is silent about it | The shop does not show an error |
| Kong checks the token (and nobody has said what Kong is) | Kong, the gateway in front of the API, checks the token |
| A request with a number passes the checks | The payment service checks the number of the cart before it charges the card |
| The request is checked and a row is saved | The page of the cart sends the number of the cart to the payment service. The service checks it and saves a row in `payments`, a table of its own database. One row is one payment |
| Row in `payments` (title of a piece of data) | A row of the table `payments`. The payment service writes one for every cart that is paid |
| Stripe went down, the cart does not care | The cart works while Stripe is unavailable |
| We take the prices from the warehouse | The service reads the prices from the warehouse database |
| Everything needed is already there | The order and its items are already in the database |
| A restart deletes all orders (and nothing else is said) | Current problem: a restart deletes all orders. Or: Intended: orders are kept in memory, because the shop is a demonstration |
| The forgotten case quietly becomes `new` | A status that the method does not handle is shown as `new` |

The same in Russian:

| Плохо | Хорошо |
|---|---|
| Десять минут с кодом для того, кто его ещё не видел | Краткое введение для новых разработчиков |
| Анна открывает корзину и сразу видит, где нужна она | Корзина показывает товары, которые требуют внимания |
| Шесть слов, без которых дальше будет трудно | Словарь |
| Магазин об этом молчит | Магазин не показывает ошибку |
| Kong проверяет токен (а что такое Kong, нигде не сказано) | Kong, шлюз перед API, проверяет токен |
| Запрос с номером проходит проверки | Сервис оплаты проверяет номер корзины до того, как спишет деньги |
| Запрос проверяется, и появляется строка | Страница корзины отправляет сервису оплаты номер корзины. Сервис проверяет его и сохраняет строку в `payments`, таблице своей базы. Одна строка — одна оплата |
| Строка в `payments` (подпись у данных) | Строка таблицы `payments`. Сервис оплаты пишет её для каждой оплаченной корзины |
| Stripe упал, а корзине всё равно | Корзина работает, даже если Stripe недоступен |
| Цены берём со склада | Сервис читает цены из базы склада |
| Всё нужное уже лежит в базе | Заказ и его товары уже сохранены в базе |
| Перезапуск удаляет все заказы (и больше ничего) | Текущая проблема: перезапуск удаляет все заказы. Или: так задумано, заказы хранятся в памяти, потому что магазин учебный |
| Забытый случай молча станет `new` | Статус, который метод не обрабатывает, показывается как `new` |

Also in Russian: a dash between two nouns ("Агент — это программа"), no participle chains, the usual order of words.

## Reading by somebody else

The writer does not hear their own mistakes. The command `read` puts every text into one list without the layout. Give the list and this page to a fresh agent, and nothing else: no code, no pages, no explanation. If you cannot start one, read the list yourself, aloud, one text at a time.

The task for the reader:

> Read each numbered text as a new developer. Answer with JSON: `"ok"` if it sounds like good documentation and is clear without the page around it, otherwise the new wording. If it describes something bad and neither the text nor the mark before it says whether that is a problem or meant this way, answer `"?"`. Do not change facts, names in backticks, `{numbers}` or links. Follow the rules and the examples of voice.md. Do not make a text shorter by taking out who does something, for whom, when or where it is kept: if that is missing, answer with a wording that asks for it, or `"?"`. Do not be polite: most first drafts need work in at least one text out of five.

Then `read --answers <file.json>` puts the new wordings into the pages. Before that, look through them. **You decide**: put `"ok"` back where a proposal changes a fact, is only a matter of taste, or is no better. Otherwise every new reader rewords what the last one accepted. A small rest after the corrections can go to one agent that compares it with the code and reads it in one go. A text that changes later comes back into the list. A text answered with `"?"` stays in it: give the page or the item a [status](document.md#evidence) and let it be read again.
