import test from 'node:test';
import assert from 'node:assert/strict';
import { scanSecretsInDiff } from '../../src/main/health/secrets.ts';

const AWS = 'AKIAABCDEFGHIJKLMNOP';
const hdr = (file) => `diff --git a/${file} b/${file}\nindex 111..222 100644\n--- a/${file}\n+++ b/${file}\n`;
const at = (fs) => fs.map((f) => [f.evidence.path, f.evidence.line]);

test('以 ++ 开头的新增行（raw: +++...）里的密钥不再被漏扫', () => {
  const diff = hdr('a.js') + `@@ -1,2 +1,3 @@\n ctx\n+++k = "${AWS}"\n tail\n`;
  assert.deepEqual(at(scanSecretsInDiff(diff)), [['a.js', 2]]);
});
test('删除行 "-- 注释"（raw: ---...）不会让后续新增行的行号错位', () => {
  const diff = hdr('q.sql') + `@@ -1,3 +1,2 @@\n ctx\n--- old sql comment\n+const k = "${AWS}"\n`;
  assert.deepEqual(at(scanSecretsInDiff(diff)), [['q.sql', 2]]);
});
test('多文件 diff：文件名随 diff --git 切换，行号重置', () => {
  const diff = hdr('a.js') + `@@ -1 +1,2 @@\n ctx\n+const k = "${AWS}"\n` + hdr('b.js') + `@@ -5 +5,2 @@\n ctx\n+const k = "${AWS}"\n`;
  assert.deepEqual(at(scanSecretsInDiff(diff)), [['a.js', 2], ['b.js', 6]]);
});
test('普通新增行、删除行、/dev/null 新文件仍按原行为', () => {
  const diff = `diff --git a/n.txt b/n.txt\nnew file mode 100644\n--- /dev/null\n+++ b/n.txt\n@@ -0,0 +1,2 @@\n+hello\n+const k = "${AWS}"\n`;
  assert.deepEqual(at(scanSecretsInDiff(diff)), [['n.txt', 2]]);
  const del = hdr('d.js') + `@@ -1,2 +1,1 @@\n-const k = "${AWS}"\n ctx\n`;
  assert.equal(scanSecretsInDiff(del).length, 0);
});
