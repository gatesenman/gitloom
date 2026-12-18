import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAiReview } from '../../src/main/health/aiReview.ts';

const one = (sev) => parseAiReview(`### 空指针风险\n严重级别：${sev}\n文件：src/a.ts:12\n这里可能为空，需要判空处理后再使用。\n`);

test('中文单字级别：高 / 中 / 低 分别映射为 high / medium / low（原先全部落到 medium）', () => {
  assert.equal(one('高')[0].severity, 'high');
  assert.equal(one('中')[0].severity, 'medium');
  assert.equal(one('低')[0].severity, 'low');
});
test('中文多字与英文级别保持', () => {
  assert.equal(one('严重')[0].severity, 'critical');
  assert.equal(one('高危')[0].severity, 'high');
  assert.equal(one('低危')[0].severity, 'low');
  assert.equal(one('High')[0].severity, 'high');
  assert.equal(one('info')[0].severity, 'info');
});
test('位置与标题被抽取', () => {
  const f = one('高')[0];
  assert.equal(f.evidence.path, 'src/a.ts');
  assert.equal(f.evidence.line, 12);
  assert.match(f.title, /空指针风险/);
  assert.equal(f.category, 'review');
});
test('无结构文本回退为摘要级发现；空文本返回空数组', () => {
  const r = parseAiReview('整体不错');
  assert.equal(r.length, 1);
  assert.equal(r[0].title, 'AI 审查摘要');
  assert.deepEqual(parseAiReview('   '), []);
});
