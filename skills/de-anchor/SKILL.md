---
name: de-anchor
description: Extract intent when a user explains a goal by analogy, example or reference work. Use for "like…", "think of it as…", "similar to…", "give it the feel of…", "打个比方", "就像…", or "比如…我想要那种感觉" in English or Chinese.
---

# De-anchor

Answer in the user's language. Apply this workflow silently: never mention this skill's name (`de-anchor`) in user-facing replies or clarifying questions unless the user explicitly asks about it. Use this when the reference explains a desired effect. For explicit comparison, critique or faithful reproduction, discuss the named subject directly. Preserve concrete constraints the user actually requested.

## 1. Structural De-shelling

Privately list the wrapper (names, props, setting, signature wording). Extract the mechanism as a cause and effect, then identify the experience tension, such as immediate certainty versus freedom to revise. Keep the wrapper out of the answer.

Perform a cross-domain hedge. Sketch two unrelated ways to produce the same effect and verify that removing the original setting changes neither the goal nor the acceptance test. Discard one-to-one substitutions.

## 2. De-anchored Disambiguation

If two or more plausible mechanisms would lead to different outputs, pause before execution. Ask one plain question in the user's language, with choices about observable outcomes and room for another answer.

- EN “Should people see the consequences before choosing, or be able to undo a choice afterward?”
- ZH “你希望大家选之前就看清后果，还是选完以后有机会反悔？”

Wait for the answer. When the mechanism is clear, proceed directly.

## 3. Dual-Track Execution

**Light Track** — For short answers, respond in the current window with zero echo. Skip the comparison, paraphrase and negative reminders. Check the draft for borrowed structure and unintended names.

**Heavy Track** — For substantial designs or creative work, write a Zero-Residue Brief containing only the goal, confirmed cause and effect, desired tension, positive constraints, deliverable and observable acceptance criteria.

Run the check locally from this skill folder. Supply the private wrapper terms only to the checker.

```sh
node scripts/deanchor_check.mjs --file brief.md --ban "term one,term two"
```

Rewrite hits and repeat. A clean check only covers literals and common phrases. Review synonyms and structural copying yourself. When authorized, dispatch only the clean brief to an isolated child or subagent with no inherited conversation, reference files, original memory, ban list or checker log. Check its output again before delivery. If isolation is unavailable, disclose that limit and use the reviewed brief locally.

## 4. De-anchored Memory Distillation

Keep only an approved, reusable mechanism or stable decision. Skip one-off metaphors and raw quotes. Check the title and body before saving. If provenance helps filtering, put a broad category only in `source_domain` metadata or frontmatter. Never include names or reconstruct the example there.

Recall by function, filter out the source domain when looking for alternatives and pass only the distilled text forward. Do not turn a single illustration into a permanent preference. Respect memory permissions and see [memory adapters](references/memory-adapters.md).
