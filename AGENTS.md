# Working on this repository

This repository is one agent skill. The root is the skill folder: whoever installs it gets `SKILL.md` and everything it links to.

| Path | What it is |
|---|---|
| `SKILL.md` | The entry point. Loaded whenever the skill runs, so only what both formats need |
| `references/` | Read only for the format that was asked for |
| `scripts/pdf/` | The engine of the HTML document and the PDF, run from the skill folder and never copied: `kt.mjs` the command, `engine.mjs` what it does, `profile.mjs` and `complete.mjs` what only a knowledge transfer needs (see [the profile](#the-profile)), `cards.mjs` the way with the cards, `forms.mjs` the cards about code and `learn.mjs` those about a technology, `topics.mjs` its chapters about one topic each, with the pages they become, `art.mjs` the illustrations drawn for them, `skill.mjs` the fields of a profile, `kit.mjs` the blocks, `patterns.mjs` the ready pages, `icons.json` the icons, `colors.mjs` the palette, `typography.mjs` the scale, the fonts and the small typography, `survey.mjs` what a script finds in the code, `screen.mjs` records a screen and connects it with an answer, `logic.mjs` what can be proved about a page, `signs.mjs` which icon fits a title, `tree.mjs` the files of the module, `voice.mjs` the example and the reading, `words.json` the fixed words and titles, `facts.mjs` code, numbers and proofs, `truth.mjs` the comparison of the texts with the code, `follow.mjs` the reading in the order of the pages, `newcomer.mjs` the test on a newcomer, `claims.mjs` arrows, tables and evidence, `wording.json` officialese, `rules.mjs` settings and text, `audit.js` layout, `finish_pdf.py` navigation of a PDF, `reader.mjs` the HTML document with `reader.css`, `reader.js` (what it does by itself), `reader-check.js` (tries it out) and `pack.py` (fonts and pictures) |
| `assets/pdf/` | What `kt.mjs new` copies into a work folder: sample pages, colours, words, pictures |
| `assets/video/` | The Remotion template, copied into every new video |
| `.claude-plugin/` | The plugin manifest and the marketplace entry |
| `.github/` | Checks to run by hand, the sample book shop the PDF describes, and the pictures for the README. The skill never reads it |

## Rules

- **No project data.** The repository is public. No names, code, colours or retold designs from real projects. Examples come from the made-up book shop in `.github/sample/shop` and `assets/video/script.md`.
- **Changing the look?** Follow [references/improving.md](references/improving.md): compare a whole PDF before and after.
- **Style belongs to the project** the skill runs in. The templates keep placeholder values, and only in `assets/pdf/theme.css`, `colors` of `assets/pdf/project.json` and `assets/video/src/theme.ts`.
- **A floor and a default, never a ceiling.** Truth, reading and completeness are checked without exception: no document gets better by breaking them. Everything about form (ready pages, titles, how many names in a sentence) is a default with a way out by a reason in `project.json`, so a strong model can do better and a weak one still does well. The cards are such a default: what they draw may be changed by hand. Do not add modes for strong and weak models.
- **What a card allows must fit.** A limit of a card is measured, not guessed: `full_cards.mjs` fills every field to its limit, in English and Russian, and no page may complain. A question of a card names what to read, and its example comes from the book shop.
- **A page teaches or it goes.** A new kind of page or block has one job for the reader that fits in a sentence (to guess first, to unlearn, to compare, to keep at hand). With the cards the script decides which kind a card becomes, never the model. What cannot be looked up, such as a comparison or what newcomers believe, is marked as a suggestion and kept out of the list of facts.
- **A new check is first run on the best PDF you have.** If it complains about a good page, the check is wrong, not the page.
- **A rule that a script can check gets a check**, and `test_pdf.mjs` gets a planted mistake that proves the check works. For the illustrations it is `test_art.mjs`: no name hidden or too small to read, no object behind another.
- **The HTML works without `<script>`.** GitHub's preview does not run it. A new feature works with links and CSS alone, or sits in the handlers of `reader.js` and is no loss without them. Never work around the preview's rules. Try a change in Safari and Firefox too, `build` only uses Chrome.
- **One rule, one place.** What both formats need goes to `SKILL.md`; the rest goes to one file in `references/`.
- **Version.** Keep it equal in `.claude-plugin/plugin.json` and at the top of `CHANGELOG.md`. Raise it when the behaviour changes: installed plugins update only on a new version.

## The profile

Other skills build their documents with this engine: they copy the files of `scripts/pdf/` and keep them equal to the ones here.

- **Only six files know that this is kt**: `kt.mjs`, `profile.mjs`, `complete.mjs`, `forms.mjs`, `learn.mjs` and `topics.mjs`. They hold the name of the command, the sample folder, the ready pages a document must have, the roles of the pages and their order, the cards, the check of completeness and the hints of `next`.
- **Every other file of `scripts/pdf/` names no skill.** A message says `${skill.name}.mjs`, and what differs between skills is read from `skill` of `skill.mjs`. A new difference becomes a field there, with a line in the comment of `skill.mjs`.
- **A field that kt does not set changes nothing in kt.** `sketch` is such a field: with it a page may show a screen that is not built yet, marked on the picture. kt shows only screens that exist.

## Checks

There is no CI. Run these by hand before a commit.

```bash
python3 .github/scripts/check.py
claude plugin validate .
```

After a change in the engine or its sample, plant every mistake and build the sample. The mistakes can be split over four copies of the folder that run side by side, see the first lines of `test_pdf.mjs`:

```bash
sh .github/scripts/sample.sh /tmp/kt-pdf
node .github/scripts/test_pdf.mjs /tmp/kt-pdf/pdf
node scripts/pdf/kt.mjs sample /tmp/kt-pdf/pdf --short
node scripts/pdf/kt.mjs sample /tmp/kt-pdf/pdf
```

After a change in a card, in `learn.mjs` or in a check, try the way with the cards. The two halves can run side by side, and so can the four fillings:

```bash
node .github/scripts/test_art.mjs
node .github/scripts/test_cards.mjs /tmp/kt-cards code
node .github/scripts/test_cards.mjs /tmp/kt-cards change
node .github/scripts/test_cards.mjs /tmp/kt-cards lesson
cp -R /tmp/kt-cards/lesson /tmp/kt-full && node .github/scripts/full_cards.mjs /tmp/kt-full ru
```

The best test of a card is a small model that fills it in without help. What it asks twice is a mistake of the card.

After a change in `.github/sample/shop`, record its two pictures again (`sh .github/scripts/screens.sh`): a record belongs to a commit, and the commit of the sample has changed.

The README shows a finished document about the pull request of [kt-example](https://github.com/ivanzotov/kt-example). Its pages are in `.github/example`. `sh .github/scripts/example.sh <new folder>` makes the document and the pictures of the README again. The answers of the readers are kept there too (`read.json`, `facts.json`, `newcomer.json`): a changed text has to be read and compared again, and the script says so.

After a change in the video template, build its sample in a copy, never in place:

```bash
cp -R assets/video /tmp/kt-sample && cd /tmp/kt-sample
npm ci && npm run estimate && npm run types && npm run check
```
