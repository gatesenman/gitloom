import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCheckIgnoreVerbose, explainIgnore, parseIgnoreContent } from '../../src/main/git/gitignore.ts';

test('Windows 绝对路径来源（盘符冒号）能解析出行号与规则（原先退化为整行 pattern）', () => {
  const r = parseCheckIgnoreVerbose('C:/Users/me/.config/git/ignore:3:*.log\tbuild/app.log\n');
  assert.deepEqual(r, { ignored: true, source: 'C:/Users/me/.config/git/ignore', line: 3, pattern: '*.log', path: 'build/app.log' });
});
test('被 ! 取消忽略的规则 → ignored=false（原先误报为「会被忽略」）', () => {
  const r = parseCheckIgnoreVerbose('.gitignore:5:!keep.log\tkeep.log');
  assert.equal(r.ignored, false);
  assert.equal(r.pattern, '!keep.log');
  assert.equal(r.line, 5);
  assert.match(explainIgnore(r), /不会被忽略/);
});
test('普通相对路径来源与多行取最后一条', () => {
  const r = parseCheckIgnoreVerbose('.gitignore:1:*.tmp\ta.tmp\nsub/.gitignore:2:a.tmp\ta.tmp');
  assert.deepEqual(r, { ignored: true, source: 'sub/.gitignore', line: 2, pattern: 'a.tmp', path: 'a.tmp' });
  assert.match(explainIgnore(r), /sub\/\.gitignore 第 2 行/);
});
test('空输出 → 未忽略；无法解析的行 → ignored 并保留原文', () => {
  assert.deepEqual(parseCheckIgnoreVerbose('  \n'), { ignored: false });
  assert.deepEqual(parseCheckIgnoreVerbose('weird'), { ignored: true, pattern: 'weird' });
});
test('parseIgnoreContent 区分注释/空行/否定', () => {
  const l = parseIgnoreContent('# c\n\n*.log\n!keep.log\r\n');
  assert.equal(l[0].comment, true);
  assert.equal(l[1].blank, true);
  assert.equal(l[3].negated, true);
  assert.equal(l[3].pattern, 'keep.log');
});
