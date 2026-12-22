# PDF

The result is **one PDF** with seven chapters.

Contents: [Steps](#steps) · [Structure](#structure) · [Navigation](#navigation) · [Length](#length) · [Check](#check)

## Steps

1. **Plan the pages.** List every page: its title, what it says and its blocks from the table in [design.md](design.md#grid-and-composition). Read the titles in a row: they should tell the whole story on their own. Then read the blocks in a row: if most pages are tables and lists, plan again.
2. **Copy the template** to a folder outside the project's code, never build inside the skill:
   ```bash
   cp -R <skill>/assets/pdf <work folder> && cd <work folder> && npm install
   ```
   - `theme.css`: the project's colours, fonts and shapes. The only file with style.
   - `project.json`: title, author, language, logos (name in the text: name in simple-icons), all fixed words in the language of the PDF. `code` is the web address of the repository at the described commit, `repo` is its local folder: with it, every code line is compared with the file.
   - `pages.mjs`: the pages. The sample in it shows one page of every kind; replace all of it.
   - `art/`: the illustrations, one SVG of 802×696 for the cover and each chapter.
   - `kit.mjs`, `layout.css`, `rhythm.js`, `audit.js`: the blocks, the grid, the vertical rhythm and the check. Do not change them to silence a problem; change the page.
3. **Agree on the style.** Read [design.md](design.md) first.
   - No reference: build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Show it and **wait for the answer**.
   - Reference PDF given: take the style from it and skip the sample.
4. **Build** chapter by chapter. After each one run `npm run check` and fix every problem it lists. The template makes the contents, the index, the footer and all page numbers.
5. **Print and finish**: `npm run build`, then `<skill>/scripts/finish_pdf.py`, see [Navigation](#navigation).
6. **Check**, then hand over.

## Structure

The cover, the contents, seven chapters, the answers to all questions, the index.

1. **Purpose and size.** What the module does, its place in the system, what it does NOT do, a glossary, the numbers (files, lines, tests, tables, endpoints, integrations) and at most 10 files to start with.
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

The template makes the contents, index, footer and page numbers. Never type a page number by hand: it goes wrong as soon as a page is added. In a text, link to a chapter with `[chapter 4](#ch4)` and to a page with the `id` you gave it.

The script adds the bookmarks and details, and checks the result:

```bash
uv run <skill>/scripts/finish_pdf.py out/printed.pdf out/info.json out/result.pdf
```

The template writes `info.json`. Fix every problem it lists, then give the user `result.pdf`, not the printed file.

## Length

Up to 15 files, 30–40 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

## Check

- **Layout, by script:** `npm run check` reports no problems. It finds blocks off the grid, baselines and boxes off the vertical rhythm, empty modules, half-empty panels, text that overflows or touches an edge, arrows through blocks, unreadable screenshots, pages without anything to look at, too many tables and code that differs from the project.
- **Navigation, by script:** `finish_pdf.py` reports no problems. It finds broken links, links that do not fit on the page, pages without a bookmark or a line in the contents, bookmarks that lead to the wrong page, fonts that are not embedded and text that cannot be copied.
- **Facts, by script:** compare every code line, every class, method, table and field name, every endpoint path and every number with the project.
- **By eye:** look at every page at full size, not as a thumbnail. Then look at all pages together, 12 on a sheet: do they differ from each other, is there air, does the eye find the main thing? After fixes, look at the changed pages again.
