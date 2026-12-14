import { basename } from 'path'
import type { ReviewCliId, ReviewPack, ReviewPackSettings, ReviewSeverity } from '../../shared/review'
import { digest } from './findings'

const revision = 'gitloom-v1 / 2026-12-11'
const priority = { p0: 'critical', p1: 'high', p2: 'medium', p3: 'low' } as const
const levels = { critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info' } as const
const output = 'GitLoom JSON findings；每条给出原始严重度、适用规则、可核对行段、影响和修复建议。'
const ref = (url: string, license: string) => ({ url, license })

function pack(id: string, vendor: string, name: string, references: ReviewPack['references'], dimensions: string[], instructions: string,
  severity: Record<string, ReviewSeverity> = levels): ReviewPack {
  return { id, name, vendor, references, revision, dimensions, instructions, severity, output }
}

export const REVIEW_PACKS: ReviewPack[] = [
  pack('claude-review', 'Anthropic', 'Claude · 低误报与深度审阅', [
    ref('https://github.com/anthropics/claude-plugins-official/tree/main/plugins/code-review', 'Apache-2.0（插件 LICENSE）'),
    ref('https://github.com/anthropics/claude-plugins-official/tree/main/plugins/pr-review-toolkit', '插件 LICENSE：Apache-2.0；README 标为 MIT'),
    ref('https://github.com/anthropics/claude-code-security-review', 'MIT'),
    ref('https://code.claude.com/docs/en/code-review-local', '文档；未核实再分发许可'),
    ref('https://code.claude.com/docs/en/commands', '文档；未核实再分发许可')
  ], ['低误报', '静默失败', '测试缺口', '防御性安全', '类型与注释契约'],
  '先从差异找确定的行为变化，再交叉检查契约、错误传播、类型/注释和测试；证据不足或仅是个人风格的猜测不报告。置信度是证据强弱，不是严重度。'),
  pack('codex-review', 'OpenAI', 'Codex · 按影响分级', [
    ref('https://github.com/openai/codex/blob/main/codex-rs/prompts/templates/review/rubric.md', 'Apache-2.0'),
    ref('https://developers.openai.com/blog/custom-code-review-rules-for-codex', '文档；未核实再分发许可')
  ], ['变更引入的回归', '可操作性', '最小定位', '影响优先级', '项目规则'],
  '只报告本次变更引入、维护者可处理、具有具体触发条件和影响的问题。按 P0 阻断、P1 高、P2 中、P3 低提交原始优先级，不用泛泛的质量建议代替证据。', priority),
  pack('qoder-review', 'Qoder', 'Qoder · 变更范围与仓库规范', [
    ref('https://docs.qoder.com/cli/review-changes', '文档；未核实再分发许可'),
    ref('https://docs.qoder.com/cli/memory', '文档；未核实再分发许可'),
    ref('https://docs.qoder.com/cli/run-in-scripts', '文档；未核实再分发许可')
  ], ['工作区或分支差异', '跨模块影响', '项目规范', '可维护性'],
  '以选中的前后版本为边界；对照随包提供的项目规则，检查边界数据、下游调用契约和新增复杂度。规则偏好没有可观察影响时不要升级成缺陷。'),
  pack('zcode-review', '智谱 / Superpowers', 'ZCode · 验收与回归审阅', [
    ref('https://github.com/zai-org/ZCode/tree/main/apps/zcode-cli/packages/superpowers-plugin/skills/requesting-code-review', '子插件独立许可；此处未复制原文'),
    ref('https://github.com/zai-org/ZCode/blob/main/NOTICE.md', '第一方 Apache-2.0，不涵盖第三方内容'),
    ref('https://github.com/obra/superpowers/tree/main/skills/requesting-code-review', '上游 obra/superpowers（MIT）')
  ], ['验收边界', '未处理边界条件', '回归保护', '可维护性'],
  '逐项核对本次改动是否完整交付预期行为，区分必须修复的问题和可延后的改进。先说明缺失的验收条件或失败场景，再给修改方向，不委派子代理。', { ...levels, important: 'high', minor: 'low' }),
  pack('copilot-review', 'GitHub', 'Copilot · 仓库约定', [
    ref('https://docs.github.com/en/copilot/tutorials/customize-code-review', 'CC-BY-4.0（GitHub Docs 内容）')
  ], ['目录级约定', '日志与错误处理', '可维护性与可测试性'],
  '把随包提供的约定应用到规则指明的路径。报告违反约定造成的实际维护或运行风险，写清适用对象及条件；不推测未提供的规则。'),
  pack('gemini-review', 'Google', 'Gemini · 可读性与契约', [
    ref('https://developers.google.com/gemini-code-assist/docs/code-review-style-guide', 'CC-BY-4.0（Google Developers 文档通常适用，另有声明除外）'),
    ref('https://developers.google.com/gemini-code-assist/docs/customize-repo-review', 'CC-BY-4.0（同上）')
  ], ['清晰性', '边界与 API 契约', '项目风格指南', '测试与性能'],
  '对照显式风格指南检查 API 一致性、测试边界与不必要的开销。优先功能风险；把真正影响可理解性的风格项与缺陷区分开。'),
  pack('coderabbit-review', 'CodeRabbit', 'CodeRabbit · 路径与依赖影响', [
    ref('https://docs.coderabbit.ai/pr-reviews/review-instructions', '文档；未核实再分发许可')
  ], ['路径指令', '依赖与配置风险', '边界值', '审阅噪声'],
  '按文件角色和适用路径检查变更，优先指出依赖、配置与行为的连带影响。不重复输出多处表现相同的机制性问题。'),
  pack('sourcery-review', 'Sourcery', 'Sourcery · 可维护性与测试', [
    ref('https://docs.sourcery.ai/reviews/review-rules/', '文档；未核实再分发许可')
  ], ['项目审阅规则', '复杂度', '重复与抽象', '测试可验证性'],
  '找出可被具体反例验证的复杂度、重复或测试覆盖问题。只有出现可维护性风险或错误行为时才建议重构，并说明低风险的最小修复。')
]

export const cliPack: Record<ReviewCliId, string> = {
  claude: 'claude-review', codex: 'codex-review', qodercli: 'qoder-review', zcode: 'zcode-review'
}

export function availablePacks(settings: ReviewPackSettings) {
  const disabled = new Set(settings.disabled ?? [])
  return [...REVIEW_PACKS, ...(settings.custom ?? [])].map((pack) => ({ ...pack, enabled: !disabled.has(pack.id) }))
}

export function importPack(path: string, markdown: string): ReviewPack {
  const file = basename(path)
  if (!/^(SKILL|REVIEW|AGENTS)\.md$/i.test(file)) throw new Error('请选择 SKILL.md、REVIEW.md 或 AGENTS.md')
  const text = markdown.replace(/^\uFEFF/, '').trim()
  if (!text || text.length > 16_000) throw new Error('规则文件为空或超过 16,000 字符')
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
  const instructions = front ? text.slice(front[0].length).trim() : text
  if (!instructions) throw new Error('规则文件缺少正文')
  const name = (front?.[1].match(/^name:\s*([^\r\n]+)$/m)?.[1] ?? instructions.match(/^#\s+(.+)$/m)?.[1] ?? file)
    .trim().replace(/^(["'])(.*)\1$/, '$2').slice(0, 100)
  const key = digest([file, text])
  return { ...pack('local-' + key.slice(0, 16), '本地', name || file, [], ['自定义规则'], instructions), revision: key.slice(0, 12), custom: true }
}

export function packSource(p: ReviewPack) {
  return { id: p.id, name: p.name, revision: p.revision, references: p.references }
}
