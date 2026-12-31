---
name: kt
description: Builds knowledge transfer material that takes a developer from never having seen a module, pull request or task to working with it alone, as an interactive HTML document (one file, ready for the Artifacts tab of a GitHub pull request), or on request a PDF or a narrated video, checked against the code and drawn in the project's own style. Use when someone asks for a knowledge transfer, KT, onboarding material, an explainer or training video about code, a walkthrough of a module or pull request, a handover, or says a developer needs to understand a module, service, package, library or change.
license: MIT
compatibility: Works in Claude Code and Codex. The HTML and the PDF need Chrome, Node.js and uv. Chrome does not start inside the sandbox of an agent, so the commands that open it run outside the sandbox. The video needs a Mac with Apple silicon and macOS 26 or newer, Node.js, Python 3, uv, ffmpeg and the Xcode command line tools.
---

# Knowledge transfer

Explain one module, pull request or task to a developer who has never seen the code.

## Usage

```
/kt <target> [html | pdf | video] [language] [length] [reference]
```

- **target**: a path, package, module name, pull request or task. If it is missing, ask.
- **format**: **HTML by default**. A PDF or a video only when the user asks for it, and then only that. Several formats only when they name several ("HTML and PDF").
- **language**: an HTML document and a PDF are in the language the user writes in. A video is always in English: voice, subtitles and screen.
- **length** of a document: by default **two** versions, the full one and a short one with the fifth that gives most of the understanding. In HTML both are in one file with a switch, a PDF has a file for each. `full` or `short`, in any words ("only the short one", "just the full PDF"), makes only that one.
- **length** of a video: `short` (3–5 minutes, the idea only) or `long` (20–30 minutes, down to the code). Default: `long`.
- **reference**: a finished document or video whose style to follow.

| Format | Read before starting | Result |
|---|---|---|
| HTML | [references/document.md](references/document.md), [references/design.md](references/design.md), [references/voice.md](references/voice.md) | One interactive file with the full version (seven chapters) and the short one (10–20 pages) |
| PDF | The same three. The pages are the same, only `formats` differs | Two PDFs, one for each version |
| Video | [references/video.md](references/video.md), [references/design.md](references/design.md) | One mp4 with voice and subtitles |

HTML and PDF are made from the same pages, so asking for a PDF later costs one more build. If the user also wants a video, do the research once and make the document first. The video then uses the same example, words, colours and illustrations, and sends the viewer to the document for tables and reference lists.

## Workflow

1. **Research** the target and pick the running example.
2. **Find the project's style**.
3. **Plan**: the list of pages for a document, the script for a video.
4. **Show a sample and wait for the answer**, as the format's file describes.
5. **Build** everything.
6. **Check** with scripts and by eye, and fix what they find. Then other agents take over what a writer cannot see: one compares every text with the code, one reads the language, and one who has never seen the code tries the document out.
7. **Hand over**.

If the user wants the skill itself to work or look better, read [references/improving.md](references/improving.md).

For HTML and PDF, `kt.mjs next` names the one step to do now. Run it after every step, until it says that nothing is left. You may work in another order: it only looks at what the folder holds.

A check that fails is fixed in the content. Never change the skill or list a mistake as an exception to get past it.

`<skill>` in the references is the folder of this file. It depends on how the skill was installed, so do not guess it. Never write into it: the results belong to the project.

## Goal

Afterwards the developer can:

1. **Explain** in two minutes why the module exists.
2. **Find** the place in the code and the data from a user complaint.
3. **Predict** what happens on a failure, a retry or a double click.
4. **Change** something small and know what to check.
5. **Judge**: name the weak spots and the plans.

A short version or video covers skill 1, the start of 2 and the idea behind 3. Say so when handing it over.

## Research

- For a document, start with `kt.mjs survey`: a script lists the endpoints, tables, settings and tests. The list is the least the material must cover, not all of it.
- **Find out what the user sees.** Does the code draw a screen, or does a screen show its answers? Then the material shows that screen: the look before and now for a visual change, and for an answer of the backend the component beside the JSON, with an arrow from every field to its place. The screens are often in another repository: ask where, if you cannot find it.
- Study the code, tests, migrations, configuration, git history, documents and audits. For a pull request also read its description, review comments and the task behind it.
- Determine the target's type and size, then [adapt](#adapting) the structure.
- List what it is built with: tools, libraries, and also the standards and approaches behind them, such as OAuth 2.0 or idempotent requests.
- Pick one running example, a made-up person and their data. It serves the pages that follow a scenario, not the description of the module.
- Pick one word for each concept that has several names in the project. Show once that they mean the same thing.
- Ask the owner up to 7 questions: why it is built this way, what hurts, what is planned. If there is no answer, keep going and show the questions as open.

## The project's style

**The look belongs to the project, never to this skill or to another project.** Colours, fonts, logo, corner shapes, light or dark background and glossary are found again for every project.

1. Look for a design system: a design document, tokens, CSS variables, a Tailwind theme, a component library, the live site. Then for finished material: earlier KT, decks, videos.
2. Write down what you found and where: the brand colour, the background, text and code fonts, logo file, corner radius.
3. **Never pick the other colours yourself.** A script works out the whole palette from the brand colour: `kt.mjs colors '#2456c9'`. The same colour always gives the same palette, readable and calm. See [the colours](references/design.md#colours).
4. Nothing found? Propose one brand colour and one pair of fonts, and show them in the sample.
5. Fonts must support the language, for example Cyrillic.

What stays the same in every project: the goal, [the order of the story](references/document.md#structure), the accuracy and writing rules, the layout grid and the checks.

## Adapting

The structures describe a backend with screens. The story of a document always follows one real run, and [what counts as a run](references/document.md#structure) depends on the target. Keep the order and replace what is missing with its closest equivalent:

| Situation | Use instead |
|---|---|
| No screens | Scenarios of whoever calls the module, with call examples |
| No endpoints | Public functions, commands or input files |
| No tables | Where and how state is kept |
| Frontend | Screens, state, API requests |
| Infrastructure | Resources, environments, rollout and rollback order |

Do not create empty sections. If something important does not exist, say so in one sentence.

## Accuracy

- The code and migrations are the truth. When a document disagrees with them, say so.
- Mark the source of every claim about problems and plans: team plan / documented / suggestion / confirmed by running. Never present your own ideas as the team's plans.
- Whenever the text describes something that sounds bad, say at once what it is: a current problem, meant this way, not clear, or already repaired. "Meant" needs the place where it was decided: a comment, a document, a commit or the owner's answer. Without one it is "not clear", and it goes into the questions for the owner.
- Run the commands you show and keep the record. In a document a claim "confirmed by running" does not pass without one. Reproduce serious weak spots with a test in a separate copy of the project. Name with each record the words that prove the claim, because a command can end well with the wrong answer. Say plainly what you did not check.
- Do not change the module's code. Include no secrets and no real customer data.

## Writing

Write like good product documentation: neutral, plain, in full sentences about what the module does. Read [references/voice.md](references/voice.md) first. The main rules:

- The subject is the module, the service, the user or a table. Not "we" and not a person with a name.
- A program has no will: it does not know, believe, stay silent or make mistakes. It stores, returns, checks, shows.
- Full sentences with a verb. No fragments, officialese, word-for-word translation, slogans, images or jokes.
- Explain a new term when it first appears. Call one thing by one word everywhere.
- A made-up person is introduced first, as made up, and appears only on pages that follow the example. Never in a title.
- Bad: "Payment goes down, and Anna is none the wiser."
  Good: "If the payment service is unavailable, the buyer sees an error and can try again."
- When everything is written, somebody else reads each text apart from the layout.

## Hand over

Give a link to the result. For a pull request, offer to put the HTML into its Artifacts tab, and do it only after a yes: see [On a pull request](references/document.md#on-a-pull-request).

For a document the last lines of `kt.mjs next` hold the facts to pass on. In a few lines say:

- what was confirmed by running it, and what comes from reading alone;
- the result of the test on a newcomer, and **whether people or AI agents were the readers**. An agent that understands the document is no proof that a person does;
- which pages changed after that test, which steps were left out and why, and what else was not checked.

Then ask which questions the reader could not answer, and work through those in chat.
