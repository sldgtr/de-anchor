#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import { checkCommand } from '../src/checker.mjs';
import { memoryCommand } from '../src/memory.mjs';
import { runSetup } from '../src/setup.mjs';

const [command, ...args] = process.argv.slice(2);
const help = [
  'de-anchor check (--text TEXT | --file PATH) [--ban a,b]',
  'de-anchor detect',
  'de-anchor card --title TITLE (--body TEXT | --body-file PATH) [--source-domain DOMAIN] [--dir DIR] [--slug ID]',
  'de-anchor recall --query TEXT [--dir DIR] [--limit N] [--remote]',
  'de-anchor setup --agent codex|claude|opencode|gemini|cursor|windsurf|all',
  '                [--scope project|global] [--hook] [--uninstall] [--apply]',
  'Setup previews changes unless --apply is supplied.'
].join('\n');

try {
  if (!command || ['--help', '-h', 'help'].includes(command) || args.includes('--help')) console.log(help);
  else if (['--version', '-v'].includes(command)) {
    console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
  } else if (command === 'check') checkCommand(args);
  else {
    const flag = { type: 'boolean' };
    const str = { type: 'string' };
    const result = command === 'setup' ? runSetup(parseArgs({ args, options: {
      agent: str, scope: str, apply: flag, hook: flag, uninstall: flag
    } }).values) : await memoryCommand([command, ...args]);
    console.log(JSON.stringify(result, null, 2));
  }
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 2;
}
