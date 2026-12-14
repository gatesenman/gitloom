# GitLoom 织线

[English](README.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

GitLoom 织线 — 跨平台多仓库 Git 桌面客户端，内置 AI 助手

**0.6.14** · 跨平台多仓库 Git 桌面客户端（Electron + React + TypeScript），内置 AI 助手。

- 同时管理多个本地 Git 仓库：状态、提交、分支、差异与常用工作流。
- 在「改动摘要」中审阅固定快照。可标记已读、跳到下一未读文件、记录待修项，再用「只看新改动」复审。审阅进度与待修项保存在本机，可随 Markdown 审阅一页纸导出。
- 内置 AI 助手，可协助解释变更、撰写说明等（需自行配置模型）。
- 使用 Electron + React + TypeScript，可通过 electron-vite 开发与打包。

- Electron + Vite + React + TypeScript
- Git

源码在仓库根目录。本仓库不包含安装包。

```bash
npm install
npm run dev
npm test
npm run build
```
完整功能与开发说明见该目录 README。

## 界面截图

![示例多仓库工作区 Lumen Books 的概览（6 个仓库）](docs/screenshots/01-main.png)

*示例多仓库工作区 Lumen Books 的概览（6 个仓库）*

![改动影响范围可视化：lumen-storefront 工作区改动的改动前／改动后对比](docs/screenshots/02-change-impact.png)

*改动影响范围可视化：lumen-storefront 工作区改动的改动前／改动后对比*

![变更视图：未暂存文件 src/lib/cart.ts 的左右对比差异，右侧为已暂存／未暂存列表与提交框](docs/screenshots/03-diff-view.png)

*变更视图：未暂存文件 src/lib/cart.ts 的左右对比差异，右侧为已暂存／未暂存列表与提交框*

![变更视图：已暂存的新文件 src/pages/BookDetailPage.tsx，整体显示为新增](docs/screenshots/04-changes-staged.png)

*变更视图：已暂存的新文件 src/pages/BookDetailPage.tsx，整体显示为新增*

![变更视图的分块暂存模式：按行或按块暂存 src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*变更视图的分块暂存模式：按行或按块暂存 src/lib/cart.ts*

![历史：lumen-storefront 的提交列表，下方为所选提交的文件与差异](docs/screenshots/06-history.png)

*历史：lumen-storefront 的提交列表，下方为所选提交的文件与差异*

![提交图：分支与标签泳道（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）](docs/screenshots/07-commit-graph.png)

*提交图：分支与标签泳道（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）*

![分支：本地分支列表，含上游／发布状态、最新提交与领先／落后](docs/screenshots/08-branches.png)

*分支：本地分支列表，含上游／发布状态、最新提交与领先／落后*

![标签与发布：标签 v1.1.0 与 v1.2.0，含类型、提交与操作](docs/screenshots/09-tags.png)

*标签与发布：标签 v1.1.0 与 v1.2.0，含类型、提交与操作*

![储藏：2 个储藏，所选储藏中 src/lib/paging.ts 的差异，以及弹出／应用／转为分支操作](docs/screenshots/10-stash.png)

*储藏：2 个储藏，所选储藏中 src/lib/paging.ts 的差异，以及弹出／应用／转为分支操作*

![工作树：主工作树与 feature/recommendations 上的关联工作树](docs/screenshots/11-worktrees.png)

*工作树：主工作树与 feature/recommendations 上的关联工作树*

![整理提交（变基）：基于 HEAD~2 的交互式变基计划，可为每个提交选择操作](docs/screenshots/12-rebase.png)

*整理提交（变基）：基于 HEAD~2 的交互式变基计划，可为每个提交选择操作*

![二分查错：标记好坏提交，自动定位引入问题的那次提交](docs/screenshots/13-bisect.png)

*二分查错：标记好坏提交，自动定位引入问题的那次提交*

![文件追溯：src/components/BookCard.tsx 的逐行追溯（blame）与文件历史](docs/screenshots/14-blame.png)

*文件追溯：src/components/BookCard.tsx 的逐行追溯（blame）与文件历史*

![比较分支：v1.1.0 与 main 之间的提交与变更文件](docs/screenshots/15-compare-branches.png)

*比较分支：v1.1.0 与 main 之间的提交与变更文件*

![忽略规则：编辑 .gitignore / .git/info/exclude，并预览某路径为何被忽略](docs/screenshots/16-tools-ignore.png)

*忽略规则：编辑 .gitignore / .git/info/exclude，并预览某路径为何被忽略*

![代码搜索（pickaxe）：添加或删除了字符串 cartTotal 的提交](docs/screenshots/17-tools-pickaxe-result.png)

*代码搜索（pickaxe）：添加或删除了字符串 cartTotal 的提交*

![清理未跟踪文件：git clean 将删除的文件预览（TODO.md）](docs/screenshots/18-tools-clean.png)

*清理未跟踪文件：git clean 将删除的文件预览（TODO.md）*

![仓库配置：本地 git config 条目，含用户 Lumen Books Dev](docs/screenshots/19-tools-config.png)

*仓库配置：本地 git config 条目，含用户 Lumen Books Dev*

![提交签名：检查 GPG / SSH 签名设置](docs/screenshots/20-tools-signing.png)

*提交签名：检查 GPG / SSH 签名设置*

![Git LFS：跟踪规则与 LFS 文件列表](docs/screenshots/21-tools-lfs.png)

*Git LFS：跟踪规则与 LFS 文件列表*

![子模块：列出、初始化、更新与同步子模块](docs/screenshots/22-submodules.png)

*子模块：列出、初始化、更新与同步子模块*

![PR 与 Issue：查看 GitHub / GitLab 的拉取请求、合并请求与 Issue](docs/screenshots/23-forge.png)

*PR 与 Issue：查看 GitHub / GitLab 的拉取请求、合并请求与 Issue*

在「看懂改动」里打开固定审阅，展开「核对 GitHub PR / GitLab MR」并输入编号，可核对审阅范围与远端提交、查看检查项或流水线。对 GitLab，界面会分别显示源提交流水线和 GitLab 报告的合并结果流水线。版本一致且 MR 开放时，可选择一条有已验证证据的发现，编辑正文并预览位置，再确认发布到远端讨论。GitLab 私有项目读取和讨论发布需要在「设置 → Forge」配置相应权限的 Token，自托管实例需配置与仓库远端匹配的 HTTPS 地址。

在「PR 与 Issue」点「查找本地审阅」，可打开同时匹配远端差异基线和 HEAD 的会话。在「标签与发布」可从标签指向的提交查看会话。本地与远程同名标签指向不同提交时，会分别列出。

![AI 助手：围绕当前仓库对话，附带建议问题](docs/screenshots/24-ai-assistant.png)

*AI 助手：围绕当前仓库对话，附带建议问题*

![AI 助手快捷工具：自然语言转 Git 命令、代码审查与解释、PR 描述、分支命名](docs/screenshots/25-ai-quick-tools.png)

*AI 助手快捷工具：自然语言转 Git 命令、代码审查与解释、PR 描述、分支命名*

![跨仓变更：lumen-catalog 与 lumen-storefront 的待提交改动，及所选文件的差异](docs/screenshots/26-cross-repo-changes.png)

*跨仓变更：lumen-catalog 与 lumen-storefront 的待提交改动，及所选文件的差异*

![仓库与扫描：Lumen Books 项目中发现的全部 6 个仓库](docs/screenshots/27-repos-scan.png)

*仓库与扫描：Lumen Books 项目中发现的全部 6 个仓库*

![改动摘要（工作区改动）：全局摘要、影响模块与改文件列表](docs/screenshots/28-change-summary.png)

*改动摘要（工作区改动）：全局摘要、影响模块与改文件列表*

![改动摘要（最新提交）：最新提交的全局摘要、影响模块与文件](docs/screenshots/29-summary-latest-commit.png)

*改动摘要（最新提交）：最新提交的全局摘要、影响模块与文件*

![可视化·架构图：改动前／改动后的分层模块视图](docs/screenshots/30-viz-arch.png)

*可视化·架构图：改动前／改动后的分层模块视图*

![可视化·代码地图：带大小、行数与变更状态的文件树](docs/screenshots/31-viz-code-map.png)

*可视化·代码地图：带大小、行数与变更状态的文件树*

![可视化·改动导览：改动文件的编号阅读顺序](docs/screenshots/32-viz-reading-tour.png)

*可视化·改动导览：改动文件的编号阅读顺序*

![可视化·模块依赖：按目录分组的模块，改动前／改动后对比](docs/screenshots/33-viz-module-deps.png)

*可视化·模块依赖：按目录分组的模块，改动前／改动后对比*

![可视化·调用图：按模块分组的函数与文件，改动前／改动后对比](docs/screenshots/34-viz-call-graph.png)

*可视化·调用图：按模块分组的函数与文件，改动前／改动后对比*

![可视化·流程图：BookDetailPage 函数的控制流](docs/screenshots/35-viz-flowchart.png)

*可视化·流程图：BookDetailPage 函数的控制流*

![可视化·时序图：调用方、BookDetailPage 与 API 之间的调用](docs/screenshots/36-viz-sequence.png)

*可视化·时序图：调用方、BookDetailPage 与 API 之间的调用*

![架构与知识·模块架构图：lumen-storefront 在 HEAD 的模块图](docs/screenshots/37-knowledge-arch.png)

*架构与知识·模块架构图：lumen-storefront 在 HEAD 的模块图*

![架构与知识·C4 分层：系统上下文、容器与组件](docs/screenshots/38-knowledge-c4.png)

*架构与知识·C4 分层：系统上下文、容器与组件*

![架构与知识·项目 Wiki：由代码构建的知识库](docs/screenshots/39-knowledge-wiki.png)

*架构与知识·项目 Wiki：由代码构建的知识库*

在「架构与知识 → Wiki」选择仓库并吸收 Git 提交。首次从当前 HEAD 取最近一批，后续分批补齐新增提交，按仓库和完整 SHA 去重。对照 Git 来源审核、编辑草稿后，可将其发布为主题。「问百科」可打开引用所在行，也可连同问题与来源保存答案。

要在 GitLoom 操作后自动吸收，需开启 Wiki 自动更新，并在「自动化 → 事件触发」配置 Wiki 动作。吸收和问答共用项目模型预算，每次模型请求按估算预扣，按本机日期重置。预算不足时仍可查看 Git 来源、生成规则草稿和全文搜索。仓库 post-commit 钩子继续写入仓库目录。已有 `docs/llmwiki` 页面可通过 Wiki 的迁移入口复制到本机知识库。

![架构与知识·知识图谱：文件、模块与符号之间的关系](docs/screenshots/40-knowledge-graph.png)

*架构与知识·知识图谱：文件、模块与符号之间的关系*

![架构与知识·llmwiki 钩子：让 docs/llmwiki 保持最新的 post-commit 钩子](docs/screenshots/41-knowledge-llmwiki.png)

*架构与知识·llmwiki 钩子：让 docs/llmwiki 保持最新的 post-commit 钩子*

![质量把关：一键体检，lumen-storefront 得分 72 及问题列表](docs/screenshots/42-quality-check.png)

*质量把关：一键体检，lumen-storefront 得分 72 及问题列表*

![自动化·事件触发：对拉取、推送、提交、合并作出反应的快速添加规则](docs/screenshots/43-automation-events.png)

*自动化·事件触发：对拉取、推送、提交、合并作出反应的快速添加规则*

「提交后创建审阅草稿」会把触发提交的差异固定到本机审阅记录。可以从运行记录打开草稿，再选择模型或 CLI。创建草稿不会调用模型。

![自动化·钩子：Git 钩子列表与 pre-commit 示例脚本](docs/screenshots/44-git-hooks.png)

*自动化·钩子：Git 钩子列表与 pre-commit 示例脚本*

![自动化·定时任务：线上问题日志日报、主动安全扫描周报等周期 AI 任务模板](docs/screenshots/45-ai-scheduled-tasks.png)

*自动化·定时任务：线上问题日志日报、主动安全扫描周报等周期 AI 任务模板*

![设置·AI 模型：服务商配置（API Key 为空）](docs/screenshots/46-settings.png)

*设置·AI 模型：服务商配置（API Key 为空）*

![设置下部：外观与行为、当前仓库身份、PR 与 Issue 令牌](docs/screenshots/47-settings-lower.png)

*设置下部：外观与行为、当前仓库身份、PR 与 Issue 令牌*

![命令面板：搜索命令、视图与仓库](docs/screenshots/48-command-palette.png)

*命令面板：搜索命令、视图与仓库*

![快速打开仓库：跳转到 Lumen Books 的 6 个仓库或工作树之一](docs/screenshots/49-quick-open.png)

*快速打开仓库：跳转到 Lumen Books 的 6 个仓库或工作树之一*

![侧栏列表模式：仓库以平铺列表显示](docs/screenshots/50-sidebar-flat.png)

*侧栏列表模式：仓库以平铺列表显示*

![侧栏状态模式：按状态分组的仓库及改动计数](docs/screenshots/51-sidebar-status.png)

*侧栏状态模式：按状态分组的仓库及改动计数*

![侧栏树模式：项目与仓库以目录树显示](docs/screenshots/52-sidebar-tree.png)

*侧栏树模式：项目与仓库以目录树显示*

![Git 命令日志抽屉：GitLoom 执行的每一条 git 命令，含耗时与退出码](docs/screenshots/53-git-command-log.png)

*Git 命令日志抽屉：GitLoom 执行的每一条 git 命令，含耗时与退出码*

## 功能特性

- 同时管理多个本地 Git 仓库：状态、提交、分支、差异与常用工作流。
- 内置 AI 助手，可协助解释变更、撰写说明等（需自行配置模型）。
- 使用 Electron + React + TypeScript，可通过 electron-vite 开发与打包。

## 运行环境

- Electron + Vite + React + TypeScript
- Git

## 安装

源码在仓库根目录。本仓库不包含安装包。

```bash
npm install
npm run dev
npm test
npm run build
```
完整功能与开发说明见该目录 README。

## 技术栈

- Electron + Vite + React + TypeScript
- Git

## 贡献

欢迎通过 Issue 和 Pull Request 参与，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。参与时请遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 安全

请通过 [GitHub Security Advisories](https://github.com/gatesenman/gitloom/security/advisories/new) 私下报告安全漏洞，不要在公开 Issue 中报告。详见 [SECURITY.md](SECURITY.md)。

## 许可证

本项目使用 MIT 许可证。详见 [LICENSE](LICENSE) 文件。

## 版本检查与更新

- **当前版本**：见本仓库 `package.json` / `VERSION` / 应用关于对话框中的版本号。
- **检查最新版**：打开 [GitHub Releases](https://github.com/gatesenman/gitloom/releases/latest)，或在桌面应用中使用 **帮助 → 检查更新…**（若提供）。
- **在线更新**：桌面安装版可从关于/帮助入口下载最新 Release 安装包并打开安装；库与 CLI 请使用对应包管理器或 `git pull` 后按文档重新安装。
- **命令行检查（可选）**：

```bash
curl -s https://api.github.com/repos/gatesenman/gitloom/releases/latest | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tag_name'), d.get('html_url'))"
```
