# Improving the skill

Read this only when the user asks to make the skill itself better, or says that something in a document should always look different. While making one, never change the skill.

## Where a remark goes

| The remark | Where it goes |
|---|---|
| Is about this one text or project | Only into the work folder |
| A usual topic should look different in every document | The ready page in `scripts/pdf/patterns.mjs` |
| A tile, a table or an arrow should look different everywhere | The block in `scripts/pdf/kit.mjs` or `scripts/pdf/layout.css` |
| An icon is wrong, or one is missing in every project | `scripts/pdf/icons.json`: one meaning, one icon, and `signs.mjs`: the words of a title it fits |
| A check stopped a page that was better its own way | Give the check a way out with a reason, or narrow it. See "A floor and a default" in `AGENTS.md` |
| A model needs a second try for the same card, or fills it with something else | The question, the limit or the example of the card in `forms.mjs` or `learn.mjs`. Then `full_cards.mjs`, see `AGENTS.md` |
| A text sounds wrong | The phrase into `voice` of `wording.json`, a pair of bad and good into [voice.md](voice.md). If a ready page always needs the same words, fix them in `words.json` |
| A page is illogical | A rule in `logic.mjs`, if it can be proved from the page and the code. The message says why |
| A mistake got through that a script could have seen | A check in `rules.mjs`, `facts.mjs`, `claims.mjs` or `audit.js`, or in `complete.mjs` if something was missing in the document; a phrase in `wording.json`, and a planted mistake in `.github/scripts/test_pdf.mjs` |
| Readers forget what a document said, or guess wrong where it was clear | A means of teaching, see "What helps to remember" in [document.md](document.md#structure): its card in `forms.mjs` and `learn.mjs`, its rule in `checkTeaching` of `complete.mjs`. Every means has one job that fits in a sentence, and no block is added for variety alone |
| A newcomer could not answer a question in two documents about different systems | A page or a role in [Structure](document.md#structure), and its check in `complete.mjs`. One document is not enough: then only that document lacks something |
| Readers of facts keep finding the same kind of mistake | One line in the task of the reader in `truth.mjs`, or a check, if a script can see it |
| A mistake got through that only a person can see | One line under "What no script can see" in [document.md](document.md#check) |

A page of the project's own design that came out better than the ready one is the best source: move its arrangement into `patterns.mjs` and leave its content behind. A page that was needed in two projects deserves a ready page; one project is not enough.

## Steps

1. Keep a good PDF from before the change, `old.pdf`, and its work folder. No PDF yet? Build one with `"formats": ["pdf"]`: pages are the same in both formats.
2. Change one thing.
3. Changing the structure, not the look? Pictures do not tell which one is better. Make two documents about one real target with the same facts, and let two newcomers read each. All answer the same questions, a control reader answers without a document, and the grader does not see whose answer is whose. Questions the control reader can answer do not count. Look at which questions made the difference: often it is one new page and not the order.
4. See what it did to the whole document:
   ```bash
   node <skill>/scripts/pdf/kt.mjs compare old.pdf <work folder>
   ```
   It lists the pages that look different and puts before and after side by side in `out/compare`. Look at every pair. A page that changed without a reason is a mistake.
5. Show the user the pairs that matter. Keep the change only if they like it better.
6. Run the checks from [AGENTS.md](../AGENTS.md), raise the version and describe the change in the changelog.

Never weaken a check to let a new design through. If the design is right and the check is wrong, change both and say so.

No project data goes into the skill: no names, texts, colours or pictures. The sample is the made-up book shop.
