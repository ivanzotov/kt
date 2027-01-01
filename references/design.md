# Design reference

Rules for the HTML document and the PDF.

Contents: [Basics](#basics) · [Skills](#skills) · [Icons](#icons) · [Grid and composition](#grid-and-composition) · [Diagrams](#diagrams) · [Code](#code) · [Endpoints](#endpoints) · [Logos](#logos) · [Illustrations](#illustrations)

## Basics

- Take the look from the project, as described under "The project's style" in [SKILL.md](../SKILL.md).
- One page carries one idea, and the title states it.
- Each part of the module has its own colour, the same throughout the document.
- Prefer infographics to lists: system map, sequence, states, table relations, timeline, matrix, bars drawn to scale.
- Screenshots are real and use demo data. Crop only along the edge of a row or block, never through text or a button.
- Links in running text are underlined. In the footer, contents and index the place itself shows that they are links.

## Skills

Each skill has its own job:

| Skill | Job | Source on github.com |
|---|---|---|
| ui-ux-pro-max | Before layout: rules for type, tables, contrast | nextlevelbuilder/ui-ux-pro-max-skill |
| diagram-design | Every diagram; choose the right type first | cathrynlavery/diagram-design |
| isometric-drawing | The cover and every chapter opener | medhychabour/skills |
| impeccable | Type and grid checks (typeset, layout), polish at the end | pbakaus/impeccable |
| design-taste-frontend | Only to spot template-looking solutions | Leonxlnx/taste-skill |
| hallmark | Only to spot template-looking solutions | Nutlope/hallmark |

- Do not build pages from design-taste-frontend or hallmark.
- When rules conflict, the order is: this skill, the company's design system, the other skill. Ignore website rules (animation, mobile, hero section, photos).
- Run impeccable (detect), hallmark (sloplint) and diagram-design (verify_geometry). Fix what a reader would see.
- If a skill is missing, ask for permission to install it and read its scripts first. If nobody can answer, go on without it: draw the picture with a small script of your own, in the colours of `theme.css`, and say so in the hand-over.

## Icons

- Use **Phosphor Icons** (phosphoricons.com, MIT licence) for the whole document or video, even if the project has no icons or uses another set. The only exception is a company design system that prescribes its own icon set.
- Weight: `regular` everywhere. `fill` only for the state of a step (done, failed), `bold` only for small check marks.
- **The set is fixed**: `<skill>/scripts/pdf/icons.json` lists every allowed icon with its one meaning. Choose by meaning, also in a video. The check refuses any other.
- **The icon follows the title**, not the text below: the reader sees the two together. Write `null` (or leave `icon` out), and the skill chooses: the icon of the part, the logo of a brand in the title, the icon of the first telling word, or for a class the icon of its ending (`...Repository` a database, `...Test` a test). Name an icon yourself only when you have a better one. The check then compares it with the title. If a title has no telling word, the title is usually the problem.
- A thing that only this project has (a book, a parcel) goes to `icons` in `project.json` with its meaning.
- **Each part of the module** gets its icon and colour once, in `parts` of `project.json`. The check refuses another one next to its name.
- **A number is no icon.** It may only be a rank in `priorities` or a mark that is found again on a screen. If no word of a title decides, choose the icon by its meaning, or name the thing in the title. With the cards the last one, `icons`, asks for these titles.
- Never draw icons yourself, never use emoji, never mix sets. Brands get their logo, not an icon.

## Grid and composition

Every document is built on one grid, from ready blocks. HTML is not accepted, and a block takes only the sizes it is made for.

**The grid.** The page is 1536×960 with margins of 72. Under the title stands the **lead**, two or three lines. The content area always starts at 264 and has **12 columns and 6 rows**, 72 modules, all gaps 24. A block takes whole modules, and the blocks of a page fill all 72:

| Rows | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Height, px | 72 | 168 | 264 | 360 | 456 | 552 |

**The vertical rhythm** is 4/24. The page is 40 beats of 24 px: margin 3, title 2, the lead with its gaps 6, content 23, gap 2, footer 1, margin 3. A page without a lead stands in the middle.

- Every block starts and ends on a 24 px line.
- Every baseline, row, icon square and frame inside a block sits on a 4 px line, so texts in neighbouring blocks stand on common lines.
- Every line height is a multiple of 4. A line of code is exactly one beat.
- Each text is moved the last pixel or two onto its line, whatever font the project has.

**Distances** inside a block: 8 px in a pair, 16 px in a group, 24 px to the edge of a panel.

**Type**, size/line height, nothing in between: 104/104 cover, 56/60 chapter, 40/48 title and numbers, 24/32 heading, 20/28 text, 17/24 captions, 16/24 code.

**Ready pages** come first. The topics that every document has are arranged once and for all in `<skill>/scripts/pdf/patterns.mjs`. You give the content, and the blocks, sizes, icons and headings are set:

| Topic | Ready page |
|---|---|
| What the colours and marks mean | `legend` |
| The whole module in six sentences, first page of the short version | `essentials` |
| The made-up people and things, before their first use | `meet` |
| The folders and files of the module, right after its size | `tree` |
| Words with one meaning | `glossary` |
| What it is built with: tools, libraries, standards, approaches | `stack` |
| How big it is | `size` |
| Where to start reading | `firstFiles` |
| One endpoint | `request` |
| Who changes which table | `operations` |
| What it survives, where a person must help | `whatIf` |
| One failure in time | `failure` |
| From a complaint to the repair | `complaints` |
| A method with notes | `walkthrough` |
| What to repair first | `priorities` |
| A changed look, before and now | `beforeAfter` |
| Which field of an answer stands where on the screen | `screenData` |
| The assessment and the questions of a chapter | `assessment`, `questions` |
| What newcomers think and what is true | `myths` |
| A comparison with an everyday thing, and where it ends | `analogy` |
| What to keep at hand: commands, limits, first aid | `sheet` |

The strict check asks for the ones the skill expects in every document, and for the two pages with screens only when the user sees the result: see [document.md](document.md). If the module has no such topic, or another page explains it better, say why in `ownDesign` of `project.json`.

**All other pages are free**: the story, the maps, the scenarios, the decisions. Build them from blocks and look for the best picture of that one idea. **Choose the block by what the page says**, not by what is quickest:

| The page says | Blocks | Columns × rows |
|---|---|---|
| Who talks to whom | `map`, `note` | 12×5, 12×1 |
| In what order | `sequence`, two `tile` | 8×6, 4×3 each |
| What happens over time | `steps`, three `tile` | 12×3, 4×3 each |
| Limits, patterns | six `tile`; five are 4×3 three times and 6×3 twice | 4×3 each |
| Before and after, safe and not safe | two `panel` with a `list`, `note` | 6×5 each, 12×1 |
| What the user sees, a scenario without an endpoint | `shot`, `panel`, `note` | 8×5, 4×5, 12×1 |
| How the classes depend on each other | `drawing`, `note` | 12×5, 12×1 |
| Facts the reader compares by column | `table` | 12×6 |
| Which one to take, as questions with yes and no | `fork` | 12×6 |
| How not to do it and how the code does it | two `example` with `tone: 'bad'` and `'good'`, two or three `tile` | 6×3 each, 4×3 each |
| Why, in the words of the team or of the documentation | `quote` in the place of a `tile` | 4×3 |

Other combinations are fine as long as they fill the grid.

- **A table is the last choice.** Use it only when the reader compares values by column, at most 8 rows, with an icon in the first column. At most a quarter of the pages are tables.
- **Every page has something to look at** besides text: a diagram, a screenshot, code, a number or at least three icons. An icon stands in a tinted square at the start of a tile, step, row or diagram block.
- Never three pages of the same kind in a row. A map, a screenshot or a code page breaks up a series of tiles.
- Blocks with the same meaning have the same size. No panels inside panels, no small labels above titles.
- **Every page has a lead**, `lead` in its options: two or three sentences that say who acts, on what, when, from where and to where, and how the page follows from the one before. Every `example` has `about`: who sends the data to whom, or which table of which database it is and what one row stands for.
- A short text leaves the sign of a tile above its title. With a longer one the sign goes beside the title by itself, for the whole row, and the text gets two lines more.
- **Too much text? Split the page, do not drop facts or the surroundings** and do not shrink the type. Too little? Take fewer rows and add the block the page lacks: an example, a number, a consequence.

The check names the page and the block that break a rule. The options of every block are described above its function in `<skill>/scripts/pdf/kit.mjs`; read them before writing the first page.

## Diagrams

- For the order of actions between systems use a sequence diagram: time runs down, each system has its own vertical line.
- In the document use `map` and `sequence`: their blocks stand on the page grid. For another type of diagram, draw an SVG with the `viewBox` of its block and show it with `drawing`.
- Up to 9 blocks and 12 arrows. Beyond that, split into an overview and a detail diagram.
- Arrows are straight or right-angled, each with its own point on the block's edge. The label sits beside the line, not on it. Lines do not pass behind blocks.
- Calls are solid lines, responses and events are dashed. Only the main result gets a bright colour.

## Code

- Highlight all code, JSON, SQL and commands with a real library (the templates use Prism), not homemade regular expressions.
- Keywords, types, methods, strings, numbers and comments have different colours. Method, table and field names inside text are monospaced.
- A block shows the file name, the language and line numbers. Important lines have a background and a number, and the note with the same number stands beside them.
- Keep the project's indentation and mark omissions with an ellipsis.
- One method per page, up to 20 lines and 5 notes. A note is a short heading and one or two sentences, level with its line. If notes push each other away from their lines, make them shorter.
- Lines that fit, by rows of the block: 4 in 2, 8 in 3, 12 in 4, 16 in 5, 20 in 6.

## Endpoints

- One Swagger-like component for the whole document: a coloured method badge (GET blue, POST green, PUT and PATCH orange, DELETE red), a monospaced path, what it does and when it is called. Group by meaning.
- Main endpoints get their own page: request, response, error codes explained in human words, who has access. If the response depends on the role, show what is missing from it and why.

## Logos

- Put the official logo next to every product or company that has one (PostgreSQL, Redis, Docker, GitHub): at every mention in diagrams, tables and titles, and at the first mention on the page in running text.
- Look for a logo in this order: simple-icons, another open set (devicon, gilbarbara logos), the project's own site or its organization on GitHub. A file goes to `logos/` in the work folder, SVG if there is one, and into `logos` of `project.json` as `"OAuth 2.0": "logos/oauth.svg"`. Ask the user before downloading a file, unless they already asked for logos.
- Standards have logos too: OAuth, OpenID, JSON Web Tokens, OpenAPI, GraphQL.
- Never draw or distort a logo, and never put the logo of one product on another. If there really is none, use an icon and give the reason in `noLogo`.

## Typography

The sizes are fixed in the engine, and `theme.css` gives only the two fonts and the corner radius (0 to 24 px).

| Name | Size / line, px | Used for |
|---|---|---|
| cover | 104 / 104 | The title on the cover |
| opener | 56 / 60 | The title of a chapter |
| title | 40 / 48 | The title of a page, big numbers |
| lead | 24 / 32 | Headings inside blocks, questions |
| text | 20 / 28 | Running text |
| small | 17 / 24 | Labels, table heads, the footer |
| code | 16 / 24 | Code |

Three weights: 500 for code, 600 for labels, 650 for titles. Nothing is smaller than 16 px.

**The fonts** come as files: a package like `@fontsource-variable/inter` imported in `theme.css`, or `@font-face` with a file of the work folder. A font of the computer is refused, because another computer would make another document. The text font needs a bold face (a variable font has one) and the letters of the document's language.

**A script sets the small things**, so type plain characters:

- `"word"` becomes the quotes of the language: «word» in Russian, “word” in English.
- ` - ` between words becomes a dash, `...` an ellipsis.
- A number stays on one line with the word after it. In Russian a short word stays with the next one.
- A real `«`, `—` or non-breaking space that you type is kept.

**What you watch yourself**, and the check names:

- A title says what the page shows in at least three words and has no period. Reference pages (glossary, technologies, size, files, complaints, repairs, questions) have a usual title: write `null`. So has the line under the title of the cover.
- The words of the engine ("Cause", "Solution", "Contents") come from `scripts/pdf/words.json` in English and Russian. For another language translate all of them into `words` of `project.json`.
- Running texts in one kind of block all end with a period, or none does.
- At most three names from the code in a sentence. A list of names counts as one.

## Colours

Nobody picks colours by eye. `colors` in `project.json` gives what belongs to the project, and `colors.mjs` works out the rest:

```json
"colors": {"brand": "#2456c9", "page": "#faf8f3", "from": "tailwind.config.ts, primary"}
```

| Setting | What to put there |
|---|---|
| `brand` | The main colour of the project: buttons, links, the logo. A grey brand is fine |
| `page` | The background, light or dark. Leave it out if the project has none, or it is plain white |
| `also` | Up to three more colours of the brand, only if the project really uses them side by side |
| `from` | Where you found the brand colour, or that you propose it |

What the formula keeps, for every brand colour:

- **Harmony**: the parts of the module have nearly the same lightness and strength, and their hues stand far apart on the circle. A muted brand gives a muted palette.
- **Meaning**: green, amber and red are only for good, warning and bad. No part of the module looks like them, unless the brand itself does.
- **Reading**: text has contrast 4.5 or more on every surface where it is used.
- **Everybody**: people with red or green blindness can tell the parts apart.
- **Calm**: greys carry a trace of the background, and code uses the same few colours.

If the brand colour is too pale for text, such as yellow, it is made darker and keeps its hue. Do not repair a palette by hand. If it looks wrong, check whether `brand` is really the main colour of the project, and tell the user.

The brand is the colour of the first part. Highlights (`--accent`) are a dark neutral on purpose: in the colour of a part they would say that everything highlighted is about this part.

Names: `--accent` for highlights, `--a` to `--d` for the parts, `--good`, `--warn`, `--bad`, and for text `--ink`, `--text`, `--mute`.

## Illustrations

- The cover and every chapter opener have a vector isometric illustration (SVG, no perspective) made with isometric-drawing.
- Show the chapter's idea through familiar objects: a cabinet with sections, a safe, a conveyor with letters, a card index, a laptop. Each object stands for a real part of the system, connected the way the code connects them.
- The background of the page, thin grey lines of one weight, light grey faces. Only the module's parts have colour, the same as in the rest of the document.
- Write colours as names of [the palette](#colours): `var(--a)` for the lines of a part, `var(--a1)` to `var(--a3)` for its faces, `var(--g1)` to `var(--g5)` for grey faces and lines. A logo inside a picture stands in `<g data-logo="Stripe">` and keeps its own colours.
- Give objects the details of real things: handles, hinges, buttons, slots, screws. The main object is the most detailed.
- An object means the same thing in every chapter. Angle, line weight and scale stay the same too.
- Write the names of module parts on plates on the objects themselves. Label external systems beside them, with a logo. Labels cover nothing.
- Embed as vector, not as an image. Check each one at high zoom.
- No 3D renders, stock pictures or robots.
