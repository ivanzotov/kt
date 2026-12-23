# HTML and PDF

The result is **one HTML file** with two versions: the full one with seven chapters, and [the short one](#the-short-version) for a quick understanding. If the user asks for only one, make only that one. If they ask for a PDF, the same pages become PDFs, a file for each version.

| `formats` in `project.json` | When | `kt.mjs build` makes |
|---|---|---|
| `["html"]` | By default | `out/result.html` with both versions |
| `["pdf"]` | The user asks for a PDF | `out/result.pdf` and `out/result-short.pdf` |
| `["html", "pdf"]` | The user asks for both | All three |

The pages, the blocks and the checks do not depend on the format.

Contents: [Steps](#steps) · [Evidence](#evidence) · [Stack](#stack) · [The tree](#the-tree) · [The example](#the-example) · [Logic](#logic) · [Structure](#structure) · [The short version](#the-short-version) · [The HTML document](#the-html-document) · [On a pull request](#on-a-pull-request) · [Navigation](#navigation) · [What the user sees](#what-the-user-sees) · [Length](#length) · [Check](#check)

## Steps

At any moment `node <skill>/scripts/pdf/kt.mjs next <work folder>` names the one step to do now and lists what is wrong. Run it again after every step. The order below is the usual one, not a rule: `next` looks only at what the folder holds.

1. **Plan the pages.** List every page: its title, what it says and its ready page or its blocks from [design.md](design.md#grid-and-composition). Read the titles in a row: they should tell the whole story on their own. Then read the blocks in a row: if most pages are tables and lists, plan again.
2. **Make the work folder**, outside the project's code:
   ```bash
   node <skill>/scripts/pdf/kt.mjs new <work folder> --repo <project>
   ```
   It holds only content. The blocks, the grid and the checks stay in the skill, so a page cannot be repaired by weakening a check.
   - `theme.css`: the project's fonts and corner radius. No colours.
   - `project.json`: title, author, language, the brand `colors` ([how to choose](design.md#colours)), logos, the made-up `example`, the `parts` of the module with their icon and colour, the `terms` with the names not to use for them, the `scope` (every file the document must explain) and the `facts`.
   - `formats` in `project.json`: `["html"]`, unless the user asks for a PDF, see above.
   - `versions` in `project.json`: `["full", "short"]`, or only one of them if the user wants one.
   - `short.mjs`: the pages of the short version, see [The short version](#the-short-version).
   - `pages.mjs`: the pages. The sample in it shows the blocks in use; replace all of it. A long document can have one file per chapter, imported here.
   - `art/`: the illustrations, one SVG of 802×696 for the cover and each chapter.
3. **Agree on the style.** Read [design.md](design.md) first.
   - No reference: build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Make it with `kt.mjs sample`, show it and **wait for the answer**.
   - Reference given: take the style from it and skip the sample.
4. **Collect the evidence** before writing, see [Evidence](#evidence). Start with `kt.mjs survey`.
5. **Build** chapter by chapter. After each one run `kt.mjs check` and fix every problem it lists.
6. **Look** at the pages: `kt.mjs look`, then see [Check](#check).
7. **Let somebody else read the texts**: `kt.mjs read`, see [voice.md](voice.md#reading-by-somebody-else).
8. **Write the short version** when the full one is ready, and check it with `kt.mjs check --short`.
9. **Finish** with `kt.mjs build`. It writes everything that `formats` and `versions` ask for, or nothing, and only when nothing is wrong. Never hand over another file.

| Command, run in the work folder | What it does |
|---|---|
| `kt.mjs next` | The one step to do now. Says "Nothing is left" when the result is made from the pages as they are |
| `kt.mjs survey` | The endpoints, tables, settings, tests and libraries a script finds in the module |
| `kt.mjs read` | The texts nobody has read yet, without the layout. `--answers <file.json>` puts the new wordings into the pages |
| `kt.mjs logic` | Which rules of logic were tested on the pages, how often, and what breaks them |
| `kt.mjs check` | Every check except completeness. Use it after each chapter |
| `kt.mjs look [12-20]` | Draws the pages as pictures, and sheets of 12, in `out/look` |
| `kt.mjs prove <name> --in <folder> -- <command>` | Runs a command and records the result in `proofs/<name>.json` |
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

- `tree(null, {from: ['read']}, {notes: {'': 'the board and the tasks', connection: 'access to other services'}})` stands right after the size of the module and before the first file is named. The short version has it too.
- The folders and files come from the commit. You write only `notes`: two to six words for every folder, what it holds.
- Files to read first (from `firstFiles`) get the colour of their part. Files the document talks about are dark, the others grey. If there is no room, quiet files are counted: "12 more". A module with many folders shows the count in the row of the folder. No folder is ever left out: if they do not fit, the check says so.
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
- An icon says the same as the title beside it, and a logo stands only beside the name of its brand.
- Arrows do not cross. Different things on a page have different icons.
- The bars of a chart add up to the number in its title, and "half" in a title is a half in the bars.
- One name means one number: a fact called `tables` counts all tables of the module.
- Something bad has a mark: a current problem, meant, not clear or already repaired.
- A failure shows a failure, in the order of time. A ranked list goes from the worst down.
- The tree of files comes after the size and before the first file to read.
- The whole comes before the details, and the usual path before the failure.

If a page is right another way, give the reason in `style` of `project.json` under its title.

## Structure

The cover, the contents, seven chapters, the answers to all questions, the index.

1. **Purpose and size.** What the module does, its place in the system, what it does NOT do, a glossary, the [stack](#stack), the numbers (files, lines, tests, tables, endpoints, integrations), [the tree](#the-tree) of the code and at most 10 files to start with.
2. **User scenarios.** Real screenshots, see [What the user sees](#what-the-user-sees): where the module comes into play and what the person sees when it fails.
3. **Black box.** Endpoints and when they are called, contracts and errors, events, background jobs, tables and what one row means, an "operation × table" matrix.
4. **Internals.** A class map, the main classes and methods, the path of a request and of an event, who calls the module from outside, recurring patterns, a reference list of the remaining files.
5. **Rules and failures.**
   - What is guaranteed and where that is enforced; what is NOT guaranteed.
   - States, and the reasons behind decisions.
   - A "what happens if" table with a verdict: holds / needs hands / breaks.
   - One page per serious failure: four steps in time, why it happens, what it threatens.
   - Diagnosis from a complaint, with ready database queries.
   - Security, and where the module is heading.
6. **Reading the code.** 5–8 main methods: real code, numbered lines, notes beside them, what is easy to break. Which tests to read first.
7. **Practice.** Commands, breakpoints, three exercises (find, explain, change), checklists for common changes, one overall priority list, questions for the team, a final check of the five skills.

Every chapter has:

- **An opener.** On the left the title, the chapter's one idea and three things the reader will be able to do; on the right the illustration.
- **An honest assessment** as the second-to-last page, 6 findings. Each has a verdict (good / could be better / should change), the consequence, what to do and whose opinion it is. In chapter 7 the priority list replaces it.
- **Three questions** as the last page. They test applying the material, not remembering it.

## What the user sees

A developer understands a change faster when they see it. Two ready pages show it:

| The code | Page | What it shows |
|---|---|---|
| Changes a screen, a style, a letter | `beforeAfter` | The component before and now, with a number on every change |
| Gives an answer that a screen shows | `screenData` | The page is split in half: the component on the left, the endpoint's JSON on the right, an arrow from every field to its place |

The survey finds both cases: files that draw something, and endpoints whose path stands in the code of a screen. The strict check then asks for the page. Two settings of `project.json` help it:

- **`frontend`**: the folder of the repository with the screens, if it is another one, like `"../web"`.
- **`base`**: for a pull request, the branch or commit it started from, like `"origin/main"`. Then every changed look needs `beforeAfter`, and every changed endpoint that a screen uses needs `screenData`. Without `base`, one page for the most important screen is enough.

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

- **10–20 pages**, with the cover, the contents and the answers. No chapters, no index.
- **First page: `essentials`**, the whole module in six texts: `purpose`, `flow`, `start`, `sure` (what is guaranteed), `breaks` (the known problem), `before` (what to know before a change). Titles and icons are fixed. Somebody who reads only this page already knows the main thing.
- **Then the best pages of the full version**, taken over with `reuse('id')`: who talks to whom, the words, the stack, the tree of the code, the main path, the one function to know, the main failure, the complaints or the priorities. Give such a page an `id` in `pages.mjs`. A page is never copied, so the two versions cannot disagree.
- **Last page: three questions** about the main thing, not taken from the full version. Their answers are added by themselves.
- **How to choose a page**: would a newcomer make a mistake or get lost in the first week without it? If not, leave it out. Rare cases, reference lists, all endpoints and all classes stay in the full version.
- A page that needs a chapter of explanation first is the wrong page. Make a simpler one for `short.mjs`.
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

The full version: up to 15 files, 45–65 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

## Check

`kt.mjs build` refuses to make the document while any of these is wrong:

- **Truth**: code, names, numbers and proofs, as described in [Evidence](#evidence).
- **Completeness**: seven chapters of at least four pages, an assessment second to last and three questions last, findings that are not only praise, a map, a sequence, steps, a matrix, numbers, five code pages, its own illustration for each chapter, every file of the scope named, enough pages, nothing left from the sample.
- **The short one**: 10 to 20 pages, `essentials` first, a map, the main path, code, a failure and three questions, no page twice, every word explained in it.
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

Checks of two kinds. **Truth, reading and completeness** have no exception: fix the content. **Form** has a way out with a reason, because a page can be better another way: `ownDesign` for a ready page, `style` for a title that names a topic or a sentence with many names from the code, `leaveOut` for what the reader does not need. A reason is a sentence about this page, not "it is fine".

Fix a problem in the content. Never change the skill to make a message go away. If a check itself is wrong, tell the user.

**What no script can see** is your part:

- Do the words for a picture say what matters in it? A script only sees that they are there. Passing the checks does not make the document conform to WCAG.
- Is every sentence true? A script knows that a method exists, not that it does what you wrote. Read the text beside the code once more.
- `kt.mjs look` remembers which pages it drew. `next` and `build` name the pages that changed since. They cannot know whether you looked.
- Look at every page at full size, then at the sheets of 12: do the pages differ, is there air, does the eye find the main thing? After fixes, look at the changed pages again.
- Read the titles in a row, then the texts aloud.
