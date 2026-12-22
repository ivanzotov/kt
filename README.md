# kt

**Knowledge transfer without the call.** `/kt` explains a module, pull request or task to a developer who has never seen the code, as an interactive HTML document you can attach to a pull request. A PDF or a narrated video on request.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-compatible-1f2328)](https://agentskills.io)
[![MIT](https://img.shields.io/badge/license-MIT-1f2328)](LICENSE)

![Two scenes of a sample video about a made-up book shop. First arrows between the browser, the shop and Stripe appear one by one. Then lines of a Java method light up next to short notes.](.github/assets/sample.webp)

<sub>Two scenes of the bundled sample, at double speed. The book shop is made up.</sub>

## Install

**Claude Code plugin:**

```
/plugin marketplace add ivanzotov/kt
/plugin install kt@kt
```

Installed this way, the full name of the command is `/kt:kt`.

**Any agent**, with the [`skills`](https://github.com/vercel-labs/skills) CLI:

```bash
npx skills add ivanzotov/kt -g
```

**With git:**

```bash
git clone https://github.com/ivanzotov/kt.git ~/.claude/skills/kt
```

The skill is written for Claude Code and has not been tried in other agents.

## Use

Run it inside the project you want to explain:

```
/kt billing
/kt billing short
/kt billing pdf
/kt billing video short
/kt https://github.com/example/shop/pull/42 video
```

Or just ask: "make a knowledge transfer about the billing module".

| Option | Values | Default |
|---|---|---|
| target | path, package, module, pull request or task | asks |
| format | `html`, `pdf`, `video` | `html` |
| language | any for HTML and PDF; a video is always in English | the language you write in |
| length | for HTML and PDF: `full` or `short`; for a video: `short` is 3–5 minutes, `long` is 20–30 | both versions; a `long` video |
| reference | a finished document or video whose style to follow | none |

## What you get

| | HTML, or PDF on request | Video |
|---|---|---|
| **For** | Reading, searching, coming back to | Understanding the idea from start to finish |
| **Contains** | Seven chapters, from the purpose of the module to exercises, with contents, links and an index. The short one keeps the fifth that gives most of the understanding | Idea, code, failures, practice |
| **Size** | 30–40 pages for a small module, 70–85 for about 40 files; the short one 10–20. HTML: both in one file of 1–3 MB; PDF: two files | 3–5 or 20–30 minutes, 1080p, with subtitles |

Afterwards the developer can explain why the module exists, find the right place from a user complaint, predict what a failure does, change something small, and name the weak spots.

![Six pages of the sample: the cover, a map of who talks to whom, the size of the module, a code walkthrough, a failure step by step, and an assessment](.github/assets/pages.jpg)

<sub>Pages of the sample. Every page stands on the same grid and vertical rhythm, and the check fails when something leaves them.</sub>

![Four scenes of the sample video: a map of who talks to whom, what happens on a failure, an assessment, and a question with its answer](.github/assets/scenes.jpg)

### What the user sees

If a change is visible, the document shows it: the component before and now. If a backend answer ends up on a screen, one page connects both, with an arrow from every JSON field to the place where the user sees it. The picture and the answer are recorded from the running app.

![The order card on the left, the answer of POST /orders on the right, and arrows from order, book and paid to their places on the card](.github/assets/screen-data.jpg)

### On a pull request

The HTML is one file that loads nothing from outside, made for the [Artifacts tab](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/adding-artifacts-to-a-pull-request) of a GitHub pull request. One page is shown at a time, with contents, search and arrow keys, and a switch between the short and the full version. The agent asks before it publishes:

```bash
gh pr-artifact publish 42 result.html --name "Knowledge transfer"
```

![The HTML document in a browser: the contents at the side, a map of who talks to whom, and the switch between the short and the full version](.github/assets/document.jpg)

## How it works

1. **Reads** the code, tests, migrations, git history and documents, and asks the owner up to seven questions.
2. **Finds the project's style**: brand colour, fonts and logo come from your project, not from this skill. A formula works out all other colours, so every palette is readable, calm and safe for colour-blind people.
3. **Shows a sample** and waits for your answer.
4. **Builds** the pages in neutral language and has somebody else read every text. Scenarios follow one made-up example.
5. **Checks.** A script lists the endpoints and tables of the module, and the document must show them all. Nothing is made while a script finds a mistake: code lines, names and numbers must match the commit, "confirmed by running" needs a recorded run, every file must be explained, every page must stand on the grid, nothing may touch or cover anything else, and a colour, an icon or an arrow must mean what it says. In a video it compares the text with the code and the recorded voice with the script.

No script can tell whether a sentence is true. The agent reads the text against the code again, and a person who knows the module should too.

It never changes the code it explains.

## Requirements

- **HTML and PDF:** Chrome or another Chromium browser, Node.js and [uv](https://docs.astral.sh/uv/).
- **Video:** a Mac with Apple silicon and macOS 26 or newer, Node.js, Python 3, [uv](https://docs.astral.sh/uv/), ffmpeg and the Xcode command line tools.

The voice is [Caramel-2](https://cloudy.so/caramel). It is free and runs on your Mac, so the script is not sent to a voice service. The skill downloads it once, about 2.4 GB, which takes about 4 GB on disk.

## What's inside

```
SKILL.md              goal, workflow, research, style, accuracy and writing rules
references/document.md  the HTML document and the PDF: chapters, length, checks, pull requests
references/video.md   story, narration, scenes, voice and checks of the video
references/design.md  grid, diagrams, icons, code, logos, illustrations
references/improving.md  how to change the skill without spoiling what is good
scripts/pdf/          the engine of HTML and PDF: a 12 by 6 grid, blocks, ready pages, icons and all the checks
assets/pdf/           what a new document starts from: sample pages, colours, words, pictures
assets/video/         the Remotion template with the sample
```

To change the skill, start with [AGENTS.md](AGENTS.md). Releases are in the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE). The tools it uses have their own licenses. In particular, [Remotion](https://www.remotion.dev/docs/license), which renders the video, is free for individuals and companies with up to 3 people; larger companies need a paid license.
