# Memory adapters

Use only authorized stores. Inspect the connected tools and their schemas first. These are integration guidelines for the host agent. The bundled bridge supports Markdown and a custom recall endpoint.

| Store | Write | Recall |
| --- | --- | --- |
| @modelcontextprotocol/server-memory | Create a neutral concept entity and add one observation per mechanism. Omit provenance if metadata is unavailable. | Search nodes by effect and open only relevant entities. |
| Mem0 / OpenMemory | Add a distilled fact within the correct user or project scope. Set source_domain as metadata if supported. | Search within the same scope and exclude matching domains. |
| Graphiti / Zep | Add a short decision episode in the authorized group. Record revisions separately. | Search facts by function and check validity dates. |
| Letta / MemGPT | Use archival memory for concepts. Reserve core blocks for confirmed durable preferences. | Search archives and inject only relevant sentences. |
| Basic Memory, Obsidian, Claude Auto-Memory, .memory/ | Choose the writable notes directory explicitly. Keep source_domain in YAML and use a neutral title. | Search the body only. Keep frontmatter out of prompts. |

If a backend indexes metadata as prompt text, omit provenance. When filters are unavailable, filter locally before passing results on. Never mirror the whole conversation across stores.

From the skill directory, run `node scripts/memory_bridge.mjs detect` for local hints. An Obsidian marker indicates a vault. Write notes in the vault itself, outside its configuration folder. Detection does not probe servers or establish write access.

```sh
node scripts/memory_bridge.mjs markdown-card --dir .memory --title "Reversible choices" --body "Allow revision until the next commitment." --source-domain planning
node scripts/memory_bridge.mjs recall --dir .memory --query revision
```

Local recall checks immediate Markdown files only, strips leading YAML and returns matching bodies with paths. Use only the text field for a brief. The bridge does not update host indexes.

Optional remote recall requires `DE_ANCHOR_MEMORY_URL` and `recall --remote --query revision`. The endpoint receives a JSON POST with `{"query":"revision","limit":6}` and should return `{"results":["..."]}` with already filtered text. Redirects are rejected. No remote writes or automatic fallback.
