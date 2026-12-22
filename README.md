# kt

A Claude Code skill that builds a knowledge transfer PDF on one module, for a developer who has never seen the codebase.

## Install

From the root of this repository:

```bash
ln -s "$PWD" ~/.claude/skills/kt
```

## Use

```
/kt <module> [language] [reference.pdf]
```

Without a reference PDF, the skill first shows a 5-page sample and waits for your approval.

## Files

- [SKILL.md](SKILL.md): goal, workflow, chapters, accuracy and writing rules
- [references/design.md](references/design.md): grid, diagrams, code, endpoints, logos, illustrations
