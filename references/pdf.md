# PDF

The result is **one PDF** with seven chapters.

Contents: [Steps](#steps) · [Structure](#structure) · [Navigation](#navigation) · [Length](#length) · [Check](#check)

## Steps

1. **Plan the pages.** List every page: its title, its template and what it shows. Read the titles in a row. They should tell the whole story on their own.
2. **Agree on the style.** Read [design.md](design.md) first.
   - No reference: build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Show it and **wait for the answer**.
   - Reference PDF given: take the style from it and skip the sample.
3. **Build** the chapters, the contents and the index. Print with Chrome as a tagged PDF.
4. **Finish**: run `<skill>/scripts/finish_pdf.py`, see [Navigation](#navigation).
5. **Check**, then hand over.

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
- **An honest assessment** as the second-to-last page, 4–5 rows. Each row has a verdict (good / could be better / should change), the consequence, what to do and whose opinion it is. In chapter 7 the priority list replaces it.
- **Three questions** as the last page. They test applying the material, not remembering it.

## Navigation

Nobody reads 80 pages in a row twice. The second time the reader looks for one thing, so everything leads somewhere:

- **Cover**: the title, the project, the date and the commit the PDF describes. The code moves on, and the reader must see how old the text is.
- **Contents** right after the cover: every chapter and every page title with its number, all clickable. One page for a short PDF, two for a long one.
- **Bookmarks** in the side panel of the PDF viewer: chapters, with their pages inside.
- **Footer** on every page: the chapter name leads to the chapter opener, the word "Contents" leads back to the contents, then the page number. Count the cover as page 1, so the printed number equals the one in the viewer.
- **Links in the text**: "see chapter 4", the questions and their answers in both directions, web addresses. The file name above a code block opens that file in the repository at the described commit, if the repository has a web page.
- **Index** at the end: classes, endpoints, tables and other names from the code, in alphabetical order, with clickable page numbers.
- **Document details**: title, author, subject with the date and commit, language.

Generate the contents, bookmarks, index and all page numbers from the list of pages. Never type a page number by hand: it goes wrong as soon as a page is added.

Chrome keeps the links (`<a href="#p12">` to `id="p12"`). The script adds the bookmarks and details, and checks the result:

```bash
uv run <skill>/scripts/finish_pdf.py printed.pdf info.json result.pdf
```

The beginning of the script shows what goes into `info.json`. Fix every problem it lists, then give the user `result.pdf`, not the printed file.

## Length

Up to 15 files, 30–40 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

## Check

- **Layout, by script:** nothing overflows or overlaps, no line runs under a label or through a block, edges sit on the grid, the bottom third is never empty, every brand has its logo, all code is highlighted.
- **Navigation, by script:** `finish_pdf.py` reports no problems. It finds broken links, links that do not fit on the page, pages without a bookmark or a line in the contents, bookmarks that lead to the wrong page, fonts that are not embedded and text that cannot be copied.
- **Facts, by script:** compare every code line, every class, method, table and field name, every endpoint path and every number with the project.
- **By eye:** look at every page at full size, not as a thumbnail. After fixes, look at the changed pages again.
