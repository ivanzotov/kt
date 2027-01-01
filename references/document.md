# HTML and PDF

The result is **one HTML file** with two versions: the full one with seven chapters, and [the short one](#the-short-version) for a quick understanding. If the user asks for only one, make only that one. If they ask for a PDF, the same pages become PDFs, a file for each version.

| `formats` in `project.json` | When | `kt.mjs build` makes |
|---|---|---|
| `["html"]` | By default | `out/result.html` with both versions |
| `["pdf"]` | The user asks for a PDF | `out/result.pdf` and `out/result-short.pdf` |
| `["html", "pdf"]` | The user asks for both | All three |

The pages, the blocks and the checks do not depend on the format.

Contents: [Steps](#steps) · [Evidence](#evidence) · [Reading in the order](#reading-in-the-order) · [Comparing with the code](#comparing-with-the-code) · [The test on a newcomer](#the-test-on-a-newcomer) · [Stack](#stack) · [The tree](#the-tree) · [The example](#the-example) · [Logic](#logic) · [Structure](#structure) · [The short version](#the-short-version) · [The HTML document](#the-html-document) · [On a pull request](#on-a-pull-request) · [Navigation](#navigation) · [What the user sees](#what-the-user-sees) · [Length](#length) · [Check](#check)

## Steps

There are two ways to the same pages. **With the cards** (`kt.mjs new` makes a folder `cards`, and `next` asks) the scripts write `pages.mjs` and `short.mjs` from short answers; this is the usual way, see SKILL.md. **By hand** you write these files yourself: delete the folder `cards` and follow the steps below. Both can be mixed: a page between the marks `// [id]` and `// [/id …]` that you change by hand stays yours, and so does a page you add between them.

At any moment `node <skill>/scripts/pdf/kt.mjs next <work folder>` names the one step to do now and lists what is wrong. Run it again after every step. The order below is the usual one, not a rule: `next` looks only at what the folder holds.

1. **Plan the pages.** List every page: its title, what it says and its ready page or its blocks from [design.md](design.md#grid-and-composition). Read the titles in a row: they should tell the whole story on their own. Then read the blocks in a row: if most pages are tables and lists, plan again.
2. **Make the work folder**, outside the project's code:
   ```bash
   node <skill>/scripts/pdf/kt.mjs new <work folder> --repo <project>
   ```
   It holds only content. The blocks, the grid and the checks stay in the skill, so a page cannot be repaired by weakening a check.
   - `theme.css`: the project's fonts and corner radius. No colours.
   - `project.json`: title, author, language, the brand `colors` ([how to choose](design.md#colours)), logos, the made-up `example`, the `parts` of the module with their icon and colour, the `terms` with the names not to use for them, the `scope` (every file the document must explain) and the `facts`. For a pull request also `base`. Set `repo`, `scope` and `base` before the first `survey`.
   - `formats` in `project.json`: `["html"]`, unless the user asks for a PDF, see above.
   - `versions` in `project.json`: `["full", "short"]`, or only one of them if the user wants one. With the cards the field `versions` of the first card sets it.
   - `short.mjs`: the pages of the short version, see [The short version](#the-short-version).
   - `pages.mjs`: the pages. The sample in it shows the blocks in use; replace all of it. A long document can have one file per chapter, imported here.
   - `art/`: the illustrations, one SVG of 802×696 for the cover and each chapter.
3. **Agree on the style.** Read [design.md](design.md) first.
   - No reference: build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Make it with `kt.mjs sample`, show it and **wait for the answer**. If the user has said not to wait, judge it yourself against [design.md](design.md), go on, and say in the hand-over that nobody has agreed on the look.
   - Reference given: take the style from it and skip the sample.
4. **Collect the evidence** before writing, see [Evidence](#evidence). Start with `kt.mjs survey`. Scripts that make something happen, and copies of the project, stand **beside** the work folder, such as `../probes`: a record keeps the path of its command.
5. **Build** chapter by chapter. After each one run `kt.mjs check` and fix every problem it lists.
6. **Look** at the pages: `kt.mjs look`, then see [Check](#check).
7. **Write the short version** when the full one is ready, and check it with `kt.mjs check --short`.
8. **Let somebody read the pages in their order**: `kt.mjs follow`, see [Reading in the order](#reading-in-the-order).
9. **Let somebody else compare the texts with the code**: `kt.mjs facts`, see [Comparing with the code](#comparing-with-the-code).
10. **Let somebody else read the texts**: `kt.mjs read`, see [voice.md](voice.md#reading-by-somebody-else). A new wording can change a fact, so `facts` lists the changed texts once more.
11. **Let somebody who does not know the code try the document out**: `kt.mjs newcomer`, see [The test on a newcomer](#the-test-on-a-newcomer).
12. **Finish** with `kt.mjs build`. It writes everything that `formats` and `versions` ask for, or nothing, and only when nothing is wrong. Never hand over another file.

| Command, run in the work folder | What it does |
|---|---|
| `kt.mjs next` | The one step to do now. Says "Nothing is left" when the result is made from the pages as they are |
| `kt.mjs cards` | All open questions at once |
| `kt.mjs source <https address> [--from <file>]` | For a document made with `--learn`: keeps a page of the documentation in `lab/sources`. `--from` takes a text saved by hand, if the page is drawn by a script |
| `kt.mjs survey` | The endpoints, tables, settings, tests and libraries a script finds in the module |
| `kt.mjs read` | The texts nobody has read yet, without the layout. `--answers <file.json>` puts the new wordings into the pages |
| `kt.mjs follow` | The pages of each version one after another, in `out/follow-full.md` and `out/follow-short.md`, for a reader who names every word nobody has explained yet. `--answers <file.json> --version full` takes the answers, `--skip '<reason>'` leaves it out |
| `kt.mjs facts` | The texts nobody has compared with the code yet, in `out/facts.md`. `--answers <file.json>` takes the answers, `--by author` says that you compared them yourself |
| `kt.mjs newcomer` | The test on somebody who has never seen the code, one step at a time. `--skip '<reason>'` leaves it out, `--by people` says that the readers are people, `--again` starts a new test |
| `kt.mjs logic` | Which rules of logic were tested on the pages, how often, and what breaks them |
| `kt.mjs check` | Every check except completeness. Use it after each chapter. `--advice` adds what could be better and stops nothing |
| `kt.mjs look [12-20]` | Draws the pages as pictures, and sheets of 12, in `out/look` |
| `kt.mjs prove <name> --in <folder> --expect '<words>' -- <command>` | Runs a command, looks for the words in its output and records the result in `proofs/<name>.json`. Without a command it looks in the record that is there |
| `kt.mjs screen <name> <url> --select '.card' --data 'GET /orders/1'` | Takes a picture of a component in the running app and records where every text stands, and the answer behind it, see [What the user sees](#what-the-user-sees) |
| `kt.mjs sample` | `out/sample.html` (or `.pdf`), marked SAMPLE |
| `kt.mjs build` | The strict check, then every format and version of `project.json`. The HTML is opened and tried out page by page |
| `--short` after `check`, `look`, `sample`, `compare` or `grid` | The same for the short version |
| `kt.mjs compare <old.pdf>` | Which pages look different from an earlier PDF, side by side in `out/compare` |
| `kt.mjs recolor <art/file.svg>` | Replaces the typed colours of an illustration with the nearest ones of the palette |
| `kt.mjs grid` | Draws the grid over the pages. Look at it once after changing the font |

## Evidence

The document is made for one commit, and the checks compare it with that commit.

- **Code** is never typed. `code({file, lines, marks})` reads the lines from the file, and gaps become an ellipsis.
- **Names** in code type, and names like `OrderService` or `order_id` in a sentence, must exist in the project. A name from outside goes to `notInCode` with the reason.
- **The survey** is what a script finds without understanding: endpoints, tables, things that start by themselves, settings, tests. The document must show every endpoint as `POST /orders` and name every table, or give the reason in `leaveOut`. It is a floor: what you find by reading and the list does not have belongs in the document too. A table the module only reads counts.
- **Numbers** come from `facts`: a command that counts them in a clean copy of the commit. In a text write `{files}`. Four are counted without a command: `{files}`, `{lines}`, `{endpoints}`, `{tables}`. A number from elsewhere goes to `numbers` with the reason.
- **"Confirmed by running"** needs a proof. Record it with `kt.mjs prove` and name it on the page. A failed command proves nothing, and neither does a run on another commit. A command shown without a proof gets the mark "not run".
- **A proof says what it proves.** An exit code of 0 is not enough: `curl` ends with 0 when the service answers 404. Every record names with `--expect` the words that only the right result prints, as many as needed:
  ```bash
  kt.mjs prove pay --expect '"status": 201' --expect '"paid": true' -- ./pay-a-cart.sh
  ```
  A record without it gets one later, without a new run: `kt.mjs prove pay --expect '"paid": true'`. Take the words from what the page claims, not from any line of the output.
- **Data on a page comes from the record.** On a page with `from: ['run']` every value of an `example` is looked for in the runs of the page, or in the `proof` of the example itself. Write `…` where you leave something out: `{"order": 1042, …}`. What goes in, such as the body of a request, is marked `given: true`.
- **Every page says where its claims come from**: `from` is `run`, `read`, `doc`, `plan` or `idea`. An assessment says it for each finding.
- **Arrows** of a sequence or a map name the file of each side (`file`, or the fifth item of a column). A call like `` `save`: the order `` must be in the file of the caller. A drawing of classes lists its arrows in `calls`.
- **Who changes which table**: `operations` gets the place of the queries for every row in `code`, for example `OrderService.js#pay`, and every mark is compared with them. List the functions that hold the queries, not the ones that call them.
- **"Should change"** needs evidence: a proof, or `at`: `File.java#method`, `File.java:31` or a link.
- **Problem or meant.** A reader who sees "a restart deletes all orders" asks at once whether that is a mistake or a decision. The page answers it with a mark, `status`:

  | `status` | The reader sees | When |
  |---|---|---|
  | `'problem'` | Current problem | The code works this way today and should be repaired |
  | `['intended', 'docs/decisions.md:12']` | Intended | A document, a comment in the code, a link or the `'owner'` says so. On a page, `sub` gives the reason |
  | `'open'` | Not clear if intended | Nobody has said it. Ask the owner, do not guess |
  | `'solved'` | Already repaired | It was so before, for example the "Before" of a pull request |

  It stands in the options of a `page` or `failure` for the whole page, in a `panel`, `tile` or list item for a part of it, as the last item of a row in `whatIf` (`hands`), of a note in `walkthrough` and of `note`. A failure page, steps with the tone `bad` and every item with the tone `bad` need one. Give it also to a quiet place that a reader could take for a mistake, above all a note beside the code.
- **What a script cannot follow** (a trigger, an event, a cascade) goes to `indirect` as `"From > To": "reason"`.
- **Words**: a page that explains a term says so: the glossary by itself, another page with `explains: ['Term']`. `terms` gives for each `instead` (other names not to write) and, if the word is used earlier, `known` (why the reader understands it).
- **Screens** are recorded with `kt.mjs screen`, and a record belongs to its commit like a proof. A picture made in another way needs a reason in `notRecorded`. An endpoint whose answer nobody sees goes to `notOnScreen`.
- **Files left out** of the document go to `leaveOut` with the reason.

A reason is read by people. Do not use these lists to silence a mistake.

## Reading in the order

A reader goes from page to page and knows only what stands on the pages before. The writer knows the whole system and does not notice a word that nobody has explained yet. So:

- **Say what a thing is before you name it, or in the same sentence**: "Kong, the gateway in front of the API, checks the token". Not "Kong checks the token" on page 2 and the explanation on page 7.
- **Say where the reader is**, on every page. The lead under the title names who acts, on what, when, from where and to where. Every piece of data says who sends it to whom, or which table of which database it is. Somebody who opens one page after a week must be able to tell what it is about.
- **The glossary stands first and has up to 12 words**: the words of the business and every service, product or protocol outside the module. More than eight, or more than six with long meanings, take two pages. Each meaning uses only words that stand above it. The [stack](#stack) follows at once.
- **The first page of the short version comes before the glossary.** It says what things do and leaves out the names the reader can do without.
- **A name in code type comes after what happens there**: "the service looks for an order of this cart (`findByCart`)".
- **"The runs that are already going", "the second check"**: a thing that is spoken of as known must have been told.

`kt.mjs follow` lets somebody else try it, before the texts are compared with the code:

1. It writes one file for each version. Give each to a fresh agent, and nothing else: the short version leaves out pages that explain something, so its reader must not know the full one.
   The reader also asks of every page: who starts this, what do they send, to whom, when, and where does the result end up? A request without a sender and a name without its owner are named like an unknown word.
2. `kt.mjs follow --answers <file.json> --version short` takes the answers: for every page `"ok"` or the places that stopped the reader, and five words with the page that explains them.
3. Explain each word where it stands or on an earlier page, or say it in plain words. If the word still stands on its page, write `"fixed": "<id of the page>"` beside it in `follow.json`. The build checks that this page was changed, has the word and does not come later. Is it a word every developer knows? Then `"known": "why"`.
4. **That there was no room is no reason.** An explanation is worth more than one more fact: take a fact away.
5. Later changes need no second reading, unless a quarter of the pages is new.

## Comparing with the code

A script knows that a method exists, not that it does what the text says. The writer reads what they meant. So somebody else compares every text with the code.

1. `kt.mjs facts` writes `out/facts.md`: the task for the reader, then every page with its source, and its texts with numbers. A cell of a table stands with the head of its column.
2. Give the file to a fresh agent that may open the code and nothing else of yours. A long list can go to several agents, each with a range of numbers. Compare about 200 texts at a time.
3. `kt.mjs facts --answers <file.json>` takes the answers: `"ok"`, `{"wrong": "what is true", "at": "File.java:31"}` or `{"unsure": "why"}`.
4. **Open the place of every "wrong" before you change a text.** The reader can be mistaken too, and is often strict with a short title. Correct the text, or make it more exact. For an "unsure" one, name the source, give it the [status](#evidence) `'open'` or take it out.
5. Some texts in the list are false on purpose, about one in forty. If the reader calls one of them "ok", the answers around it are not taken: nobody has really compared them. `facts` says after which numbers a long list may be divided.
6. Run `facts` again. It lists only what is new or changed, until nothing is left.

The order is **[reading in the order](#reading-in-the-order), facts, language, facts again**: a text that was reworded is a new claim. If no other agent can be started, compare the texts yourself, line by line, and add `--by author`. The hand-over then says so.

## The test on a newcomer

All checks can pass, and the reader still cannot work with the code. So somebody who has never seen it reads the document and answers questions that you have not seen. `kt.mjs newcomer` prepares a folder with a task for each participant. Run it again after every step, it says what comes next:

| Step | Who | Gets | Must not open |
|---|---|---|---|
| 1 | The author of the questions | The code | The document |
| 2 | The control reader | The name and the purpose of the system | The code and the document |
| 2 | The newcomer | The pages of the short version as pictures | The code |
| 2 | The reader of the full version | Its whole text with the numbers of the pages, without the answers and the index | The code |
| 3 | The grader | The questions, the key and the answers without names | Everything else |

- **Every participant is a fresh agent**, or a person. Give them only the path of their task, with no word about the document.
- **Do not read the questions before the answers are there.** You would write the document for the questions.
- A question the control reader answers completely can be guessed, so it does not count. If fewer than six are left, the command asks for more.
- **The full version decides.** The points of the short one are only told: it leaves things out on purpose. A document with the short version alone is judged by that one. A technology has no control reader, because an agent knows it already: there an answer counts only with its page. A lesson with a full version gets 20 questions, everything else 10.
- **Every place where a reader stumbled needs a decision too**, the same way: `"fixed"` or `"why"` beside it in `stumbled`. These are pages that contradict each other, words that are used before they are explained, steps that cannot be followed. "No room" is no reason for a word that nobody explains: take a fact away and explain the word.
- The result stands in `newcomer.json`. **Every incomplete answer needs a decision**: correct a page and write `"fixed": "<id of the page>"` beside the question (a list for several), or say in `"why"` for what reason the document leaves it out. `build` waits for it.
- Correct what the reader was missing, not the one question.
- A new test after the corrections is not needed. The last lines of `next` name the pages that changed since, so that you can say it.
- Cannot start another agent? `kt.mjs newcomer --skip '<reason>'`. The hand-over then says that nobody has tried the document out.
- It costs four or five agents with 70,000 to 130,000 tokens each and a few minutes. The [comparison with the code](#comparing-with-the-code) costs about 500 tokens for each text.

## Stack

A page in the first chapter, made with `stack`, right after the glossary. A newcomer sees what they have to know and where to read about it. More than nine items make two pages: standards, approaches and tools first, libraries after.

- **Name four kinds**: tools and services (Stripe, Redis), libraries (React, Hibernate), standards and protocols (OAuth 2.0, OpenAPI, WebSocket) and approaches (idempotent requests, event sourcing, a row lock). Libraries are found in the imports, standards in addresses, parameters and settings, approaches only by reading the code.
- **Two sentences each**: `what` it is, for somebody who hears the name for the first time, and `here`, what this code does with it. "Used for the database" says nothing.
- **One link** to its own site, or to the text of the standard. The build opens every link.
- **`seen`** is a piece of the code that proves it, for example `code_challenge` for OAuth 2.0. Outside the module write `package.json > "react"`.
- Every library the module imports (Java, Kotlin, Scala, JavaScript, TypeScript, Python and Go are read; check others yourself) is on the page or in `notInStack` with the reason. Leave out what the reader does not need to know, such as a logger.
- **For a pull request** show what the change touches, and mark with `added: true` what it brings into the project.

## The tree

The reader has not opened the code yet, and will open it only after the last page. A class name alone tells them nothing about where they are.

- `tree(null, {from: ['read']}, {notes: {'': 'the board and the tasks', connection: 'access to other services'}})` stands right after the size of the module and before the first file to read. In the short version it follows the real run and the ideas, which may show code before it.
- The folders and files come from the commit. You write only `notes`: two to six words for every folder, what it holds.
- Files to read first (from `firstFiles`) get the colour of their part. Files the document talks about are dark, the others grey. If there is no room, quiet files are counted: "12 more". The files to read first and the files whose code the document shows always keep their name: if one does not fit, the check names it. Tests are not in the tree, it only shows their folder. A module with many folders shows the count in the row of the folder. No folder is ever left out: if they do not fit, the check says so.
- The caption above every piece of code shows the path from the folder of the module, as in the tree. The first page of the short version links to it.

## The example

People like Anna make a scenario easy to follow, and a description hard to understand: the reader does not know whether Anna is a real person, a role or any user.

- List the made-up people and things in `example` of `project.json`: `{"Anna": "the buyer in all examples"}`.
- Introduce them with the ready page `meet`, before their first use. It says by itself that they are made up.
- Mark every page that follows the example with `example: true`. The footer then says "made-up example". On all other pages write "the user" or "the buyer".
- Titles never name them. The contents are read before the introduction.

## Logic

Every page must have an answer to "why is it drawn like this". What can be proved from the page, the settings and the code is checked, and the message says why. `kt.mjs logic` lists the rules that were tested:

- A colour and an icon of a part mean only this part. Everything else is grey, or has the colour of a verdict.
- An overview shows every part, always in the order of `project.json`.
- An answer returns to the one who asked. The first caller stands on the left. A notification is an `event`, not an answer.
- A logo stands only beside the name of its brand.
- Arrows do not cross. Different things on a page have different icons.
- The bars of a chart add up to the number in its title, and "half" in a title is a half in the bars.
- One name means one number: a fact called `tables` counts all tables of the module.
- Something bad has a mark: a current problem, meant, not clear or already repaired.
- A failure shows a failure, in the order of time. A ranked list goes from the worst down.
- The tree of files comes after the size and before the first file to read.
- The whole comes before the details, and the usual path before the failure.

If a page is right another way, give the reason in `style` of `project.json` under its title.

**Advice** is another list. It names what could be better and deceives nobody: an icon of the set that is not the best one for its title. `check` prints how many there are, `check --advice` prints them, and the document is built without them. Look at the list once, when everything else is done.

## Structure

A list of parts does not explain a system. The reader understands it by following **one real run**, then learns the ideas that make its behaviour logical, and only then the places in the code.

| Order | What the reader gets | `role` |
|---|---|---|
| 1 | The main thing on one page | |
| 2 | Why it exists, who it talks to, the words | |
| 3 | One real run, step by step: the data of the step and the place in the code | `run` |
| 4 | Two to five ideas: how it works, why, what breaks without it | `idea` |
| 5 | The tree of the code and the main method | |
| 6 | What goes wrong. For a pull request also where the work stops and nobody is told. All limits of time and size | `silent`, `limits` |
| 7 | How to start it on your own computer | `local` |
| 8 | Frequent changes: what to edit, what else is affected, which test proves it | `change` |
| 9 | Questions | |

Give the `role` in the options of a page: `page('...', {id: 'run-1', role: 'run', from: ['run'], proof: 'order'}, ...)`. Any blocks and most ready pages can fill it. Steps of one run may look alike in a row, other pages may not.

The build stops without a run, two to five ideas, a local start and the changes, and in the short version also when they stand in another order. Some of it depends on the target:

| `role` | Needed when | Not needed after all |
|---|---|---|
| `silent` | The document is about a pull request: `base` in `project.json` names where it started | A reason in `noPage` of `project.json`: `{"silent": "every error reaches the user, see the table of errors"}` |
| `limits` | The texts name three or more different limits: spans of time, repeats ("5 attempts"), amounts ("at most 20 orders") | A reason in `noPage`, too |
| `run` with `result: 'before'` | The document is about a pull request | A reason in `noPage`: `{"before": "the endpoint is new"}` |

**One real run.** Take the most usual one, not the most interesting one. Three to six steps, never fewer than two, and each names its place in the code (a file, a class, a function or the endpoint) and shows data taken from the record, see [Evidence](#evidence). The path from the input to the result must be complete.

| The document is about | The run is |
|---|---|
| A service | One request or event, from the address and the body to the answer |
| A pull request | The same action before and after the change: one input, two results |
| A library | One call, from the arguments to the returned value |
| Infrastructure | One change being applied, from the file to the running resource |
| A whole codebase | One scenario through its main parts |

For a pull request, say which result a step shows: `{role: 'run', result: 'before'}`, `'after'`, or `['before', 'after']` for a page with both pieces of data. An overview of the change is no step of the run, so it gets no `role`.

It cannot be started without keys or hardware you do not have? Follow a test or the code, mark the pages with `from: ['read']` and say it when you hand the document over.

**Ideas.** An idea is something without which the behaviour looks strange, such as "the book is kept before the money is taken". Its page answers three questions: how it works, why it is so, what breaks without it. The reason names its source: a comment, a document, a commit or the owner. A note beside the code points only at a line that shows what it says. If no line does, put the reason and what breaks into tiles below the code. If nobody has written it down, say that the reason is not known, give the page the status `'open'` and ask the owner.

**What helps to remember.** A reader keeps what they had to think about, not what they were told.

| Means | What it is | The build checks |
|---|---|---|
| A question before a chapter | `chapter(..., {ask: ['What do you expect when two requests come at once?', 'idea-lock']})`: the reader guesses, and a page of this chapter answers. That page gets a mark that leads back | Every chapter asks, and the page is in this chapter |
| Wrong beliefs | `myths(...)`: what newcomers think, what is true, where it is seen. Full version only | Two to four rows. Without a source for the beliefs the page is marked as a suggestion. A reason in `noPage`: `{"myths": "..."}` |
| Questions that come back | The hint of a question is a link to the page with the answer: `hint: '[Look at the page about the lock](#idea-lock)'`, never its title, because the title gives the answer away. From chapter 3 on, one of the three asks about an earlier chapter | No page twice in one set of questions. A hint in words is only advised against |
| A comparison | `analogy(...)`: an everyday thing, what is alike, where the likeness ends | One at most, always marked as a suggestion, two points on each side |
| A quote | `quote({title, text, at: 'Stock.js:5'})`: the words of a comment or a document in the place of your own | The words stand at the place letter by letter, at most 30 words, one on a page. Nobody rewords a quote, and it is no claim of yours |
| A mistake beside the right lines | Two `example` blocks with `tone: 'bad'` and `tone: 'good'` | Nothing: say on the page that the wrong one is made up |
| The cheat sheet | `sheet(...)`, the last page of the last chapter before its questions: the commands, the limits, what to do when something breaks | Every text stands on an earlier page. It does not count as a page of the short version |

**Limits.** With three or more timeouts, repeats or limits, one page collects them: the value, what happens then, where it is set. For repeats say how long all attempts take together.

**Silent stops.** Look for every place where the work can end and the user is not told: an error that only goes to the log, an early `return`, an answer nobody checks, a row that keeps its old state. For each: where it is in the code, what the data looks like then, where the cause can be seen. For a pull request look at the changed code and at what calls it. The short version has at most 20 pages, so this page replaces another one there, for example an idea the change does not touch.

**Local start.** Only commands you have run, with what the reader should see. Name the smallest command or test that shows the main example, and say what is replaced (a fake payment service, a clock), where the failure is introduced and what the reader can observe. If a test reaches the same result by another path, say which part it covers. A part that nothing tests is named as such. **Changes.** The other side of a contract counts too, also in another repository. If no test proves a change, say so.

### The full version

The cover, the contents, seven chapters, the answers to all questions, the index. The pages with a role stand in these chapters, and the short version takes them from there.

1. **Purpose and size.** What the module does, its place in the system, what it does NOT do, a glossary, the [stack](#stack), the numbers (files, lines, tests, tables, endpoints, integrations), [the tree](#the-tree) of the code and at most 10 files to start with.
2. **User scenarios.** **The real run** (`run`), step by step. Real screenshots, see [What the user sees](#what-the-user-sees): where the module comes into play and what the person sees when it fails.
3. **Black box.** Endpoints and when they are called, contracts and errors, events, background jobs, tables and what one row means, an "operation × table" matrix.
4. **Internals.** **The ideas** (`idea`) first. Then a class map, the main classes and methods, the path of an event, who calls the module from outside, recurring patterns, a reference list of the remaining files.
5. **Rules and failures.**
   - What is guaranteed and where that is enforced; what is NOT guaranteed.
   - States, **the silent stops** (`silent`) and **the limits** (`limits`).
   - A "what happens if" table with a verdict: holds / needs hands / breaks.
   - One page per serious failure: four steps in time, why it happens, what it threatens.
   - Diagnosis from a complaint, with ready database queries.
   - Security, and where the module is heading.
6. **Reading the code.** 5–8 main methods: real code, numbered lines, notes beside them, what is easy to break. Which tests to read first.
7. **Practice.** **The local start** (`local`) with commands and breakpoints, **the changes** (`change`), three exercises (find, explain, change), one overall priority list, questions for the team, a final check of the five skills.

Every chapter has:

- **An opener.** On the left the title, the chapter's one idea, three things the reader will be able to do and one question to think about before reading on; on the right the illustration.
- **An honest assessment** as the second-to-last page, 6 findings. Each has a verdict (good / could be better / should change), the consequence, what to do and whose opinion it is. In chapter 7 the priority list replaces it.
- **Three questions** as the last page. They test applying the material, not remembering it. Each names the page with its answer, and from the third chapter on one of them asks about an earlier chapter.

## What the user sees

A developer understands a change faster when they see it. Two ready pages show it:

| The code | Page | What it shows |
|---|---|---|
| Changes a screen, a style, a letter | `beforeAfter` | The component before and now, with a number on every change |
| Gives an answer that a screen shows | `screenData` | The page is split in half: the component on the left, the endpoint's JSON on the right, an arrow from every field to its place |

The survey finds both cases: files that draw something, and endpoints whose path stands in the code of a screen. The strict check then asks for the page. Two settings of `project.json` help it:

- **`frontend`**: the folder of the repository with the screens, if it is another one, like `"../web"`.
- **`base`**: for a pull request, the branch or commit it started from, like `"origin/main"`. Always set it for a pull request. Then every changed look needs `beforeAfter`, and every changed endpoint that a screen uses needs `screenData`, and the page about [silent stops](#structure) is needed. Without `base`, one page for the most important screen is enough.

**Record the screen**, do not draw it:

1. Start the app with made-up data. If it cannot run, use a story of the component (Storybook) or a small page that shows only this component with an example answer.
2. Record the component, not the whole window:
   ```bash
   kt.mjs screen order http://localhost:3000/orders/1042 --select '.order-card' --data 'GET /orders/1042'
   ```
   `--select` is the component, `--data` is the request whose answer it shows. `--click '.open'` presses something first, `--width 390` makes the window as narrow as a phone, `--in <folder>` names the repository the app runs from. If the server of the frontend asks for the answer and the browser never sees it (Next.js, Rails), save it to a file, with `curl` or from the mock data of the frontend, and add `--answer answer.json`. With `--sign-in` a window opens, the user signs in there, and the picture is taken when the component appears.
3. For the look before the change, start the old code from a copy (`git worktree add <folder> <base>`) and record it under another name with `--in <folder>`.
4. Look at the picture. It must show made-up data only.

**Connect the fields.** Write only `{field: 'order'}` if the screen shows the value itself: the script finds the place, also for 1250.5 shown as $1,250.50. If the component turns it into something else, say into what and why: `{field: 'paid', shows: 'Paid', how: 'The label appears only when `paid` is true.'}`. A place without text gets `at`. The answer comes from the record, shortened to the fields with arrows.

Checked: the value stands on the screen, the file in `component` uses the field, the endpoint is the recorded one, the record was made on this commit, and no arrow runs through a text.

Take 3–5 fields that matter, at most six. A large screen becomes several pages, one component each. For the other fields say in a sentence who needs them.

## The short version

A fifth of the pages gives most of the understanding. The reader gets it in 10–15 minutes and can then talk about the module, find the main code and recognize the main failure.

- **10–20 pages**, with the cover, the contents and the answers. Up to 24 pass if the run is long and the change needs its screen, silent stops and limits. With the cards the scripts leave out the second view of the failures and the ideas after the second one to stay near 20, for a technology also the limits (the cheat sheet has them) and at last the page about when to take it. A page that one of the three questions sends to always stays. No chapters, no index.
- **First page: `essentials`**, the whole module in six texts: `purpose`, `flow`, `start`, `sure` (what is guaranteed), `breaks` (the known problem), `before` (what to know before a change). Titles and icons are fixed. Somebody who reads only this page already knows the main thing, so `sure` and `before` carry their condition with them: not "a paid cart is never charged again" but "once the order is saved, the cart is never charged again". One condition is enough, the one that changes what a developer does.
- **Then the story in the order of [Structure](#structure)**, with pages of the full version taken over by `reuse('id')`: who talks to whom and the words, the real run, the ideas, the tree and the one function to know, the main failure, for a pull request the silent stops, the limits, the local start, the changes. The stack and the complaints stay in the full version if there is no room. Give such a page an `id` in `pages.mjs`. A page is never copied, so the two versions cannot disagree.
- **For a technology** the order is the same, without the tree: the words, when to take it, who talks to whom, the run, the ideas, one file of the lab, where the project uses it, the main failure, the local start, the first tasks, the cheat sheet. Wrong beliefs, building blocks, settings, safety and what to read next stay in the full version.
- **Last page: three questions** about the main thing, not taken from the full version. Their answers are added by themselves.
- **How to choose a page**: would a newcomer make a mistake or get lost in the first week without it? If not, leave it out. Rare cases, reference lists, all endpoints and all classes stay in the full version.
- A page that needs a chapter of explanation first is the wrong page. Make a simpler one for `short.mjs`. Pages with a `role` are the exception: when both versions are made, they stand in `pages.mjs` and are taken over.
- **Only the short one asked for**: study the code just as carefully, but write all pages in `short.mjs` with the same blocks. `reuse` and `pages.mjs` are not needed then.

## The HTML document

You write nothing for it: the document is made from the pages that have passed the check. It is one file that needs no other file and no internet.

- **One page at a time.** The arrows in the bar, the arrow keys, "Next" under the page and every link lead to another page. The address remembers the page.
- **Short or full** is a switch in the bar. The short version opens first, and what it leaves out is a link into the full one.
- **Contents and search** at the side. The search looks through the texts of all pages.
- **Questions** open their answer in place. A note and its line of code light up together.
- **Any screen**: a page fills the window, and on a phone its blocks stand under each other.
- **Fonts and screenshots are inside**, cut down to the letters and the parts that are used. A document of about 100 pages takes 2–3 MB.

`sample` and `build` open the document in a preview with the rules of GitHub, on a phone and in a browser, go through every page and try the links, the keys, the search and the answers. A message with `[html]` says what did not work and where. If it is about a page (a font without a letter, a long answer, a text that does not fit on a phone), fix the page.

## On a pull request

A pull request on GitHub has an **Artifacts** tab for HTML and Markdown (a public preview since December 2026: each person switches it on under Feature preview > Pull Request Artifacts).

1. **Ask first.** Everybody who can see the pull request will see the document. In a public repository that is everybody.
2. `build` prints the command. It needs the extension `gh extension install github/gh-pr-artifact`:
   ```bash
   gh pr-artifact publish <pull request> out/result.html --name "Knowledge transfer" --commit <the commit the document describes>
   ```
   The same name replaces the earlier version of the document.
3. Give the user the link to the Artifacts tab.

What GitHub's preview does not allow, and what the document does about it:

| The preview | The document |
|---|---|
| Does not run `<script>`, loads nothing from outside | Works with links and styles alone. Keys and search sit in the attributes of the document, fonts and pictures are inside |
| Does not open links to other sites | Shows the address to copy |
| Has no published limit of size. People report that 4.5 MB passes and 4.75 MB does not | `build` warns above 4.4 MB: take fewer screenshots, or one version |

## Navigation

Nobody reads 80 pages in a row twice. The second time the reader looks for one thing, so everything leads somewhere:

- **Cover**: the title, the project, the date and the commit the document describes. The code moves on, and the reader must see how old the text is.
- **Contents** right after the cover: every chapter and every page title with its number, all clickable.
- **Bookmarks** in the side panel of a PDF viewer: chapters, with their pages inside. In HTML the contents stand at the side instead.
- **Footer** on every page: the chapter name leads to the chapter opener, the word "Contents" leads back to the contents, then the page number. Count the cover as page 1, so the printed number equals the one in the viewer.
- **Links in the text**: "see chapter 4", the questions and their answers in both directions, web addresses. The file name above a code block opens that file in the repository at the described commit, if the repository has a web page.
- **Index** at the end: classes, endpoints, tables and other names from the code, in alphabetical order, with clickable page numbers.
- **Document details**: title, author, subject with the date and commit, language.

All of this is made for you, also the chapter numbers, the numbers of the questions and the pages with the answers. Never type a page number by hand. In a text, link to a chapter with `[chapter 4](#ch4)` and to a page with the `id` you gave it.

## Length

**At most 100 pages in the full version**, for a module and for a technology. `build` refuses more. Only when the user asks for a longer one: `pages` in the first card, without cards `maxPages` in `project.json`, a number or `all`.

The full version: up to 15 files, 45–65 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

**How much on a page.** One thought, told so that it can be understood at once: what happens, why, and what an unknown word means. A text of a tile has one or two full sentences, about 15 to 20 words. Shorter is not clearer when the reader has to guess the connection. Longer is not better either: the limits of the cards are what fits, not what has to be filled.

## Check

`kt.mjs build` refuses to make the document while any of these is wrong:

- **Truth**: code, names, numbers and proofs, as described in [Evidence](#evidence).
- **The order**: nobody has [read the pages in their order](#reading-in-the-order), or a word that stopped the reader has no explanation.
- **Comparison**: a text that nobody has [compared with the code](#comparing-with-the-code), or that is wrong or not sure.
- **The test**: no [test on a newcomer](#the-test-on-a-newcomer) and no reason why, or an incomplete answer nobody has followed up.
- **Completeness**: seven chapters of at least four pages, an assessment second to last and three questions last, findings that are not only praise, a map, a sequence, steps, a matrix, numbers, five code pages, its own illustration for each chapter, every file of the scope named, enough pages, nothing left from the sample.
- **The short one**: 10 to 24 pages without the cheat sheet, `essentials` first, a map, the main path, the tree (not for a technology), code, a failure and three questions, no page twice, every word explained in it.
- **Access** (from WCAG 2.2, as far as a script can see): text has contrast 4.5 and arrows 3. Every picture, diagram and mark has words. Colour is never the only sign, and the colours of the parts differ for colour-blind people. Blocks are read in the order they are seen. A link says where it leads.
- **Typography**: titles without a period, running texts of one kind of block end the same way, fonts that come as files and have a bold face and the letters of the language. See [design.md](design.md#typography).
- **Wording**: at most 20 words in a sentence, no officialese (`wording.json`, English and Russian). One name for one thing, no word before its explanation, no abbreviation without one.
- **Claims**: arrows between files, the table of who changes what, and the evidence of every "should change" are compared with the code.
- **Stack**: a logo and a working link for each item, a trace in the code, no imported library forgotten, standards and approaches named.
- **Colours**: all from the palette, also in the illustrations, nothing chosen by hand.
- **Example**: no person before the introduction, on a general page or in a title.
- **Voice**: no program with a will, no "we", no fragments, no riddles, and every text read by somebody else.
- **Logic**: see [Logic](#logic).
- **Consistency**: icons from the fixed set, one icon and colour for each part, ready pages for the usual topics.
- **Text**: the language, secrets, real email addresses, unfinished marks, emoji, the contrast of the colours.
- **Layout**: nothing covers or touches anything else (frames and icons keep 6 px, texts keep off texts, icons and arrows), grid, rhythm, overflow, half-empty panels, arrows through blocks, torn names, screenshots cut through text, too many tables or pages without a picture.
- **Navigation**: links, bookmarks, contents, embedded fonts, text that can be copied.

Checks of two kinds. **Truth, comparison, reading and completeness** have no exception: fix the content. **Form** has a way out with a reason, because a page can be better another way: `ownDesign` for a ready page, `style` for a title that names a topic or a sentence with many names from the code, `leaveOut` for what the reader does not need. A reason is a sentence about this page, not "it is fine".

Fix a problem in the content. Never change the skill to make a message go away. If a check itself is wrong, tell the user.

**What no script can see** is your part:

- Do the words for a picture say what matters in it? A script only sees that they are there. Passing the checks does not make the document conform to WCAG.
- Is every "wrong" of the [comparison](#comparing-with-the-code) really wrong, and is the corrected text true?
- `kt.mjs look` remembers which pages it drew. `next` and `build` name the pages that changed since. They cannot know whether you looked.
- Look at every page at full size, then at the sheets of 12: do the pages differ, is there air, does the eye find the main thing? After fixes, look at the changed pages again.
- Read the titles in a row, then the texts aloud.
