# 跨厂商审阅方案包

GitLoom 的内置方案包是独立编写的审阅规则，不安装或运行第三方插件，不附带第三方原文。许可证列说明参考材料；未核实再分发条款的材料只链接。规则包的版本记录在设置与审阅结果中。

| 方案 | 公开参考 | 参考许可 | 审阅维度和原始输出 | GitLoom 映射 |
| --- | --- | --- | --- | --- |
| Claude | [Code Review](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/code-review)、[PR Review Toolkit](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/pr-review-toolkit)、[Security Review](https://github.com/anthropics/claude-code-security-review)、[本地审阅](https://code.claude.com/docs/en/code-review-local) | 前两者插件 LICENSE 为 Apache-2.0（Toolkit README 标为 MIT）；Security Review 为 MIT；本地审阅文档未核实再分发条款 | 低误报、静默失败、测试缺口、类型契约、防御性安全；意见或带置信度的发现 | 置信度不映射为严重度；另评估影响 |
| Codex | [Review rubric](https://github.com/openai/codex/blob/main/codex-rs/prompts/templates/review/rubric.md)、[自定义审阅规则](https://developers.openai.com/blog/custom-code-review-rules-for-codex) | Codex 源码 Apache-2.0；博客未核实再分发条款 | 变更引入的回归、可操作性和精确位置；带优先级的结构化发现 | P0→critical、P1→high、P2→medium、P3→low |
| Qoder | [CLI 非交互模式](https://docs.qoder.com/cli/run-in-scripts)、[仓库规则](https://docs.qoder.com/cli/memory) | 未核实再分发条款 | 工作范围、项目规范和下游影响；CLI 支持 text／JSON／stream-json，不依赖固定严重度 | 使用 GitLoom 影响级别 |
| ZCode | [捆绑的 requesting-code-review Skill](https://github.com/zai-org/ZCode/tree/main/apps/zcode-cli/packages/superpowers-plugin/skills/requesting-code-review)、[NOTICE](https://github.com/zai-org/ZCode/blob/main/NOTICE.md)、[Superpowers 上游](https://github.com/obra/superpowers/tree/main/skills/requesting-code-review) | ZCode 第一方 Apache-2.0；第三方独立条款；Superpowers 上游 MIT | 审阅时机、验收、按影响处理审阅意见；Skill 是工作流程，不是报告 schema | Critical→critical、Important→high、Minor→low |
| Copilot | [自定义代码审阅](https://docs.github.com/en/copilot/tutorials/customize-code-review) | GitHub Docs 内容 CC-BY-4.0 | 仓库或路径指令；PR 审阅意见 | 使用 GitLoom 影响级别 |
| Gemini | [审阅 styleguide](https://developers.google.com/gemini-code-assist/docs/code-review-style-guide)、[仓库配置](https://developers.google.com/gemini-code-assist/docs/customize-repo-review) | Google Developers 文档通常为 CC-BY-4.0，另有声明除外 | 风格指南、API 契约、性能与测试；PR 审阅意见 | 归一化影响级别，不依赖厂商报告格式 |
| CodeRabbit | [Review instructions](https://docs.coderabbit.ai/pr-reviews/review-instructions) | 未核实再分发条款 | 路径级规则、变更摘要、行内意见 | 使用 GitLoom 影响级别 |
| Sourcery | [Review rules](https://docs.sourcery.ai/reviews/review-rules/) | 未核实再分发条款 | 自定义规则、可读性、复杂度与可验证性；审阅意见 | 使用 GitLoom 影响级别 |

所有方案包均输出 GitLoom JSON 规则标识、原始严重度、说明、建议和差异定位。可用同一个模型选择不同方案包并对照结果。原生 CLI 只尝试运行已明确启用的本机工具，使用各自只读/计划模式；它仍连接模型服务，限制不是操作系统沙箱。原生目录仅包含在预算内的固定差异及相关变更文件文本，不包含整个仓库、工作区实时文件或 Git 元数据。外部工具可用导出目录的报告模板，导回同一快照。
