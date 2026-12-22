---
name: kt
description: Builds a knowledge transfer PDF that takes a developer from never having seen a module to working in it alone. Seven chapters cover purpose, user scenarios, contracts, internals, failures, code reading and practice, checked against the code. Use when someone asks for a knowledge transfer, KT, onboarding material, a module walkthrough or handover, or says a new developer needs to understand a module, service, package or library.
---

# Knowledge transfer

Prepare a knowledge transfer on one module for a developer who has never seen the codebase. The result is **one PDF**.

## Usage

```
/kt <module> [language] [reference.pdf]
```

- **module**: a path, package or name. If it is missing, ask.
- **language**: the language of the PDF. Default: the language the user writes in.
- **reference.pdf**: a finished PDF whose style to follow.

## Goal

After the PDF and its exercises, the developer can:

1. **Explain** in two minutes why the module exists.
2. **Find** the place in the code and the data from a user complaint.
3. **Predict** what happens on a failure, a retry or a double click.
4. **Change** something small and know what to check.
5. **Judge**: name the weak spots and the plans.

## Workflow

### 1. Research

- Study the code, tests, migrations, configuration, git history, documents and audits.
- Determine the module's type and size, then adapt the structure (see [Adapting](#adapting-to-the-module)).
- Pick one running example, a person and their data, and use it in every chapter.
- Pick one word for each concept that has several names in the project. Show in the glossary that they mean the same thing.
- Ask the module's owner up to 7 questions: why it is built this way, what hurts, what is planned. If there is no answer, keep going and put the questions on a page.

### 2. Plan the pages

List every page: its title, its template and what it shows. Read the titles in a row. They should tell the whole story on their own.

### 3. Agree on the style

Read [references/design.md](references/design.md) before any layout work.

- **No reference PDF:** build a 5-page sample with a chapter opener and its illustration, a diagram, the endpoint list, one endpoint in detail and a code walkthrough. Show it and **wait for the answer**.
- **Reference PDF given:** take the style from it and skip the sample.

### 4. Build

Write the chapters following [Structure](#structure), [Writing](#writing) and the design reference.

### 5. Check

- **Layout, by script:** nothing overflows or overlaps, no line runs under a label or through a block, edges sit on the grid, the bottom third is never empty, every brand has its logo, all code is highlighted.
- **Facts, by script:** compare every code line, every class, method, table and field name, every endpoint path and every number with the project.
- **By eye:** look at every page at full size, not as a thumbnail. After fixes, look at the changed pages again.

### 6. Hand over

Give a link to the PDF and say briefly what was confirmed by running it and what was not. Then ask which questions the reader could not answer, and work through those in chat.

## Structure

Seven chapters, then the answers to all questions.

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

## Adapting to the module

The structure above describes a backend with screens. For a frontend, library, infrastructure or data processing module, keep the seven chapters and replace what is missing with its closest equivalent:

| Situation | Use instead |
|---|---|
| No screens | Scenarios of whoever calls the module, with call examples |
| No endpoints | Public functions, commands or input files |
| No tables | Where and how state is kept |
| Frontend | Screens, state, API requests |
| Infrastructure | Resources, environments, rollout and rollback order |

Do not create empty sections. If something important does not exist, say so in one sentence.

**Length:** up to 15 files, 30–40 pages; around 40 files, 70–85 pages; scale in proportion between and slightly above. Over 100 files, first propose how to split the module.

## Accuracy

- The code and migrations are the truth. When a document disagrees with them, say so.
- Mark the source of every claim about problems and plans: team plan / documented / suggestion / confirmed by running. Never present your own ideas as the team's plans.
- Run the commands you show. Reproduce serious weak spots with a test in a separate copy of the project. Say plainly what you did not check.
- Do not change the module's code. Include no secrets and no real customer data.

## Writing

Write the way an experienced colleague explains things out loud.

- First what happens to the person or the data, then the term.
- Full, natural sentences with a verb. No telegraphic style, officialese, word-for-word translation, slogans or metaphors.
- Explain a new term when it first appears. Call one thing by one word everywhere.
- Bad: "Request failures are handled, event failures are not."
  Good: "If Keycloak goes down, Maria just presses the button again. But nobody will notice a lost event."
- When everything is written, read each text apart from the layout. If a person would not say it to a colleague, rewrite it.
