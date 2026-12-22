# Working on this repository

This repository is one agent skill. The root is the skill folder: whoever installs it gets `SKILL.md` and everything it links to.

| Path | What it is |
|---|---|
| `SKILL.md` | The entry point. Loaded whenever the skill runs, so only what both formats need |
| `references/` | Read only for the format that was asked for |
| `scripts/` | Scripts the agent runs from the skill folder |
| `assets/pdf/` | The PDF template: grid, vertical rhythm, blocks, check and a sample, copied into every new PDF |
| `assets/video/` | The Remotion template, copied into every new video |
| `.claude-plugin/` | The plugin manifest and the marketplace entry |
| `.github/` | Checks and the pictures for the README. The skill never reads it |

## Rules

- **No project data.** The repository is public. No names, code, colours or retold designs from real projects. Examples come from the made-up book shop in `assets/video/script.md`.
- **Style belongs to the project** the skill runs in. The templates keep placeholder values, and only in `assets/pdf/theme.css` and `assets/video/src/theme.ts`.
- **One rule, one place.** What both formats need goes to `SKILL.md`; the rest goes to one file in `references/`.
- **Version.** Keep it equal in `.claude-plugin/plugin.json` and at the top of `CHANGELOG.md`. Raise it when the behaviour changes: installed plugins update only on a new version.

## Checks

```bash
python3 .github/scripts/check.py
claude plugin validate .
```

After a change in a template, also build its sample in a copy, never in place:

```bash
cp -R assets/pdf /tmp/kt-pdf && cd /tmp/kt-pdf
npm ci && npm run build
```

```bash
cp -R assets/video /tmp/kt-sample && cd /tmp/kt-sample
npm ci && npm run estimate && npm run types && npm run check
```

GitHub runs the same checks, except the voice: it needs a Mac with Apple silicon.
