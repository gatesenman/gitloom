import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRemotes } from '../../src/main/git/parse.ts';

test('本地路径含空格的远程不再被丢弃', () => {
  const out = 'origin\tC:/My Repo/proj.git (fetch)\norigin\tC:/My Repo/proj.git (push)\n';
  assert.deepEqual(parseRemotes(out), [{ name: 'origin', fetchUrl: 'C:/My Repo/proj.git', pushUrl: 'C:/My Repo/proj.git' }]);
});
test('常规远程与 fetch/push 不同 URL', () => {
  const out = 'origin\thttps://github.com/a/b.git (fetch)\norigin\tgit@github.com:a/b.git (push)\nup\thttps://x.com/y.git (fetch)\nup\thttps://x.com/y.git (push)\r\n';
  const r = parseRemotes(out);
  assert.equal(r.length, 2);
  assert.equal(r[0].fetchUrl, 'https://github.com/a/b.git');
  assert.equal(r[0].pushUrl, 'git@github.com:a/b.git');
  assert.equal(r[1].pushUrl, 'https://x.com/y.git');
});
test('空输出与非法行', () => {
  assert.deepEqual(parseRemotes(''), []);
  assert.deepEqual(parseRemotes('garbage line'), []);
});
