#!/usr/bin/env node
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const patterns = [
  ['echo_phrasing', /\b(?:(?:as in|like|similar to|just like|based on) your (?:example|analogy|reference)|(?:as|like) you (?:mentioned|said|suggested)|like the example you)\b/i],
  ['echo_phrasing', /(?:就像|正如|类似于?|好比|参考|如同)你?(?:刚才|前面|之前|上面)?(?:提到?|举|说|给|描述)的|你(?:刚才)?的(?:例子|比喻)/u],
  ['pink_elephant', /\b(?:(?:do not|don['’]t|never|must not)\s+(?:mention|reference|copy|imitate|(?:make it |be |sound )?like)|(?:avoid|without)\s+(?:mentioning|referencing))\b/i],
  ['pink_elephant', /(?:不要|别|禁止|切勿|不能)(?:再)?(?:提到?|局限在|套用|照搬|模仿|像|跟.+?一样)/u]
];

export function checkDeanchor({ text, ban = [] }) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Expected nonempty text');
  const hits = [];
  const lower = text.toLowerCase();
  for (const term of new Set([ban].flat().flatMap(s => s.split(',')).map(s => s.trim()))) {
    if (term && lower.includes(term.toLowerCase())) hits.push({ type: 'banned_example_token', detail: term });
  }
  for (const [type, pattern] of patterns) {
    const match = pattern.exec(text);
    if (match) hits.push({ type, detail: match[0] });
  }
  return { clean: !hits.length, hitCount: hits.length, hits };
}

export function checkCommand(args) {
  const string = { type: 'string' };
  const { values: { text, file, ban } } = parseArgs({ args, options: {
    text: string, file: string, ban: { ...string, multiple: true }
  } });
  if ((text == null) === (file == null)) throw new Error('Specify --text or --file, optionally --ban a,b');
  const result = checkDeanchor({ text: file == null ? text : readFileSync(file, 'utf8'), ban });
  console.log(JSON.stringify(result, null, 2));
  if (!result.clean) process.exitCode = 1;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { checkCommand(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}
