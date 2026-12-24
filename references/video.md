# Video

A narrated video, 1920×1080, with subtitles. The template in [assets/video](../assets/video) (Remotion) draws the scenes, times them to the voice and checks them.

The video shares Basics, Skills, Icons, Diagrams, Logos and Illustrations of [design.md](design.md). Its sizes and layout are on this page.

Contents: [Story](#story) · [Narration](#narration) · [Scenes](#scenes) · [Steps](#steps) · [Voice](#voice) · [Checks](#checks) · [Traps](#traps)

## Story

The viewer cannot flip back, so a video keeps one line of thought and leaves lists and tables to a document.

**Long, 20–30 minutes, about 50 scenes:**

1. **Basics.** Who the person in the example is, what they want, and every concept the rest needs. Assume nothing is known.
2. **Idea.** The problem, the solution without code, the map of the module, the path of one request, and why this way: which alternatives there were and what is worse about them.
3. **Code.** For a module: the 5–8 main methods in the order the request meets them. For a pull request: every meaningful change.
4. **Failures and assessment.** What happens on a failure, a retry or a double click; what is good, could be better, should change. Say aloud of each weak spot whether it is a current problem, meant this way or not clear, and put the same words on the screen.
5. **Practice.** Tests, what was checked live, rollout order and flags for a pull request, what is still open, where to start tomorrow.

**Short, 3–5 minutes, 10–12 scenes:** the person and the problem, the idea, the path of one request, one failure, what to remember. No code unless asked.

In both:

- **The first 20 seconds** show the person, what they do and what goes wrong or gets better. No greeting, no "in this video I will talk about". After that say in one sentence what the viewer will understand by the end.
- **One map** of the module comes back in every part, with the same blocks in the same places.
- **Each part ends** with one sentence that says what is now clear and what question comes next.
- **Two or three questions to the viewer** in a long video: ask, stay silent for 3–4 seconds with `[pause 4]`, answer in the next scene.
- **The last scene** repeats the three things worth remembering.

## Narration

The narration is written first; pictures follow it.

- One scene is one thought, 20–40 seconds. Sentences are short enough to say in one breath.
- Follow Writing in [SKILL.md](../SKILL.md). Read every scene aloud in your head: if a person would not say it to a colleague, rewrite it.
- Say what the code does and why, not what it says. "First we lock the row, so a second click has to wait", not "here we call lockById".
- Do not read out paths, long names or JSON. They are on screen.
- The screen shows key words, the voice tells the story. Never put the narrated sentence into a card: the subtitles already show it.
- Do not mention positions such as "on the left"; name the thing.

## Scenes

The template has eight kinds. Choose by meaning:

| Kind | For |
|---|---|
| `map` | Who talks to whom. The module map |
| `sequence` | The order of actions between systems |
| `code` | Real code; the lines light up as they are spoken about |
| `request` | One endpoint: request and answers |
| `cards` | Up to 6 independent things. Not for steps: use `sequence` or `map` |
| `art` | An illustration, screenshot or recording still, with notes |
| `verdict` | Good, could be better, should change |
| `question` | A question to the viewer, or its answer |

- Every item appears when it is spoken (`at: 'the words'`). Something new appears at least every 8 seconds, and the first item within the first 3 seconds.
- Not more than three scenes of the same kind in a row, except code. If half of the scenes are `cards`, the story is not visual enough: draw a map, a sequence or an illustration.
- Open every part with an isometric illustration (`art`), made as described in [design.md](design.md). Show real screens with demo data where the person sees something.
- Titles state the thought: "The order is accepted before it is paid", not "Response".
- Up to 18 lines of code and 3 lit steps per scene. A longer method takes several scenes with the same file name.
- Motion explains: things appear, arrows grow, lines light up. Nothing moves for decoration.
- If the eight kinds do not fit, add a new one to `types.ts` and `views.tsx`, with colours only from `theme.ts`.

## Steps

1. **Copy the template** to a new folder: `cp -R <skill>/assets/video <output>/<name>-video`. Put it where the project keeps such output, or in a git-ignored folder. Never build inside the skill. Run `npm install` there.
2. **Set the project's style** in `src/theme.ts`, the only file with colours, fonts and shapes. Install the project's fonts (`@fontsource-variable/…`, or files in `public/`) and put the logo in `public/`. The values in the template are placeholders: change all of them. Do not choose colours by eye: `node <skill>/scripts/pdf/kt.mjs colors '<brand>' --page '<background>'` prints the palette, the same one as in the PDF. `page` is `bg`, `panel` is `surface`, `good` is `ok`, `a` to `d` are the parts in `module`. For dark code run it with the dark background and take the `code-` colours. Set `logoColor` on a dark background.
3. **Set `project.json`**: footer, language, the word for "part", `repo` (path to the repository, used to compare the code on screen), voice.
4. **Write `script.md`** and agree on it. Show the user the list of scene titles and the text of the first part, and **wait for the answer**.
5. **Say it right**: `npm run text` lists the words the voice may misread. Put them in `say.json` as they should sound. The screen and the subtitles keep the written form.
6. **Estimate**: `npm run estimate` writes timings guessed from the text, so scenes can be built before there is a voice.
7. **Describe the scenes** in `src/scenes.ts` and set `parts`. Replace the whole sample.
8. **Check**: `npm run types && npm run check`. Fix every problem, then look at the stills (see [Checks](#checks)).
9. **Show a sample** if the project has no finished video in this style: 4–5 stills of different kinds. **Wait for the answer.**
10. **Voice** (see [Voice](#voice)): `npm run voice`. Then run `npm run check` again: real timings differ from the guess.
11. **Render**: `npm run render`. The result is `out/video.mp4` with even loudness, plus `video.srt` and `chapters.txt` with the scene times. `node render.mjs --draft` makes a fast half-size version, also without a voice.

## Voice

- The voice is always **Caramel-2** (cloudy.so/caramel), female, in English. It runs on this Mac, costs nothing and sends the text nowhere.
- `npm run voice:setup` installs it once for all videos into `~/.local/share/caramel-2`. It downloads about 2.4 GB, so tell the user before the first time.
- `npm run voice` records every phrase, writes down what the recording says and compares that with the script. A phrase that was heard wrong is recorded again, up to 4 times. The same check gives the time of every word.
- At the end it lists the phrases that were still heard differently. A name spelled another way is fine. A wrong, missing or extra word is not: fix `say.json` or rephrase, and run it again. Finished phrases are kept.
- Expect roughly twice the length of the video for recording. Run it in the background and build the scenes meanwhile.
- `voice` in `project.json` sets the voice (`caramel-2-female` or `caramel-2-male`), tone and `tempo`. Caramel speaks fast, so the template slows it down slightly.
- If the user asks for another language, say that Caramel speaks only English and ask what to do.

## Checks

`npm run check` stops on:

- a cue that is not spoken, comes too late to be read, or appears before the item above it;
- text that leaves its box, boxes and labels that overlap, text under 24 px, scenes that are nearly empty;
- code on screen that differs from the file in the repository. A cut is a comment line with `…`; shortened or made-up code needs `adapted` with a note, which is shown on screen.

It does not see everything, so also:

1. Look at every still in `out/stills` at full size; contact sheets are only for comparing scenes.
2. Look at 2–3 frames from the middle of long scenes in the finished mp4, taken with ffmpeg. The checks see only the end of a scene.
3. Compare every number, name, endpoint and claim in `script.md` with the project.
4. Check the mp4: duration, an audio track, a picture in the last second.
5. The speech check catches wrong words, not a strange tone or stress. Tell the user that nobody listened to the voice, and list the 5–10 riskiest words with their times.

## Traps

- `npm run text` shows the expected length: 25 minutes is about 20,000 characters. A first draft usually comes out too short.
- A word used earlier in the scene needs its occurrence: `at: ['token', 2]`. A phrase is safer than a word: `at: 'a lost refund'`.
- Changing one word in `script.md` can break a cue. Run the check after every edit.
- Arrows on a map are straight: put connected nodes in one row or column.
- A code language missing in `Code.tsx` needs one import line.
- The first run downloads a headless browser, about 140 MB.
