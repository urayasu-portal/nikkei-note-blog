// Extract only public canonical URLs. No network, credentials or A8 account data.
import {readFileSync, readdirSync, appendFileSync} from 'node:fs';

const source = readFileSync('src/data/affiliates.ts', 'utf8');
const programs = [...source.matchAll(/id: '([a-z-]+)',\s*name: '([^']+)',\s*category: '[a-z]+',\s*status: 'approved',\s*html: `([^`]+)`/g)]
  .map(([, id, name, html]) => ({id, name, html, urls: new Set()}));
if (!programs.length) throw new Error('A8.net 配布原文を確認できません');
const requested = new Set(process.argv.slice(2).map(x => x.split('/').filter(Boolean).at(-1).replace(/\.mdx?$/, '')));
const missing = new Set(requested);
const warnings = [];
const slugs = readdirSync('dist/blog', {withFileTypes:true})
  .filter(d => d.isDirectory() && /^\d{8}-[a-z0-9-]+$/.test(d.name))
  .map(d => d.name).sort().reverse();
if (!slugs.length) throw new Error('記事のビルド結果がありません');
for (const slug of slugs) {
  if (requested.size && !requested.has(slug)) continue;
  missing.delete(slug);
  const html = readFileSync('dist/blog/' + slug + '/index.html', 'utf8');
  const url = 'https://nikkei-note.com/blog/' + slug + '/';
  const found = programs.filter(p => html.includes(p.html));
  const count = (html.match(/href="https:\/\/px\.a8\.net\//g) || []).length;
  if (!count && !found.length) continue;
  if (!html.includes('rel="canonical" href="' + url + '"') ||
      !html.includes('本記事はアフィリエイト広告を含みます。') ||
      found.reduce((total,p) => total + html.split(p.html).length - 1,0) !== count ||
      (found.some(p => p.id === 'dmm-kabu') && !html.includes('https://kabu.dmm.com/lp/ad-aa/general/'))) {
    warnings.push(slug);
    continue;
  }
  for (const p of found) p.urls.add(url);
}
const lines = ['## A8.net 掲載URLの提出確認', '',
  '本番表示を確認し、各案件で提出済みのURLを除外してから提出してください。提出後は管理画面の一覧で照合します。詳細は AGENTS.md を参照してください。', ''];
if (missing.size || warnings.length)
  lines.push('要確認（抽出対象外） ' + [...missing, ...warnings].join('、'), '');
for (const p of programs) {
  lines.push('<details><summary>' + p.name + '　掲載 ' + p.urls.size + ' 件（提出状況は未照合）</summary>', '',
    '```', ...p.urls, '```', '', '</details>', '');
}
const report = lines.join('\n') + '\n';
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
else process.stdout.write(report);
if (missing.size || warnings.length) process.exitCode = 1;
