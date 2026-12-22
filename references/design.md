# Design reference

Rules for the PDF. The video shares Basics, Skills, Icons, Diagrams, Logos and Illustrations; its sizes and layout are in [video.md](video.md).

Contents: [Basics](#basics) · [Skills](#skills) · [Icons](#icons) · [Grid and composition](#grid-and-composition) · [Diagrams](#diagrams) · [Code](#code) · [Endpoints](#endpoints) · [Logos](#logos) · [Illustrations](#illustrations)

## Basics

- Take the look from the project, as described under "The project's style" in [SKILL.md](../SKILL.md).
- One page carries one idea, and the title states it.
- Each part of the module has its own colour, the same throughout the PDF.
- Prefer infographics to lists: system map, sequence, states, table relations, timeline, matrix, bars drawn to scale.
- Screenshots are real and use demo data. Crop only along the edge of a row or block, never through text or a button.
- The footer shows the chapter, the progress, a link to the contents and the page number.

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
- If a skill is missing, ask for permission to install it and read its scripts first.

## Icons

- Use **Phosphor Icons** (phosphoricons.com, MIT licence) for the whole PDF or video, even if the project has no icons or uses another set. The only exception is a company design system that prescribes its own icon set.
- Take the SVG files from the npm package `@phosphor-icons/core`: `assets/regular/<name>.svg`, `assets/fill/<name>-fill.svg`, `assets/bold/<name>-bold.svg`. Download it into a temporary folder, not into the project's dependencies: `npm pack @phosphor-icons/core`.
- Embed icons as inline SVG so they stay vector and take the text colour (`fill="currentColor"`).
- Weight: `regular` everywhere. `fill` only for the state of a step (done, failed), `bold` only for small check marks.
- Size: 16–18 px in labels, 20–24 px in tables and notes, 26 px in diagram blocks, 32–56 px as the main icon of a column.
- One meaning, one icon, in every chapter. Never draw icons yourself, never use emoji, never mix sets. Brands get their logo, not an icon.

| Meaning | Icon |
|---|---|
| Browser, database, queue | `browser`, `database`, `tray` |
| Endpoint, event, background work | `plugs-connected`, `broadcast`, `gear-six` |
| Another module, a team, a company | `cube`, `users-three`, `buildings` |
| Good, could be better, should change | `check-circle`, `wrench`, `warning` |
| Team plan, documented, suggestion, confirmed by running | `flag`, `file-text`, `lightbulb`, `flask` |
| Failure, retry, waiting, wrong order | `warning-circle`, `arrow-clockwise`, `hourglass-medium`, `arrows-down-up` |
| Find, explain, change | `magnifying-glass`, `chat-circle-text`, `wrench` |

## Grid and composition

- Page 1280×720, margins 64 px, 12 columns, gap 24 px. Vertical spacing and block heights are multiples of 8 px.
- The title sits at the same point on every page. Content starts at the same height.
- Block edges sit exactly on column lines. Blocks with the same meaning have the same size and equal gaps. In a chain of blocks the outer ones sit on the grid and the rest follow at an equal step.
- A note sits at the same height as what it explains.
- No small labels above titles, no cards inside cards.
- Build the PDF only from ready templates: cover, contents, chapter opener, table, diagram, sequence, screenshots with notes, endpoints, code walkthrough, failure, assessment, questions, index.
- Lists and assessments are rows with thin lines, not cards. Only diagram blocks get a frame, only an important remark gets a filled box.
- The contents and the index are plain rows in three columns, at least 14 px, the number at the right edge of the column. Chapters are bold with a line below. A chapter name never stays alone at the bottom of a column.
- Links in running text are underlined. In the footer, contents and index the place itself shows that they are links.
- Pages are filled with purpose: no empty bottom third, no stretched empty cards. If there is little content, enlarge it or merge pages.
- Body text is at least 16 px, captions and code at least 14 px. Text contrast is at least 4.5:1.

## Diagrams

- For the order of actions between systems use a sequence diagram: time runs down, each system has its own vertical line.
- Up to 9 blocks and 12 arrows. Beyond that, split into an overview and a detail diagram.
- Arrows are straight or right-angled, each with its own point on the block's edge. The label sits beside the line, not on it. Lines do not pass behind blocks.
- Calls are solid lines, responses and events are dashed. Only the main result gets a bright colour.

## Code

- Highlight all code, JSON, SQL and commands with a real library (Shiki or Prism), not homemade regular expressions.
- Keywords, types, methods, strings, numbers and comments have different colours. Method, table and field names inside text are monospaced.
- A block shows the file name, the language and line numbers. Important lines have a background and a number, and the note with the same number stands beside them.
- Keep the project's indentation and mark omissions with an ellipsis.
- One method per page, up to 22 lines and 5 notes. A note is a short heading and one or two sentences, level with its line.

## Endpoints

- One Swagger-like component for the whole PDF: a coloured method badge (GET blue, POST green, PUT and PATCH orange, DELETE red), a monospaced path, what it does and when it is called. Group by meaning.
- Main endpoints get their own page: request, response, error codes explained in human words, who has access. If the response depends on the role, show what is missing from it and why.

## Logos

- Put the official logo next to every product or company that has one (PostgreSQL, Redis, Docker, GitHub): at every mention in diagrams, tables and titles, and at the first mention on the page in running text.
- Take logos from the brand's site or simple-icons. Never draw or distort one. If you cannot find it, use the name alone.

## Illustrations

- The cover and every chapter opener have a vector isometric illustration (SVG, no perspective) made with isometric-drawing.
- Show the chapter's idea through familiar objects: a cabinet with sections, a safe, a conveyor with letters, a card index, a laptop. Each object stands for a real part of the system, connected the way the code connects them.
- Light background, thin grey lines of one weight, light grey faces. Only the module's parts have colour, the same as in the rest of the PDF.
- Give objects the details of real things: handles, hinges, buttons, slots, screws. The main object is the most detailed.
- An object means the same thing in every chapter. Angle, line weight and scale stay the same too.
- Write the names of module parts on plates on the objects themselves. Label external systems beside them, with a logo. Labels cover nothing.
- Embed as vector, not as an image. Check each one at high zoom.
- No 3D renders, dark backgrounds, stock pictures or robots.
