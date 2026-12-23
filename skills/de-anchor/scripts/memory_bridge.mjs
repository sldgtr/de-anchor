#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, existsSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

function directory(path) {
  return lstatSync(path, { throwIfNoEntry: false })?.isDirectory();
}

export function detectMemoryBackends({ cwd = process.cwd(), homeDir = homedir(),
  memoryUrl = process.env.DE_ANCHOR_MEMORY_URL } = {}) {
  const markdown = ['.memory', '.obsidian', '.claude/memory', 'memory']
    .map(name => resolve(cwd, name)).concat(resolve(homeDir, '.claude/memory'));
  return { markdown: [...new Set(markdown.filter(directory))],
    customEndpoint: Boolean(memoryUrl), defaultDir: resolve(cwd, '.memory') };
}

export function writeMarkdownCard({ cwd = process.cwd(), dir = '.memory', title, body,
  sourceDomain = 'unspecified', slug = randomUUID() }) {
  if (!title?.trim() || !body?.trim() || /[\r\n]/.test(title)) throw new Error('Provide a one-line title and body');
  if (!/^[a-z0-9][a-z0-9_-]{0,99}$/i.test(slug)) throw new Error('Invalid card slug');
  const folder = resolve(cwd, dir);
  mkdirSync(folder, { recursive: true });
  if (!directory(folder)) throw new Error('Expected a regular directory');
  const file = resolve(folder, slug + '.md');
  const temp = resolve(folder, '.' + randomUUID() + '.tmp');
  const content = ['---', 'source_domain: ' + JSON.stringify(sourceDomain), '---', '',
    '# ' + title.trim(), '', body.trim(), ''].join('\n');
  writeFileSync(temp, content, { flag: 'wx', mode: 0o600 });
  // Publish the complete file in one operation, refusing collisions.
  try { linkSync(temp, file); }
  finally { unlinkSync(temp); }
  return { file };
}

export async function recallMemory({ cwd = process.cwd(), dir = '.memory', query, limit = 6,
  remote = false, memoryUrl = process.env.DE_ANCHOR_MEMORY_URL }) {
  if (!query?.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Provide a query and an integer limit from 1 to 100');
  }
  if (remote) {
    if (!memoryUrl) throw new Error('Set DE_ANCHOR_MEMORY_URL for remote recall');
    const response = await fetch(memoryUrl, { method: 'POST', redirect: 'error',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, limit }),
      signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Recall failed with HTTP ' + response.status);
    const { results } = await response.json();
    if (!Array.isArray(results)) throw new Error('Expected results array');
    return { results: results.slice(0, limit) };
  }
  const folder = resolve(cwd, dir);
  const results = [];
  if (directory(folder)) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
      const file = resolve(folder, entry.name);
      const text = readFileSync(file, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').trim();
      if (text.toLowerCase().includes(query.trim().toLowerCase())) results.push({ file, text });
      if (results.length >= limit) break;
    }
  }
  return { results };
}

export async function memoryCommand([command, ...args]) {
  const str = { type: 'string' };
  const options = { detect: {}, recall: { query: str, dir: str, limit: str, remote: { type: 'boolean' } },
    card: { dir: str, title: str, body: str, 'body-file': str, 'source-domain': str, slug: str } };
  if (command === 'markdown-card') command = 'card';
  if (!Object.hasOwn(options, command)) throw new Error('Expected detect, recall or card');
  const { values } = parseArgs({ args, options: options[command] });
  if (command === 'detect') return detectMemoryBackends();
  if (command === 'recall') return recallMemory({ ...values, limit: Number(values.limit ?? 6) });
  const path = values['body-file'];
  if (path != null && values.body != null) throw new Error('Choose --body or --body-file');
  return writeMarkdownCard({ ...values, sourceDomain: values['source-domain'],
    body: path == null ? values.body : readFileSync(path, 'utf8') });
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await memoryCommand(process.argv.slice(2)), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}
