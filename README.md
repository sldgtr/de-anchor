# de-anchor

[简体中文](README.zh-CN.md) · Node.js 20+ · MIT · Zero dependencies

When a user gives an example, find out which effect matters before designing around it. “Make it feel like a rehearsal” might mean a preview of consequences or a chance to retry. The [skill](skills/de-anchor/SKILL.md) asks which, then carries only the answer into the design.

## Quick start

```sh
git clone https://github.com/sldgtr/de-anchor.git
cd de-anchor
node bin/de-anchor.mjs check --text "Show the cost before commitment." --ban "rehearsal,stage"
```

No `npm install` or API key is required. Checks return JSON. Exit 0 means no matches, 1 flags a literal substring, echo or negative reminder, and 2 indicates an error. Review disguised copying manually. The CLI does not launch agents.

## Setup

Preview, install, then remove when finished. The optional hook adds one marked instruction line.

```sh
node bin/de-anchor.mjs setup --agent codex --hook
node bin/de-anchor.mjs setup --agent codex --hook --apply
node bin/de-anchor.mjs setup --agent codex --uninstall --apply
```

Use lowercase agent names or `all`. Project scope defaults to the working directory. `--scope global` uses your home. Append `/skills/de-anchor` to each base. Rule discovery depends on the client and version.

| Agent | Project base | Project rule | Global base | Global rule |
| --- | --- | --- | --- | --- |
| Codex | `.codex` | `AGENTS.md` | `.codex` | `.codex/AGENTS.md` |
| Claude | `.claude` | `CLAUDE.md` | `.claude` | `.claude/CLAUDE.md` |
| OpenCode | `.opencode` | `AGENTS.md` | `.config/opencode` | `.config/opencode/AGENTS.md` |
| Gemini | `.gemini` | `GEMINI.md` | `.gemini` | `.gemini/GEMINI.md` |
| Cursor | `.cursor` | `.cursor/rules/de-anchor.mdc` | `.cursor` | `.cursor/rules/de-anchor.mdc` |
| Windsurf | `.windsurf` | `.windsurfrules` | `.codeium/windsurf` | `.codeium/windsurf/memories/global_rules.md` |

Keep `.de-anchor-install/` and timestamped `.bak` files private and in place for uninstall. Uninstall restores originals, keeps unrelated rule edits and stops on modified skill files. Review backups before removing them.

## Checks and memory

```sh
node bin/de-anchor.mjs check --file brief.md --ban "carousel,parade"
node bin/de-anchor.mjs detect
node bin/de-anchor.mjs card --title "Timing" --body "Show the cost before commitment." --source-domain planning
node bin/de-anchor.mjs recall --query cost
```

Cards are new Markdown files in `.memory/` by default. Use `--dir` to select a vault folder. Local recall searches body text and skips YAML metadata. Only `recall --remote` sends queries to `DE_ANCHOR_MEMORY_URL`. See [memory adapters](skills/de-anchor/references/memory-adapters.md).

The ESM entry exports `checkDeanchor`, `runSetup`, `detectMemoryBackends`, `writeMarkdownCard` and `recallMemory`. See [tests](test/de-anchor.test.mjs) for usage.
