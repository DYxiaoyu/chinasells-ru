#!/usr/bin/env node
/**
 * 用真实搜索数据生成目录页热词 data/hot-queries.json
 *
 * 数据来源两种，导出成 CSV 都行（两列：搜索词, 次数；分隔符支持 , ; 制表符）：
 *   1) GA4 → 探索 → 事件名 catalog_search → 维度 search_term(参数 query) / 指标 事件数 → 导出 CSV
 *   2) CRM 获客看板 → 询盘导出的「产品/搜索词」列做透视计数
 *
 * 用法：
 *   node tools/update-hot-queries.mjs <导出.csv> [条数=8]
 *
 * 已有的 cat（分类 key）会按搜索词自动保留，新词默认不展开分类。
 */
import fs from 'node:fs';
import path from 'node:path';

const [, , csvPath, topArg] = process.argv;
if (!csvPath) {
  console.error('用法: node tools/update-hot-queries.mjs <导出.csv> [条数=8]');
  process.exit(1);
}
const topN = Math.max(1, Math.min(12, Number(topArg) || 8));
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const outFile = path.join(root, 'data', 'hot-queries.json');

const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter((l) => l.trim());
if (!lines.length) {
  console.error('CSV 是空的');
  process.exit(1);
}

const splitLine = (line) => {
  const cells = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === ';' || ch === '\t')) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
};

// 跳过表头：首行第二列不是数字
let start = 0;
const first = splitLine(lines[0]);
if (first.length > 1 && !/^\d+$/.test((first[1] || '').replace(/[^\d]/g, ''))) start = 1;

const counts = new Map();
for (let i = start; i < lines.length; i++) {
  const cells = splitLine(lines[i]);
  const term = (cells[0] || '').trim();
  if (!term) continue;
  const n = Number(String(cells[1] || '0').replace(/[^\d]/g, '')) || 1;
  counts.set(term, (counts.get(term) || 0) + n);
}

const prev = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : { queries: [] };
const catByTerm = new Map(
  (prev.queries || []).map((x) => [String(x.q || '').toLowerCase(), x.cat || ''])
);

const queries = [...counts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, topN)
  .map(([q, n]) => ({ q, cat: catByTerm.get(q.toLowerCase()) || '', n }));

if (!queries.length) {
  console.error('没解析出任何搜索词，检查 CSV 格式（第一列搜索词、第二列次数）');
  process.exit(1);
}

const payload = {
  updated: new Date().toISOString().slice(0, 10),
  source: 'GA4 / CRM export: ' + path.basename(csvPath),
  note: 'queries 顺序即官网目录页热词顺序；cat 对应 catalog.html 的 data-cat',
  queries,
};

fs.writeFileSync(outFile, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log('已写入 ' + outFile);
queries.forEach((x, i) => console.log(`  ${i + 1}. ${x.q}  (${x.n})  cat=${x.cat || '-'}`));
