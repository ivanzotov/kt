# kt

A Claude Code skill that explains a module, pull request or task to a developer who has never seen the code. It makes a designed PDF or a narrated video, whichever you ask for, in the style of the project it runs in.

## Install

From the root of this repository:

```bash
ln -s "$PWD" ~/.claude/skills/kt
```

The video needs a Mac with Apple silicon and macOS 26 or newer, Node.js, Python 3, uv, ffmpeg and the Xcode command line tools. The voice is [Caramel-2](https://cloudy.so/caramel): free, offline, about 4 GB on disk.

## Use

```
/kt <target> [pdf | video] [language] [length] [reference]
```

```
/kt billing pdf
/kt billing video
/kt https://github.com/example/shop/pull/42 video short
```

The skill shows a sample and waits for your approval before it builds everything.

## Files

- [SKILL.md](SKILL.md): goal, research, the project's style, accuracy and writing rules
- [references/pdf.md](references/pdf.md): chapters, length and checks of the PDF
- [references/video.md](references/video.md): story, narration, scenes, voice and checks of the video
- [references/design.md](references/design.md): grid, diagrams, icons, code, logos, illustrations
- [assets/video](assets/video): the Remotion template; colours and fonts live only in `src/theme.ts`
