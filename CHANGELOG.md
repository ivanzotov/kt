# Changelog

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
