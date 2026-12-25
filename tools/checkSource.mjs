// Reads game/ and reports anything the host would block or that would not
// resolve offline.
//   node tools/checkSource.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const game = resolve(import.meta.dirname, '..', 'game');
const files = readdirSync(game, { recursive: true }).map((name) => join(game, name)).filter((path) => statSync(path).isFile());
const importMap = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(join(game, 'index.html'), 'utf8'))[1]).imports;

const blocked = {
  'eval': /\beval\s*\(/,
  'new Function': /\bnew\s+Function\b/,
  'service worker': /serviceWorker/,
  'cookie': /document\.cookie/,
  'data: script': /data:(text|application)\/javascript/,
};
const outside = /(?:https?:)?\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+/i;
const troubles = [];
const report = (path, trouble) => troubles.push(`${relative(game, path)}: ${trouble}`);

for (const path of files) {
  if (!/\.(js|html|css)$/.test(path)) continue;
  const source = readFileSync(path, 'utf8'), vendored = path.includes('/vendor/');
  for (const [name, pattern] of Object.entries(blocked)) if (pattern.test(source)) report(path, name);
  if (!vendored && outside.test(source)) report(path, `outside address ${outside.exec(source)[0]}`);
  if (!path.endsWith('.js')) continue;
  for (const [, wanted] of source.matchAll(/(?:from|import)\s*\(?\s*["']([^"'\n]+)["']/g)) {
    if (vendored && !/^\.{0,2}\//.test(wanted)) continue;
    const target = wanted.startsWith('.') ? resolve(dirname(path), wanted) : importMap[wanted] && resolve(game, importMap[wanted]);
    if (!target || !target.startsWith(game) || !existsSync(target)) report(path, `cannot find ${wanted}`);
  }
}

const bytes = files.reduce((sum, path) => sum + statSync(path).size, 0);
console.log(troubles.length ? troubles.join('\n') : `${files.length} files, ${(bytes / 1024).toFixed(0)} KiB, nothing blocked`);
process.exitCode = troubles.length ? 1 : 0;
