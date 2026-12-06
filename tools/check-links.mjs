/* PNIC 静态站本地链接检查：所有 HTML 的 href/src 必须指向存在的本地文件。
   用法：node tools/check-links.mjs（存在断链即非零退出） */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (extname(p) === '.html') out.push(p);
  }
  return out;
}

function localTarget(fromFile, raw) {
  let u = raw.split('#')[0].split('?')[0];
  if (!u) return null;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(u)) return null;
  try { u = decodeURIComponent(u); } catch { /* keep raw */ }
  const target = u.startsWith('/') ? resolve(ROOT, '.' + u) : resolve(dirname(fromFile), u);
  if (existsSync(target)) return target;
  const index = join(target, 'index.html');
  return existsSync(index) ? index : target;
}

const files = walk(ROOT);
const errors = [];
for (const file of files) {
  const html = readFileSync(file, 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = localTarget(file, m[1]);
    if (target && !existsSync(target)) {
      errors.push(file.slice(ROOT.length + 1).split(sep).join('/') + ' -> ' + m[1]);
    }
  }
}

if (errors.length) {
  console.error('LINK FAIL: ' + errors.length + ' broken reference(s)');
  errors.forEach((e) => console.error('  ' + e));
  process.exit(1);
}
console.log('LINK OK: ' + files.length + ' HTML files, no broken local href/src');
