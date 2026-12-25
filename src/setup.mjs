import { createHash, randomUUID } from 'node:crypto';
import { constants, copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync,
  renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const agents = {
  codex: ['.codex', 'AGENTS.md', '.codex', '.codex/AGENTS.md'],
  claude: ['.claude', 'CLAUDE.md', '.claude', '.claude/CLAUDE.md'],
  opencode: ['.opencode', 'AGENTS.md', '.config/opencode', '.config/opencode/AGENTS.md'],
  gemini: ['.gemini', 'GEMINI.md', '.gemini', '.gemini/GEMINI.md'],
  cursor: ['.cursor', '.cursor/rules/de-anchor.mdc', '.cursor', '.cursor/rules/de-anchor.mdc'],
  windsurf: ['.windsurf', '.windsurfrules', '.codeium/windsurf', '.codeium/windsurf/memories/global_rules.md']
};
const rule = '- Silently apply de-anchor when an example, analogy, or reference conveys intent ("like...", "think of it as...", "similar to...", "打个比方", "就像…"). Extract the mechanism, avoid echoes, and clarify ambiguity without naming the skill. <!-- de-anchor:hook -->';
const source = fileURLToPath(new URL('../skills/de-anchor/', import.meta.url));
const digest = data => createHash('sha256').update(data).digest('hex');

function* files(dir = '') {
  for (const entry of readdirSync(join(source, dir), { withFileTypes: true })) {
    const name = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(name);
    else if (entry.isFile()) yield name;
  }
}

function readSafe(root, file) {
  for (let path = file; path !== root && path !== dirname(path); path = dirname(path)) {
    if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Linked path: ' + path);
  }
  return lstatSync(file, { throwIfNoEntry: false }) ? readFileSync(file) : null;
}

function replace(file, data) {
  if (data === null) return unlinkSync(file);
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, data, { flag: 'wx', mode: 0o600 });
  renameSync(temp, file);
}

function cleanup(dir) {
  try { rmdirSync(dir); }
  catch (error) { if (!['ENOTEMPTY', 'ENOENT', 'EEXIST'].includes(error.code)) throw error; }
}

export function runSetup({ agent, scope = 'project', apply = false, hook = false,
  uninstall = false, cwd = process.cwd(), homeDir = homedir() } = {}) {
  if (!['project', 'global'].includes(scope)) throw new Error('Expected project or global scope');
  const root = resolve(scope === 'project' ? cwd : homeDir);
  const read = file => readSafe(root, file);
  const stateDir = join(root, '.de-anchor-install');
  const targets = new Map();
  const names = agent === 'all' ? Object.keys(agents) : [agent];
  for (const name of names) {
    if (!Object.hasOwn(agents, name)) throw new Error('Specify a supported --agent or all');
    const [base, rules] = agents[name].slice(scope === 'project' ? 0 : 2);
    const skill = join(root, base, 'skills', 'de-anchor');
    for (const relative of files()) {
      targets.set(join(skill, relative), { owners: [name], skill, relative });
    }
    if (hook || uninstall) {
      const path = join(root, rules);
      const owners = targets.get(path)?.owners ?? [];
      targets.set(path, { owners: [...owners, name] });
    }
  }

  const changes = [];
  const actions = [];
  for (const [file, target] of targets) {
    const state = join(stateDir, digest(file) + '.json');
    const record = read(state);
    const previous = record && JSON.parse(record);
    if (uninstall && !previous) continue;
    const current = read(file);
    const edited = previous && current && digest(current) !== previous.hash;
    if (edited && target.skill) throw new Error('Modified skill, review before changing: ' + file);
    let next = current;
    let info = previous;
    let suffix = previous?.backup ?? null;
    if (uninstall) {
      const owners = previous.owners.filter(name => !names.includes(name));
      if (owners.length) info = { ...previous, owners };
      else {
        if (suffix && !/^\.\d+-[a-f0-9-]+\.bak$/.test(suffix)) throw new Error('Invalid backup name');
        if (edited) {
          const text = current.toString();
          next = Buffer.from(text.split(/(?<=\n)/).filter(line => line.trim() !== rule).join(''));
        } else {
          next = suffix ? read(file + suffix) : null;
          if (suffix && !next) throw new Error('Missing backup for ' + file);
        }
        info = null;
      }
    } else {
      if (target.skill) next = readFileSync(join(source, target.relative));
      else {
        const text = current?.toString() ?? '';
        if (text.includes('<!-- de-anchor:hook -->')) {
          if (!previous) continue;
        } else {
          const eol = text.includes('\r\n') ? '\r\n' : '\n';
          next = Buffer.from(text + (text && !text.endsWith('\n') ? eol : '') + rule + eol);
        }
      }
      const owners = [...new Set([...(previous?.owners ?? []), ...target.owners])];
      info = { owners, hash: previous?.hash ?? digest(next), backup: suffix };
    }
    const changed = current === null ? next !== null : next === null || !current.equals(next);
    if (!changed && !previous) continue;
    const backup = changed && current && (!uninstall || digest(current) !== previous.hash)
      ? '.' + Date.now() + '-' + randomUUID() + '.bak' : null;
    if (info && changed) {
      info.hash = digest(next);
      if (!previous || edited) info.backup = backup;
    }
    if (!changed && JSON.stringify(info) === JSON.stringify(previous)) continue;
    changes.push({ file, action: !changed ? 'ownership' : next === null ? 'remove' :
      uninstall ? 'restore' : current ? 'update' : 'create', backup: backup && file + backup });
    actions.push(() => {
      if (backup) copyFileSync(file, file + backup, constants.COPYFILE_EXCL);
      if (changed) replace(file, next);
      replace(state, info && JSON.stringify(info));
      if (uninstall && target.skill) {
        for (let dir = dirname(file); dir.startsWith(target.skill + sep); dir = dirname(dir)) cleanup(dir);
        cleanup(target.skill);
      }
    });
  }
  if (apply) {
    for (const action of actions) action();
    if (uninstall && actions.length) cleanup(stateDir);
  }
  return { agent, scope, dryRun: !apply, changes };
}
