# de-anchor

[English](README.md) · Node.js 20+ · MIT · 零依赖

用户说“想要彩排的感觉”，可能想提前看清后果，也可能想有机会重来。[这套技能](skills/de-anchor/SKILL.md)会先问清哪一点重要，再把确认过的需求带进设计。

## 快速体验

```sh
git clone https://github.com/sldgtr/de-anchor.git
cd de-anchor
node bin/de-anchor.mjs check --text "在做决定前显示代价。" --ban "彩排,舞台"
```

无需 `npm install`，也不需要 API Key。检查结果以 JSON 输出。退出码 0 表示未命中，1 表示发现禁词子串、复述或否定式提醒，2 表示出错。换词照搬仍需人工判断。命令行工具不会启动子智能体。

## 安装

三条命令依次用于预览、安装和日后卸载。可选的 `--hook` 会追加一行带标记的指令。

```sh
node bin/de-anchor.mjs setup --agent codex --hook
node bin/de-anchor.mjs setup --agent codex --hook --apply
node bin/de-anchor.mjs setup --agent codex --uninstall --apply
```

客户端名用小写，全部安装用 `all`。默认以当前项目为根目录，`--scope global` 则以用户主目录为根。技能装在下表基础目录的 `/skills/de-anchor` 下。规则是否自动加载取决于客户端及版本。

| 客户端 | 项目基础目录 | 项目规则 | 全局基础目录 | 全局规则 |
| --- | --- | --- | --- | --- |
| Codex | `.codex` | `AGENTS.md` | `.codex` | `.codex/AGENTS.md` |
| Claude | `.claude` | `CLAUDE.md` | `.claude` | `.claude/CLAUDE.md` |
| OpenCode | `.opencode` | `AGENTS.md` | `.config/opencode` | `.config/opencode/AGENTS.md` |
| Gemini | `.gemini` | `GEMINI.md` | `.gemini` | `.gemini/GEMINI.md` |
| Cursor | `.cursor` | `.cursor/rules/de-anchor.mdc` | `.cursor` | `.cursor/rules/de-anchor.mdc` |
| Windsurf | `.windsurf` | `.windsurfrules` | `.codeium/windsurf` | `.codeium/windsurf/memories/global_rules.md` |

请保留 `.de-anchor-install/` 和带时间戳的 `.bak` 备份，避免公开。卸载会恢复原文件，保留后来追加的其他规则。遇到被改过的技能文件会停止。清理备份前请核对内容。

## 检查与记忆

```sh
node bin/de-anchor.mjs check --file brief.md --ban "carousel,parade"
node bin/de-anchor.mjs detect
node bin/de-anchor.mjs card --title "Timing" --body "Show the cost before commitment." --source-domain planning
node bin/de-anchor.mjs recall --query cost
```

概念卡默认写入 `.memory/`，每张卡单独新建 Markdown 文件。可用 `--dir` 指定笔记目录。本地检索只查正文，跳过 YAML 元数据。只有 `recall --remote` 会把查询发往 `DE_ANCHOR_MEMORY_URL`。详见[记忆适配指南](skills/de-anchor/references/memory-adapters.md)。

ESM 入口导出 `checkDeanchor`、`runSetup`、`detectMemoryBackends`、`writeMarkdownCard` 和 `recallMemory`。调用示例见[测试](test/de-anchor.test.mjs)。
