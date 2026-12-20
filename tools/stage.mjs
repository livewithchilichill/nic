/* 组装可发布的静态目录 dist/：只放站点运行时文件，排除开发脚本与设计存档。
   用法：node tools/stage.mjs（先跑 tools/build-notices.mjs） */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

const FILES = [
  'index.html', '404.html', 'team.html', 'chili.html', 'network.html',
  'domains.html', 'mail.html', 'shorturl.html', 'auth.html', 'rss.html',
  'support.html', 'whois.html', 'status.html',
  'feed.xml', 'opml.xml', 'CNAME'
];
const DIRS = ['assets', 'css', 'js', 'notices', 'feeds'];
/* 其他项目发布进本仓库的目录：存在就复制，缺席不报错（例如 CCFacts 项目主页推送的 ccfacts/） */
const OPTIONAL_DIRS = ['ccfacts'];

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

for (const f of FILES) {
  if (!existsSync(f)) throw new Error('missing file: ' + f);
  cpSync(f, join('dist', f));
}
for (const d of DIRS) {
  if (!existsSync(d)) throw new Error('missing directory: ' + d);
  cpSync(d, join('dist', d), { recursive: true });
}
const copiedOptional = OPTIONAL_DIRS.filter((d) => existsSync(d));
for (const d of copiedOptional) {
  cpSync(d, join('dist', d), { recursive: true });
}

console.log('STAGE OK: dist/ = ' + FILES.length + ' files + ' + [...DIRS, ...copiedOptional].join(', '));
