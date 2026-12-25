import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync,
  readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDeanchor, detectMemoryBackends, recallMemory, runSetup, writeMarkdownCard } from '../src/index.mjs';

function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'de-anchor test '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const cli = fileURLToPath(new URL('../bin/de-anchor.mjs', import.meta.url));
function run(cwd, script, status, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  assert.equal(result.status, status, result.stderr + result.stdout);
  return JSON.parse(status === 2 ? result.stderr : result.stdout);
}

test('literal terms, English and Chinese echoes and negations', () => {
  for (const text of ['as in your example', 'Like you mentioned', '就像你刚才举的例子', '正如你提到的']) {
    assert.equal(checkDeanchor({ text }).hits[0].type, 'echo_phrasing');
  }
  for (const text of ["don't mention X", 'Don’t mention Y', '不要提它', '别像那样']) {
    assert.equal(checkDeanchor({ text }).hits[0].type, 'pink_elephant');
  }
  assert.equal(checkDeanchor({ text: 'A+B 图案', ban: ['a+b', '图案'] }).hitCount, 2);
  assert.equal(checkDeanchor({ text: 'Design a periodic shield cycle', ban: 'game,shield_spell' }).clean, true);
});

test('cards isolate provenance and refuse collisions', async t => {
  const cwd = temp(t);
  const options = { cwd, homeDir: cwd, memoryUrl: 'configured' };
  assert.equal(detectMemoryBackends(options).customEndpoint, true);
  assert.deepEqual(readdirSync(cwd), []);
  const card = { cwd, title: 'Feedback', body: 'Delay the signal', sourceDomain: 'Example "topic"\n---', slug: 'choice' };
  const { file } = writeMarkdownCard(card);
  const raw = readFileSync(file, 'utf8');
  assert.ok(raw.startsWith('---\nsource_domain: ' + JSON.stringify(card.sourceDomain) + '\n---\n'));
  assert.deepEqual(detectMemoryBackends(options).markdown, [join(cwd, '.memory')]);
  assert.throws(() => writeMarkdownCard(card));
  assert.throws(() => writeMarkdownCard({ ...card, slug: '../outside' }));
  assert.deepEqual(readdirSync(join(cwd, '.memory')), ['choice.md']);
  assert.deepEqual((await recallMemory({ cwd, query: 'example' })).results, []);
  assert.deepEqual((await recallMemory({ cwd, query: 'SIGNAL' })).results, [{ file, text: '# Feedback\n\nDelay the signal' }]);
});

test('all project agents, shared hook and original files restore byte-for-byte', t => {
  const cwd = temp(t);
  const config = { cwd, agent: 'all', hook: true };
  assert.ok(runSetup(config).changes.length);
  assert.deepEqual(readdirSync(cwd), []);
  const rules = join(cwd, 'AGENTS.md');
  const skill = join(cwd, '.codex/skills/de-anchor/SKILL.md');
  mkdirSync(join(cwd, '.codex/skills/de-anchor'), { recursive: true });
  writeFileSync(rules, 'First\r\nLast');
  writeFileSync(skill, 'Original');
  config.apply = true;
  const { changes } = runSetup(config);
  assert.equal(changes.filter(c => c.file.endsWith('SKILL.md')).length, 6);
  assert.equal(changes.filter(c => c.backup && existsSync(c.backup)).length, 2);
  assert.deepEqual(runSetup(config).changes, []);
  assert.equal(readFileSync(rules, 'utf8').match(/de-anchor:hook/g).length, 1);
  assert.match(readFileSync(rules, 'utf8'), /think of it as/);
  assert.match(readFileSync(rules, 'utf8'), /without naming the skill/);
  assert.match(readFileSync(skill, 'utf8'), /never mention this skill's name/);
  runSetup({ ...config, uninstall: true, agent: 'codex' });
  assert.match(readFileSync(rules, 'utf8'), /de-anchor:hook/);
  assert.equal(readFileSync(skill, 'utf8'), 'Original');
  runSetup({ cwd, agent: 'all', uninstall: true, apply: true });
  assert.equal(readFileSync(rules, 'utf8'), 'First\r\nLast');
  assert.equal(existsSync(join(cwd, '.claude/skills/de-anchor')), false);
  assert.equal(existsSync(join(cwd, '.windsurfrules')), false);
});

test('global scope, later edits and uninstall preview', t => {
  const cwd = temp(t);
  const homeDir = temp(t);
  const opts = { agent: 'claude', scope: 'global', cwd, homeDir, apply: true };
  runSetup({ ...opts, hook: true });
  const rules = join(homeDir, '.claude/CLAUDE.md');
  appendFileSync(rules, 'keep this\n');
  runSetup({ ...opts, uninstall: true, apply: false });
  assert.match(readFileSync(rules, 'utf8'), /de-anchor:hook/);
  runSetup({ ...opts, uninstall: true });
  assert.equal(readFileSync(rules, 'utf8'), 'keep this\n');
  assert.deepEqual(readdirSync(cwd), []);
});

test('CLI JSON, usage errors, setup and check status', t => {
  const cwd = temp(t);
  assert.equal(run(cwd, cli, 0, 'check', '--text', 'clean').clean, true);
  assert.equal(run(cwd, cli, 1, 'check', '--text', 'Blue', '--ban', 'blue').clean, false);
  assert.ok(run(cwd, cli, 2, 'check').error);
  assert.ok(run(cwd, cli, 2, 'setup', '--agent', 'unknown').error);
  assert.equal(run(cwd, cli, 0, 'setup', '--agent', 'codex').dryRun, true);
  assert.deepEqual(readdirSync(cwd), []);
  assert.ok(run(cwd, cli, 0, 'card', '--title', 'A', '--body', 'text').file);
  assert.equal(run(cwd, cli, 0, 'recall', '--query', 'text').results.length, 1);
  assert.ok(run(cwd, cli, 0, 'detect').defaultDir);
});

test('each skill script runs outside the package', t => {
  const cwd = temp(t);
  for (const name of ['deanchor_check.mjs', 'memory_bridge.mjs']) {
    copyFileSync(new URL('../skills/de-anchor/scripts/' + name, import.meta.url), join(cwd, name));
  }
  assert.equal(run(cwd, 'deanchor_check.mjs', 1, '--text', '不要提它').hitCount, 1);
  assert.ok(run(cwd, 'memory_bridge.mjs', 0, 'markdown-card', '--title', 'Test', '--body', 'revisit').file);
  assert.equal(run(cwd, 'memory_bridge.mjs', 0, 'recall', '--query', 'revisit').results.length, 1);
});

test('local skill edits survive repeat setup and uninstall', t => {
  const cwd = temp(t);
  const opts = { cwd, agent: 'codex', apply: true, hook: true };
  runSetup(opts);
  const skill = join(cwd, '.codex/skills/de-anchor/SKILL.md');
  writeFileSync(skill, 'personal notes');
  for (const uninstall of [true, false]) {
    assert.throws(() => runSetup({ ...opts, uninstall }), /Modified skill/);
    assert.equal(readFileSync(skill, 'utf8'), 'personal notes');
  }
});

test('restoring a manually removed hook preserves replacement rules', t => {
  const cwd = temp(t);
  const opts = { cwd, agent: 'codex', apply: true, hook: true };
  runSetup(opts);
  const rules = join(cwd, 'AGENTS.md');
  writeFileSync(rules, 'replacement rules');
  runSetup(opts);
  runSetup({ ...opts, uninstall: true });
  assert.equal(readFileSync(rules, 'utf8'), 'replacement rules');
});
