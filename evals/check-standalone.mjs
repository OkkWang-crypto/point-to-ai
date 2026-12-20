import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const file = process.argv[2] || 'Point-to-AI-V080.html';
const source = readFileSync(file, 'utf8');
const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
assert.ok(scripts.length, 'The standalone page must contain its own scripts');

let count = 0;
for (const [, attributes, script] of scripts) {
  assert.doesNotMatch(attributes, /\bsrc\s*=/i, 'The page must run without external JavaScript');
  if (/\btype\s*=\s*['"]application\//i.test(attributes)) continue;
  new Script(script, { filename: `${file}#script-${++count}` });
}
console.log(`${count} inline scripts parsed`);
