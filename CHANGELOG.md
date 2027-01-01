# Changelog

## 0.21.0

The texts were too short. A page said "the request is checked" and showed "a row in `payments`", and the reader could not tell who sends the request, what it is about and where that table is. The writer knew it, and no check asked for it.

- **Every page begins with a lead**: two or three sentences under the title that say who acts, on what, when, from where and to where, and how the page follows from the one before. Every card asks for it. The pages without a card (the symbols, the size, the questions, the answers, the cheat sheet) have one that is always the same.
- **Every piece of data says what it is**: who sends it to whom and when, or which table of which database it is and what one row stands for. On the page of an endpoint the lead says it.
- **More room for text.** A page is one row higher, 1536×960, so the lead takes nothing away from the content. In a tile with a long text the sign goes beside the title. Most explanations have up to a third more room. All limits are measured again, in English and Russian.
- **The reader who goes through the pages in their order** now also names every place where they cannot tell who does what, to whom, or where something is kept. `build` waits until each is answered.
- **Every arrow of a map touches its boxes.** An arrow between two neighbours could be drawn above them, and no check saw it.
- The rules for the texts say it, with examples of bad and good: clear comes before short.

### Work folders from before

- Every card of a page needs the new field `lead`, and every piece of data the new field `about`. `next` names them.
- A piece of data has up to six lines, not eight. The line that says what it is takes the room of the other two.
- Pages written by hand stay as they are. `check --advice` names those without a lead.

## 0.20.0

The reader of a page knows only the pages before it. Until now a script compared only the 5 to 8 words of the glossary with their first place, and products, protocols and names of the project came without a word about what they are.

- **A reader goes through the pages in their order** (`kt.mjs follow`) and names every word that is not explained yet, in the full and in the short version. `build` waits until each of them is explained on the same page or an earlier one. "No room" is no reason.
- **The glossary explains more**: up to 12 words, also the services, products and protocols outside the module, with up to 150 characters for each. Its card lists the names the other cards already use. Long ones take two pages.
- **The technologies stand right after the glossary**, before the map that names them.
- **Every card says it**: a name that no earlier page explains gets a few words where it stands. The first page of the short version, which comes before the glossary, says what a thing is before it names it.
- **A little more text on a page.** Many fields of the cards have up to a quarter more room, for the reason and for what a word means. All limits are measured again. Where a page was full, they stay.

### Work folders from before

- A folder whose test on a newcomer is finished needs no reading in the order. Every other one gets this step from `next`.
- A glossary of more than six words with long meanings now takes two pages.

## 0.19.0

- **A lesson about a technology is as deep as the technology.** The card `topics` splits it into the topics a developer meets at work, and each topic becomes a chapter of its own: how it works, how it is set up, what to try, what to look up, what goes wrong. Without a limit of pages a lab with many sources needs at least eight topics. Every chapter has something to try, code or a mistake, and its own questions at the end.
- **The full version has at most 100 pages**, for code and for a technology. Whoever wants more says so ("300 pages", "no limit"), and `pages` of the first card takes it. The card `topics` counts how many topics have room, the plan of a topic how many pages, and what stays out is told at the end.
- **The full version takes an exam as well.** Until now only the short one was tried out. A second reader gets the whole text of the full version, answers from it with the number of the page, and names contradictions, unexplained words and steps that cannot be followed. A lesson gets 20 questions. `build` waits for a decision about every incomplete answer and every place where a reader stumbled.
- **An icon shows the thing its title names.** 0.18.0 put a number wherever no word of the title decided, so whole pages had numbers in the place of icons. Now the last card, `icons`, asks for these titles by name, one choice counts on all pages, and the check refuses a number that is not a rank or a mark on a screen. The words that choose icons are better in English and Russian.
- **An icon stands in the middle of its square.** On the page about the choice a rule for text moved it to the top. The check now measures every square and names the page.
- **The illustrations show the subject.** 0.18.0 drew the same boxes for everything. The new kit has recognisable objects, chooses them by the names of the parts or by the card, and has a scene of its own for every chapter.
- **A link beside a question does not give the answer away.** Its text was the title of the page with the answer.
- **Nothing sticks together.** The step cards of a failure page ran into the tiles below, and the line under a title touched it. The limits of eight fields are measured again.
- A place in the documentation is named by its nearest heading, never cut with "…". A heading that is only a number, or stands on several pages, gives way to the title of the page.
- **A long document stays easy to look through.** A table on several pages has one line in the contents, the index lists names and not numbers or single lines of a file, and the line at the bottom keeps to its place with 27 chapters. The check reports a line at the bottom that does not fit.
- **A step to the next page is quick in a long document.** With 476 pages it took 640 ms, now 46 ms: two rules for every page looked through the whole document. The build can also try out more than 200 pages, where Chrome used to stop it.
- A new wording from the language reader no longer cuts a page off from its card.
- The rows of a table have the same height, and the script counts the lines before it divides a table over pages.
- The names in a sequence with more than three participants keep away from their frames, and the check measures it.
- What is not clear about a technology no longer sends the reader to "the team".
- The steps of the run change sides, so that five pages in a row do not look the same, and the check says when three pages with code stand alike.

- **A lesson about a technology has two versions again**, as everything else: a short one of about 20 pages and the full one, in one file with the switch. 0.17.0 made only the full one. The short version takes its pages from the full one and asks for three questions more.
- **Two versions without a wish, everywhere.** The first card took the short version alone for a pull request and for up to ten files, against what the skill promises. Now an empty field means both, and `full` or `short` makes only that one. `full` alone was not possible with the cards before.
- A question of the short version sends the reader only to a page that the short version has.
- A document with the short version alone keeps the pages its cheat sheet repeats.

### Work folders from before

- A full version of more than 100 pages needs `"pages": "all"` in `cards/start.json`, or `"maxPages": "all"` in a `project.json` without cards.
- A test on a newcomer that is finished stays as it is.
- `next` asks for the topics and for the icons that are open. A part whose name decides no icon needs `icon` in `cards/start.json`.
- A folder about a technology that has only the full version stays as it is, and `next` says how to get the short one: `"versions": "both"` in `cards/start.json`.

## 0.18.0

The document now teaches, not only tells. Each of these has one job for the reader.

- **A question before every chapter.** The reader guesses first, and a page of the chapter answers. That page says so and leads back.
- **Wrong beliefs put right**: a page with what newcomers think, what is true and where it is seen. If no source says that people think so, the page is marked as a suggestion.
- **Questions come back.** A question names the page that answers it, and the reader gets there with one click. From the third chapter on, one of three asks about an earlier chapter.
- **A comparison** with something everybody knows, always with the points where it stops being true. One at most, and the card takes a reason if none helps.
- **Quotes.** The words of a comment or of the documentation can stand in the place of your own. The build compares them with the source letter by letter.
- **A mistake beside the right lines**: how not to do it, the real code, what goes wrong and the rule.
- **A cheat sheet** closes the last chapter: the commands, the limits and what to do when something breaks. A script makes it from the other cards, and it may only repeat what earlier pages say.
- **A way from question to question** for the page "when to take it": give every choice but the last a question.
- With the cards a script decides which kind of page an answer becomes.
- **The short version keeps its length.** With many steps and ideas the cards made 21 pages, and nothing a card could say brought them under 20. Now the scripts leave the second view of the failures and the ideas after the second one to the full version, and a change with a long run may have up to 24 pages.

### Work folders from before

- A folder with cards gets new questions from `kt.mjs next`: for every chapter, the wrong beliefs, the comparison, the mistake.
- Pages written by hand need three things before `build`: `ask: [question, id]` in every `chapter(...)`, a `myths(...)` page or a reason in `noPage`: `{"myths": "..."}`, and a `sheet(...)` page or a reason in `ownDesign`.
- A hint of a question in words still works. `check --advice` proposes the link.

## 0.17.0

- **Learn a technology**: `/kt Keycloak`. A lesson of seven chapters: what it is for and when to take something else, one real run, the ideas behind it, building blocks and settings, limits, failures and safety, scripts that work, practice. What it says comes from saved pages of the official documentation and from commands that were run in a small lab, not from memory. If your project uses the technology, the document shows where and how.
- **Cards**: a guided way that does not depend on the model. `kt.mjs next` asks one question at a time, says what to read and how much fits, and checks the answer at once. The scripts draw the pages, choose the icons and place maps and arrows, so every card at its limit still fits on its page.
- **The cards are a floor, not a ceiling.** A page changed by hand stays as it is, a new one may stand between the others, and whoever wants to write all pages by hand still can.
- **A reader who only nods is noticed.** Some texts in the list for the comparison are false on purpose. If one of them is called "ok", the answers around it are not taken.
- The contents fit on one page more often: the pages with answers share one line.
- A run of the code before a change may stand beside a run of the new code.
- A reader of the facts may add a word to a place, like `Shop.java:12 (the lock)`. The answer is taken.
- A module without endpoints or tables needs no page about them, and no matrix.
- A long name on an arrow of a sequence no longer covers the arrow.
- Three pages in a row may look alike if each shows another piece of code or data. A table that goes on over several pages counts once.

## 0.16.2

- **Code on a page stays as it is in the file.** The HTML gave `id="app"` in a piece of code a new name when a page showed HTML. Now only the tags of the page are changed.
- **The main guarantee is tried on its nearest exception.** The reader of the facts takes the same failure just before and just after the decisive step, and the test on a newcomer asks about it.
- **The local start says what it proves**: what is replaced, where the failure is introduced and what can be observed.
- The example of the README says when a second click gets the same order, and that the local shop has no list of payments.

## 0.16.1

- **The run is really a run.** The build stops when it has only one page, or when a step shows no data or does not say where in the code it happens.
- **A pull request shows both results.** Mark the steps with `result: 'before'`, `'after'` or both. If there was nothing before, give the reason in `noPage`: `{"before": "..."}`.
- **Both versions tell one story.** A page with a `role` stands in `pages.mjs`, and the short version takes it over.
- **Repeats and amounts count as limits**, not only spans of time: "5 attempts", "at most 20 orders".
- The README says what the comparison with the code and the test on a newcomer cost.

## 0.16.0

- **A new structure.** The short version tells how the system works before it shows where the code is: the map, one real run step by step with its data, two to five ideas with their reasons, the code, what goes wrong, the local start, frequent changes. Every page of this story has a `role`. The build stops when a role is missing or, in the short version, stands in the wrong place.
- **A pull request needs a page about silent stops**: every place where the work ends and the user is not told. In a trial on a real pull request no reader could answer the question about them.
- **One page for the limits** as soon as the texts name three or more different spans of time. This page and the silent stops may be left out for a reason in `noPage`.
- **Every text is compared with the code** by somebody who has not written it: `kt.mjs facts`. The build waits until nothing is wrong or unsure.
- **A test on a newcomer**: `kt.mjs newcomer` prepares questions, a control reader, a reader who has only the document, and a grader who does not know whose answer is whose. Every incomplete answer needs a correction or a reason.
- **A record proves something only with `--expect`**: the words that only the right result prints. Values on a page are compared with the record, and `…` marks what is left out.
- A check no longer removes a finished document that nobody has touched since. If the pages are newer, it says that the old one is gone.
- The reader of the texts sees the verdict of every finding.
- `…` may stand anywhere in a JSON: `{"order": 1042, …}`.
- Clearer messages: the leftovers of the sample are all named, `survey` says which `scope` it looked at, and a helper script belongs beside the work folder.
- `beforeAfter` has room for three changes under wide pictures.
- Advice no longer stops a build. An icon that fits the text but not the title is shown by `check --advice`.
- A name that must not be used is found in all its Russian forms and in no other word.
- The tree names every file whose code is explained and every file to read first.

### Work folders from before

A finished document stays as it is. To build a folder of 0.15 again:

1. Name what each record proves, without running it again: `kt.mjs prove <name> --expect '<words of the output>'`. The message of the check gives the command.
2. Give the pages their `role` and add those that are missing, see Structure in `references/document.md`. For a pull request set `base` in `project.json`.
3. Run `kt.mjs next`. It asks for the comparison with the code and for the test on a newcomer. `kt.mjs newcomer --skip '<reason>'` leaves the test out, and the hand-over says so.

## 0.15.2

- A document of 100 pages and more passes the check of its contents: the column of the page numbers grows for three digits. Shorter documents stay as they are.
- The tree shows only the end of a long path at the top of its second column. Before, a deep folder ran over itself there, and no check said so. A name in the tree that is too long now leaves its row, and the check of the layout finds it.

## 0.15.1

- The skill works in Codex as well: `$kt` there. The README says how to install it.
- Chrome does not start inside the sandbox of an agent. A command that needs it now says so and asks to be run outside the sandbox. Before, it only said that the command had failed, or that Chrome did not start.

## 0.15.0

- The engine of the document can serve other skills. What makes it a knowledge transfer now stands in three files: the command `kt.mjs`, `profile.mjs` and `complete.mjs`. The other files of `scripts/pdf/` name no skill.
- Nothing changes in a document: the example of the README came out with the same pages, pixel for pixel, and the same messages.
- A skill that plans a change may show a screen that is not built yet, as a sketch with a mark on the picture. kt refuses one: it shows only screens that exist.
- The HTML check no longer says that the font for code does not load when a document has no code at all.
- `next` works in a folder that has only the short version and no `pages.mjs`.

## 0.14.1

- The tree shows every folder of a module with many of them, up to 29. The number of files stands in the row of the folder, and the rows that are left show the files to read first. Before, the last folders were missing without a word, and such a module could not have a short version.
- If even the folders do not fit, the check names those that are missing.

## 0.14.0

- Something that sounds bad now says what it is: "Current problem", "Intended", "Not clear if intended" or "Already repaired". The mark stands under the title of a page, or beside an item, a panel or a note to the code.
- "Intended" needs the place where it was decided. If nobody has said it, the mark is "Not clear if intended".
- The check stops on a failure page, on failing steps and on every item marked as bad without such a mark.
- The second reader can answer "?" when a text does not show whether it is a problem or meant. The text then stays unread until the page says it.

## 0.13.3

- Texts wrap again in the preview of GitHub. The mark of the open page had the same name as the label of an arrow, so after the first click no text on any page could wrap, and long lines of the contents ran over each other.
- The browser check finds a text that leaves its block in every mode, not only on a phone.
- The logo on the cover keeps its shape in a narrow window, and the check measures it.

## 0.13.2

- `firstFiles` works for a module with four parts: two rows with two files each, without a note. Before, such a page never passed the check of sizes.
- A reason in `style` is accepted for a page that stands only in the full version. Before, the check said that no page has this text.
- The example of the README has the full version too, next to the short one.
- The guide names the real length of a full version for a small module: 45–65 pages.

## 0.13.1

- The HTML shows the whole page with the margins of the PDF. Before, most of the margin was cut and the content stood close to the edges. The browser check now measures it.
- The contents stand beside the page from a window of 1360 px, so the text stays large enough.

## 0.13.0

- **What the user sees is shown.** Two new ready pages: `beforeAfter` for a changed look, and `screenData` for an answer of the backend. The second one is split in half: the component on the left, the endpoint and its JSON on the right, an arrow from every field to its place.
- `kt.mjs screen` records a component from the running app: the picture, the place of every text and the real answer. Arrows are drawn from this record, nobody measures a picture by hand.
- The survey finds files that draw something and endpoints that a screen uses, and the strict check asks for the pages. `frontend` names another repository with the screens, `base` tells where a pull request started.
- Checked: the value is on the screen, the component uses the field, the record fits the endpoint and the commit, arrows do not run through texts, the picture shows no real e-mail address.
- `kt.mjs survey` works in a new folder before the first check.

## 0.12.0

- **HTML by default.** `/kt` makes one interactive file with the short and the full version. A PDF or a video is made only when the user asks for it.
- One page at a time: arrows, keys, contents, a search through all pages, answers that open in place, notes that light up with their code. It works on a phone.
- Made for the Artifacts tab of a GitHub pull request: one file, nothing from outside, and everything important works without `<script>`, which that preview does not run. `build` prints the command, the skill asks before it publishes.
- `sample` and `build` open the document in a preview with GitHub's rules, on a phone and in a browser, and go through every page.
- Fonts and screenshots are cut down to what is used. A letter the project's font does not have is an error.
- `formats` in `project.json`: `["html"]`, `["pdf"]` or `["html", "pdf"]`. Older work folders make HTML now; add `"formats": ["pdf"]` for a PDF as before.
- `references/pdf.md` is `references/document.md` now.

## 0.11.0

- The icon follows the title: the skill chooses it from the words of the title or the ending of a class name, and refuses one that fits only the text below. A logo needs its brand in the title.
- A new page, `tree`: the folders and files of the module from the commit, before the first file is named, in both PDFs. The files to read first have the colour of their part.
- The caption above code shows the path from the folder of the module.
- Older work folders need a `tree` page with a few words for every folder.

## 0.10.0

- Voice: neutral documentation instead of a story. New guide `references/voice.md`, checks for programs with a will, "we", fragments and riddles.
- `kt.mjs read` gives all texts to a second reader and puts the new wordings into the pages. A PDF is not built from texts nobody else has read.
- The usual titles, the line on the cover with the reading time, table heads and all words of the engine are fixed, in English and Russian.
- Made-up people are introduced on a page of their own (`meet`), marked in the footer, and never appear in titles or general descriptions.
- Nothing touches or covers anything else: frames, icons, texts, labels and arrows are measured against each other. Icons beside bars no longer stick together.
- Logic that can be proved: `kt.mjs logic` tests colours, icons, parts, answers, sums, shares, order and crossing arrows, and says why.
- Highlights are neutral, so that the colour of a part means only this part.
- Older work folders: remove `words`, give `essentials` its six texts by name, write `null` for the usual titles, add `example` and `meet`.

## 0.9.0

- `kt.mjs survey` finds the endpoints, tables, settings and tests of the module. The PDF must show every endpoint and table, or give a reason.
- `kt.mjs next` names the one step to do now, from what the work folder holds, and knows which pages changed since they were last looked at.
- Typography: a fixed scale of seven sizes and three weights, quotes, dashes and non-breaking spaces set by a script, fonts checked for a file, a bold face and the letters of the language.
- New text checks with a way out by a reason (`style`): titles that name a topic, mixed endings, too many names from the code in a sentence. Abbreviations need an explanation.
- The rule for all checks is written down: truth, reading and completeness without exception, form as a default with a way out.
- `{files}`, `{lines}`, `{endpoints}` and `{tables}` are counted without a command.

## 0.8.0

- Colours are worked out, not chosen: from one brand colour comes the whole palette, always the same one. It keeps the hues apart and equally strong, the text readable, and the parts different for colour-blind people. Light and dark backgrounds both work.
- Illustrations use the palette by name, so they change with it. `kt.mjs recolor` converts an old one.
- `kt.mjs colors` prints a palette, also for the video.
- Logos that would vanish on the background are drawn in the colour of the text.
- Older work folders: remove the colours from `theme.css`, add `colors` to `project.json`, recolor the illustrations.

## 0.7.0

- By default two PDFs: the full one and a short one of 10 to 20 pages with the fifth that gives most of the understanding. Ask for only one and only that one is made.
- The short one takes over pages of the full one with `reuse`, so the two never disagree. It starts with a new ready page, `essentials`: the module in six sentences.
- `kt.mjs build` makes both or none. The other commands take `--short`.
- Older work folders need the new `words` and a `short.mjs`, or `"versions": ["full"]`.

## 0.6.0

- A ready page for the stack: tools, libraries, standards and approaches, each with its logo, what it is, what this code does with it and a link. What a pull request adds is marked.
- Every item needs a trace in the code, every imported library is shown or explained, and the build opens every link.
- Logos may also be files of the work folder, for technologies that simple-icons does not have.
- Older work folders need five new `words` and a `stack` page, or a reason in `ownDesign`.

## 0.5.0

- Accessibility checks based on WCAG 2.2: every picture, diagram and table mark has words that reach the PDF, arrows are visible, colours of the parts differ for colour-blind people, blocks are read in the order they are seen, links say where they lead.
- Wording checks: long sentences, officialese in English and Russian, two names for one thing, a term used before it is explained.
- Claims are compared with the code: arrows between files, the table of who changes what, and the evidence of every "should change".
- The checks run while the PDF is made. The repository has no CI.
- Older work folders need `terms` in `project.json`, `code` in `operations` and `at` in findings that should change.

## 0.4.0

- One command, `scripts/pdf/kt.mjs`, makes the work folder, checks, draws, proves and builds. It writes `result.pdf` only when no problem is left.
- The blocks and the checks stay in the skill. Pages are made only of ready blocks in allowed sizes, without HTML.
- Code is read from the files, numbers are counted by commands, names must exist in the project, and "confirmed by running" needs a recorded run on the same commit.
- The build refuses a PDF with a missing chapter, assessment, question or file, with secrets, real email addresses, a wrong language or pale colours.
- Ready pages for the 13 topics every PDF has: failures, code walkthroughs, assessments, priorities and others. All other pages are still built freely from blocks.
- A fixed set of icons, each with one meaning. Every part of the module keeps its icon and colour.
- `kt.mjs compare` shows which pages look different after a change in the skill, and `references/improving.md` says how to change it.
- Work folders made with 0.3.0 need their pages rewritten with the new blocks.

## 0.3.0

- Every PDF is built from a template in `assets/pdf` on one grid of 12 columns and 6 rows, with ready blocks for maps, sequences, steps, tiles, comparisons, code, endpoints and more.
- Pages have a vertical rhythm: baselines and boxes sit on 4 px lines, blocks on 24 px lines. `npm run grid` shows the lines.
- `npm run check` fails when something leaves the grid or the rhythm, a page is text only, a panel is half empty or there are too many tables.
- Icons are part of almost every block.

## 0.2.0

- The PDF has clickable contents, bookmarks, links between pages, an index of names from the code, and document details with the date and commit.
- `scripts/finish_pdf.py` adds the bookmarks and details, and checks the navigation.

## 0.1.0

- Makes a designed PDF or a narrated video about a module, pull request or task, whichever is asked for.
- Videos are in English with the Caramel-2 voice, which runs on the Mac.
- Colours, fonts and logo come from the project the skill runs in.
- Installs as a Claude Code plugin, with the `skills` CLI or with git.
