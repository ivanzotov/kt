# PDF

The result is **one PDF** with seven chapters.

Contents: [Steps](#steps) · [Evidence](#evidence) · [Stack](#stack) · [Structure](#structure) · [Navigation](#navigation) · [Length](#length) · [Check](#check)

## Steps

1. **Plan the pages.** List every page: its title, what it says and its ready page or its blocks from [design.md](design.md#grid-and-composition). Read the titles in a row: they should tell the whole story on their own. Then read the blocks in a row: if most pages are tables and lists, plan again.
2. **Make the work folder**, outside the project's code:
   ```bash
   node <skill>/scripts/pdf/kt.mjs new <work folder> --repo <project>
   ```
   It holds only content. The blocks, the grid and the checks stay in the skill, so a page cannot be repaired by weakening a check.
   - `theme.css`: the project's colours, fonts and shapes. The only file with style.
   - `project.json`: title, author, language, logos, the fixed words in the language of the PDF, the `parts` of the module with their icon and colour, the `terms` with the names not to use for them, the `scope` (every file the PDF must explain) and the `facts`.
   - `pages.mjs`: the pages. The sample in it shows the blocks in use; replace all of it. A long PDF can have one file per chapter, imported here.
   - `art/`: the illustrations, one SVG of 802×696 for the cover and each chapter.
3. **Agree on the style.** Read [design.md](design.md) first.
   - No reference: build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Print it with `kt.mjs sample`, show it and **wait for the answer**.
   - Reference PDF given: take the style from it and skip the sample.
4. **Collect the evidence** before writing, see [Evidence](#evidence).
5. **Build** chapter by chapter. After each one run `kt.mjs check` and fix every problem it lists.
6. **Look** at the pages: `kt.mjs look`, then see [Check](#check).
7. **Finish** with `kt.mjs build`. It writes `out/result.pdf` only when nothing is wrong. Never hand over another file.

| Command, run in the work folder | What it does |
|---|---|
| `kt.mjs check` | Every check except completeness. Use it after each chapter |
| `kt.mjs look [12-20]` | Draws the pages as pictures, and sheets of 12, in `out/look` |
| `kt.mjs prove <name> --in <folder> -- <command>` | Runs a command and records the result in `proofs/<name>.json` |
| `kt.mjs sample` | `out/sample.pdf`, stamped SAMPLE |
| `kt.mjs build` | The strict check, then `out/result.pdf` |
| `kt.mjs compare <old.pdf>` | Which pages look different from an earlier PDF, side by side in `out/compare` |
| `kt.mjs grid` | Draws the grid over the pages. Look at it once after changing the font |

## Evidence

The PDF is made for one commit, and the checks compare it with that commit.

- **Code** is never typed. `code({file, lines, marks})` reads the lines from the file, and gaps become an ellipsis.
- **Names** in code type, and names like `OrderService` or `order_id` in a sentence, must exist in the project. A name from outside goes to `notInCode` with the reason.
- **Numbers** come from `facts`: a command that counts them in a clean copy of the commit. In a text write `{files}`. A number from elsewhere goes to `numbers` with the reason.
- **"Confirmed by running"** needs a proof. Record it with `kt.mjs prove` and name it on the page. A failed command proves nothing, and neither does a run on another commit. A command shown without a proof gets the mark "not run".
- **Every page says where its claims come from**: `from` is `run`, `read`, `doc`, `plan` or `idea`. An assessment says it for each finding.
- **Arrows** of a sequence or a map name the file of each side (`file`, or the fifth item of a column). A call like `` `save`: the order `` must be in the file of the caller. A drawing of classes lists its arrows in `calls`.
- **Who changes which table**: `operations` gets the place of the queries for every row in `code`, for example `OrderService.js#pay`, and every mark is compared with them. List the functions that hold the queries, not the ones that call them.
- **"Should change"** needs evidence: a proof, or `at`: `File.java#method`, `File.java:31` or a link.
- **What a script cannot follow** (a trigger, an event, a cascade) goes to `indirect` as `"From > To": "reason"`.
- **Words**: a page that explains a term says so: the glossary by itself, another page with `explains: ['Term']`. `terms` gives for each `instead` (other names not to write) and, if the word is used earlier, `known` (why the reader understands it).
- **Files left out** of the PDF go to `leaveOut` with the reason.

A reason is read by people. Do not use these lists to silence a mistake.

## Stack

A page in the first chapter, made with `stack`, right after the glossary. A newcomer sees what they have to know and where to read about it. More than nine items make two pages: standards, approaches and tools first, libraries after.

- **Name four kinds**: tools and services (Stripe, Redis), libraries (React, Hibernate), standards and protocols (OAuth 2.0, OpenAPI, WebSocket) and approaches (idempotent requests, event sourcing, a row lock). Libraries are found in the imports, standards in addresses, parameters and settings, approaches only by reading the code.
- **Two sentences each**: `what` it is, for somebody who hears the name for the first time, and `here`, what this code does with it. "Used for the database" says nothing.
- **One link** to its own site, or to the text of the standard. The build opens every link.
- **`seen`** is a piece of the code that proves it, for example `code_challenge` for OAuth 2.0. Outside the module write `package.json > "react"`.
- Every library the module imports (Java, Kotlin, Scala, JavaScript, TypeScript, Python and Go are read; check others yourself) is on the page or in `notInStack` with the reason. Leave out what the reader does not need to know, such as a logger.
- **For a pull request** show what the change touches, and mark with `added: true` what it brings into the project.

## Structure

The cover, the contents, seven chapters, the answers to all questions, the index.

1. **Purpose and size.** What the module does, its place in the system, what it does NOT do, a glossary, the [stack](#stack), the numbers (files, lines, tests, tables, endpoints, integrations) and at most 10 files to start with.
2. **User scenarios.** Real screenshots: where the module comes into play and what the person sees when it fails.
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

## Navigation

Nobody reads 80 pages in a row twice. The second time the reader looks for one thing, so everything leads somewhere:

- **Cover**: the title, the project, the date and the commit the PDF describes. The code moves on, and the reader must see how old the text is.
- **Contents** right after the cover: every chapter and every page title with its number, all clickable.
- **Bookmarks** in the side panel of the PDF viewer: chapters, with their pages inside.
- **Footer** on every page: the chapter name leads to the chapter opener, the word "Contents" leads back to the contents, then the page number. Count the cover as page 1, so the printed number equals the one in the viewer.
- **Links in the text**: "see chapter 4", the questions and their answers in both directions, web addresses. The file name above a code block opens that file in the repository at the described commit, if the repository has a web page.
- **Index** at the end: classes, endpoints, tables and other names from the code, in alphabetical order, with clickable page numbers.
- **Document details**: title, author, subject with the date and commit, language.

All of this is made for you, also the chapter numbers, the numbers of the questions and the pages with the answers. Never type a page number by hand. In a text, link to a chapter with `[chapter 4](#ch4)` and to a page with the `id` you gave it.

## Length

Up to 15 files, 30–40 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

## Check

`kt.mjs build` refuses to make the PDF while any of these is wrong:

- **Truth**: code, names, numbers and proofs, as described in [Evidence](#evidence).
- **Completeness**: seven chapters of at least four pages, an assessment second to last and three questions last, findings that are not only praise, a map, a sequence, steps, a matrix, numbers, five code pages, its own illustration for each chapter, every file of the scope named, enough pages, nothing left from the sample.
- **Access** (from WCAG 2.2, as far as a script can see): text has contrast 4.5 and arrows 3. Every picture, diagram and mark has words. Colour is never the only sign, and the colours of the parts differ for colour-blind people. Blocks are read in the order they are seen. A link says where it leads.
- **Wording**: at most 20 words in a sentence, no officialese (`wording.json`, English and Russian). One name for one thing, and no word before its explanation.
- **Claims**: arrows between files, the table of who changes what, and the evidence of every "should change" are compared with the code.
- **Stack**: a logo and a working link for each item, a trace in the code, no imported library forgotten, standards and approaches named.
- **Consistency**: icons from the fixed set, one icon and colour for each part, ready pages for the usual topics.
- **Text**: the language, secrets, real email addresses, unfinished marks, emoji, the contrast of the colours.
- **Layout**: grid, rhythm, overflow, half-empty panels, arrows through blocks, torn names, screenshots cut through text, too many tables or pages without a picture.
- **Navigation**: links, bookmarks, contents, embedded fonts, text that can be copied.

Fix a problem in the content. Never change the skill to make a message go away. If a check itself is wrong, tell the user.

**What no script can see** is your part:

- Do the words for a picture say what matters in it? A script only sees that they are there. Passing the checks does not make the PDF conform to WCAG.
- Is every sentence true? A script knows that a method exists, not that it does what you wrote. Read the text beside the code once more.
- Look at every page at full size, then at the sheets of 12: do the pages differ, is there air, does the eye find the main thing? After fixes, look at the changed pages again.
- Read the titles in a row, then the texts aloud.
