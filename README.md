# kt

**Knowledge transfer without the call.** Type `/kt` and your agent explains a module or a pull request to somebody who has never seen the code: with pictures, real code and real screens, in the look of your project.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-compatible-1f2328)](https://agentskills.io)
[![MIT](https://img.shields.io/badge/license-MIT-1f2328)](LICENSE)

[![A tour of the document: what changed, a map of who talks to whom, the code with notes that light up their lines, the screen before and now, and arrows from JSON fields to the screen](.github/assets/tour.webp)](https://ivanzotov.github.io/kt-example/)

<p align="center"><b><a href="https://ivanzotov.github.io/kt-example/">Open this document</a></b> · <b><a href="https://github.com/ivanzotov/kt-example/pull/1">See its pull request</a></b></p>

It was made for a real pull request in a made-up book shop: two quick clicks on "Pay" charged the card twice.

## Install

In Claude Code:

```
/plugin marketplace add ivanzotov/kt
/plugin install kt@kt
```

In Codex:

```bash
git clone https://github.com/ivanzotov/kt.git ~/.agents/skills/kt
```

Then, inside your project:

```
/kt billing
```

In Codex the command starts with a dollar sign: `$kt billing`.

Or learn a technology that your code uses:

```
/kt Keycloak
```

Or just ask: "explain pull request 42 to a new developer". [Other ways to install](#other-ways-to-install)

## What the reader gets

Every page answers one question.

<table>
<tr>
<td width="50%" valign="top"><b>What changed?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-change"><img alt="Two columns, before and now, with three changes each" src=".github/assets/page-change.webp"></a></td>
<td width="50%" valign="top"><b>Who talks to whom?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-map"><img alt="A map: buyer, website, payments, Stripe, stock and the new cart lock" src=".github/assets/page-map.webp"></a></td>
</tr>
<tr>
<td valign="top"><b>Which lines matter?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-code"><img alt="The method pay with three numbered notes beside it" src=".github/assets/page-code.webp"></a></td>
<td valign="top"><b>What does the user see now?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-look"><img alt="The order card before and now, with numbers on the changes" src=".github/assets/page-look.webp"></a></td>
</tr>
<tr>
<td valign="top"><b>Where does each field end up?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-screen"><img alt="The order card on the left, the JSON answer on the right, arrows from five fields to their places" src=".github/assets/page-screen.webp"></a></td>
<td valign="top"><b>What can still go wrong?</b><br><a href="https://ivanzotov.github.io/kt-example/#s-failure"><img alt="A failure in four steps, with its cause, consequences and solution" src=".github/assets/page-failure.webp"></a></td>
</tr>
</table>

Afterwards the developer can explain why the code exists, find the right place from a user complaint, predict what a failure does, and change something small.

## Short and full, both by default

One command makes two versions in one file, for code and for a [technology](#learn-a-technology). A switch at the top leads from one to the other. These are all pages of the example:

<table>
<tr>
<td width="50%" valign="top"><b>Short</b>: 20 pages, about 15 minutes<br><br><a href="https://ivanzotov.github.io/kt-example/#s-p1"><img alt="All 20 pages of the short version" src=".github/assets/short.webp"></a></td>
<td width="50%" valign="top"><b>Full</b>: 70 pages, about 50 minutes<br><br><a href="https://ivanzotov.github.io/kt-example/#p1"><img alt="All 70 pages of the full version" src=".github/assets/full.webp"></a></td>
</tr>
<tr>
<td valign="top"><b>For</b> a reviewer, or the first day with the code</td>
<td valign="top"><b>For</b> the developer who will change the code</td>
</tr>
<tr>
<td valign="top">Who talks to whom, one real run step by step, the ideas behind it, the one method to know, what can go wrong, how to start and change it, three questions</td>
<td valign="top">Seven chapters: purpose, what the user sees, the module from the outside and from the inside, rules and failures, reading the code, practice</td>
</tr>
</table>

The short version takes its pages from the full one, so the two never disagree. Need only one? Say `/kt billing short` or `/kt billing full`. A module with about 40 files gets 70–85 pages in the full version.

## Learn a technology

You read the code, meet Keycloak, Kafka or Redis, and do not know it? `/kt Keycloak` makes a lesson, short and full. The full one goes deep: what it is for and when to take something else, one real run, the ideas behind it, building blocks and settings, failures and safety, scripts that work, then a chapter for each main topic you meet at work, and practice. It stays within 100 pages. For a whole book ask for it: `/kt Keycloak, no page limit`.

The agent keeps the pages of the official documentation it has read and tries the technology in a small lab beside the document, for example in a container on your computer. What the lesson says has its place there. If your project uses the technology, one page shows in which files and what for.

## It teaches, not only tells

A reader keeps what they had to think about. So the document does what a good teacher does:

- **A question before every chapter.** You guess first, then a page of the chapter answers.
- **Wrong beliefs put right**: what newcomers think, what is true, and where it is seen.
- **Questions that come back.** Each names the page with its answer, and later chapters ask about earlier ones.
- **A comparison** with something everybody knows, with the points where it stops being true.
- **The team in its own words**: a comment or a sentence of the documentation, quoted letter by letter.
- **A mistake beside the right lines**, and a **cheat sheet** on the last page.

What cannot be looked up, such as a comparison, is marked as a suggestion of the author.

## Three formats

| | What it is | Ask for it |
|---|---|---|
| **HTML** | One file with contents, search and arrow keys. Opens anywhere, also in the [Artifacts tab](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/adding-artifacts-to-a-pull-request) of a pull request | <code>/kt&nbsp;billing</code> |
| **PDF** | The same pages to print or send | <code>/kt&nbsp;billing&nbsp;pdf</code> |
| **Video** | A narrated video with subtitles, 3–5 or 20–30 minutes | <code>/kt&nbsp;billing&nbsp;video</code> |

**A video** looks like this (two scenes at double speed):

<img width="560" alt="Arrows between the browser, the shop and Stripe appear one by one, then lines of a Java method light up next to short notes" src=".github/assets/sample.webp">

## Checked against your code

An agent can write something that sounds right and is wrong. So scripts compare the pages with the code, and nothing is made while they find a mistake. These are real messages, shortened, after four mistakes were put into the example:

```
page 3   the name "PaymentService" is not in the code
page 7   the arrow "Payments" to "Stock": OrderService.js never calls reserve
page 11  the screen "card" does not show "$18.00". It shows: "Order 2071", "Paid", … "$18.50"
page 12  there is no recorded run "three-servers"
```

- **Code** is read from the files, never typed.
- **"Confirmed by running"** needs a recorded run on the same commit.
- **Screens** are recorded from the running app, together with the answer of the server.
- **Endpoints and tables** are listed by a script, and the document must show them all.
- **Layout**: nothing touches or covers anything else, and all text is easy to read, also for colour-blind people.

No script can tell whether a sentence is true. So a fresh agent compares every sentence with the code, and nothing is made while one is wrong or unsure. A few sentences in its list are false on purpose, to notice an agent that says "ok" without looking. A person who knows the module should read it too.

These readers cost time and tokens. In a trial on a small shop, comparing about 620 texts with the code took about 300,000 tokens. The test on a newcomer takes four or five agents with 70,000 to 130,000 tokens each. Each of the two took a few minutes, without the corrections. A larger module costs more.

## How it works

A script leads the agent through all of it, one question after another, so the result depends less on the model. It is a floor, not a ceiling: a strong model may change every page or write its own.

1. **Reads** the code, tests, git history and documents, and asks the owner up to seven questions.
2. **Takes the style of your project**: brand colour, fonts and logo.
3. **Shows a sample** and waits for your answer.
4. **Builds and checks** every page. One agent compares each text with the code, another reads the language, and one who has never seen the code answers questions from the document.
5. **Offers to attach** the HTML to the pull request. It publishes only after your yes.

It never changes the code it explains.

## Options

```
/kt <target> [format] [language] [length] [reference]
```

| Option | Values | Default |
|---|---|---|
| target | path, package, module, pull request, task or technology | asks |
| format | `html`, `pdf`, `video` | `html` |
| language | any for HTML and PDF; a video is always in English | the language you write in |
| length | for HTML and PDF: `full` or `short`; for a video: `short` or `long` | both versions; a `long` video |
| reference | a finished document or video whose style to follow | none |

Installed as a plugin, the full name of the command is `/kt:kt`.

## Requirements

- **HTML and PDF:** Chrome or another Chromium browser, Node.js and [uv](https://docs.astral.sh/uv/).
- **Video:** a Mac with Apple silicon and macOS 26 or newer, Node.js, Python 3, [uv](https://docs.astral.sh/uv/), ffmpeg and the Xcode command line tools.

The voice is [Caramel-2](https://cloudy.so/caramel). It is free and runs on your Mac, so the script is not sent to a voice service. The skill downloads it once, about 2.4 GB, which takes about 4 GB on disk.

### Other ways to install

With the [`skills`](https://github.com/vercel-labs/skills) CLI:

```bash
npx skills add ivanzotov/kt -g
```

With git:

```bash
git clone https://github.com/ivanzotov/kt.git ~/.claude/skills/kt
```

The skill works in Claude Code and Codex. It has not been tried in other agents.

Chrome does not start inside the sandbox of an agent. When a command of the skill says so, the agent asks to run it outside the sandbox. Allow it, or the document cannot be built.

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
