import test from 'node:test';
import assert from 'node:assert/strict';
import { hygieneFindings } from '../../src/main/health/hygiene.ts';

const names = (n, p = 'f') => Array.from({ length: n }, (_, i) => `${p}${i}.txt`);
const base = { conflicted: [], staged: [], unstaged: [] };

test('「大量未暂存」发现的 id 不随文件数变化（原先 31 与 32 个文件 id 不同）', () => {
  const a = hygieneFindings({ ...base, unstaged: names(31) }).find((f) => f.title.startsWith('大量未暂存'));
  const b = hygieneFindings({ ...base, unstaged: names(45) }).find((f) => f.title.startsWith('大量未暂存'));
  assert.ok(a && b);
  assert.equal(a.id, b.id);
});
test('「暂存区文件较多」同样使用稳定 id', () => {
  const a = hygieneFindings({ ...base, staged: names(50) }).find((f) => f.title.startsWith('暂存区'));
  const b = hygieneFindings({ ...base, staged: names(77) }).find((f) => f.title.startsWith('暂存区'));
  assert.equal(a.id, b.id);
});
test('只有未跟踪文件时证据路径回退到第一个未跟踪文件', () => {
  const f = hygieneFindings({ ...base, untracked: names(40, 'u') }).find((x) => x.title.startsWith('大量未暂存'));
  assert.equal(f.evidence.path, 'u0.txt');
});
test('阈值与严重级别不变；不同类别 id 不冲突', () => {
  assert.equal(hygieneFindings({ ...base, unstaged: names(29) }).length, 0);
  assert.equal(hygieneFindings({ ...base, unstaged: names(30) })[0].severity, 'low');
  assert.equal(hygieneFindings({ ...base, unstaged: names(80) })[0].severity, 'medium');
  const all = hygieneFindings({ conflicted: ['a'], staged: names(50), unstaged: names(30), operation: 'merge', detached: true });
  assert.equal(new Set(all.map((f) => f.id)).size, all.length);
});
