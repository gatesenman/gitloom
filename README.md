# GitLoom

**English** · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Multi-repo Git desktop client with a built-in AI assistant

**0.6.15** · A cross-platform multi-repo Git desktop client (Electron + React + TypeScript) with a built-in AI assistant.

- Work with multiple local Git repositories: status, commits, branches, diffs, and common workflows.
- Review a fixed change snapshot in Change Summary. Mark files as viewed, go to the next unread file, and save findings to revisit after the next edit. Review progress and findings stay on this device and are included in the Markdown review brief.
- Run review providers against the same change snapshot, verify the evidence, then preview GitHub line comments or record confirmed findings as Wiki drafts.
- Git event actions are queued locally. Pending actions resume after restart, and interrupted actions can be checked and retried from the run history.
- Built-in AI assistant for explaining changes and drafting messages (bring your own model config).
- Electron + React + TypeScript, developed and packaged with electron-vite.

- Electron + Vite + React + TypeScript
- Git

Source is at the repository root. This repository does not include installers.

```bash
npm install
npm run dev
npm test
npm run build
```
See that directory's README for the full feature and development guide.

## Screenshots

![Workspace overview of the sample Lumen Books multi-repo workspace (6 repositories)](docs/screenshots/01-main.png)

*Workspace overview of the sample Lumen Books multi-repo workspace (6 repositories)*

![Change impact visualization: before/after of the working-tree changes in lumen-storefront](docs/screenshots/02-change-impact.png)

*Change impact visualization: before/after of the working-tree changes in lumen-storefront*

![Changes view: side-by-side diff of the unstaged file src/lib/cart.ts, with staged/unstaged lists and the commit box](docs/screenshots/03-diff-view.png)

*Changes view: side-by-side diff of the unstaged file src/lib/cart.ts, with staged/unstaged lists and the commit box*

![Changes view: a staged new file src/pages/BookDetailPage.tsx shown as all additions](docs/screenshots/04-changes-staged.png)

*Changes view: a staged new file src/pages/BookDetailPage.tsx shown as all additions*

![Changes view, hunk staging mode: stage individual lines or hunks of src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*Changes view, hunk staging mode: stage individual lines or hunks of src/lib/cart.ts*

![History: commit list of lumen-storefront with the selected commit’s files and diff](docs/screenshots/06-history.png)

*History: commit list of lumen-storefront with the selected commit’s files and diff*

![Commit graph: branch and tag lanes (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*Commit graph: branch and tag lanes (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![Branches: local branches with upstream/publish state, latest commit and ahead/behind](docs/screenshots/08-branches.png)

*Branches: local branches with upstream/publish state, latest commit and ahead/behind*

![Tags and releases: tags v1.1.0 and v1.2.0 with type, commit and actions](docs/screenshots/09-tags.png)

*Tags and releases: tags v1.1.0 and v1.2.0 with type, commit and actions*

![Stash: two stashes, the selected stash’s diff of src/lib/paging.ts, and pop/apply/branch actions](docs/screenshots/10-stash.png)

*Stash: two stashes, the selected stash’s diff of src/lib/paging.ts, and pop/apply/branch actions*

![Worktrees: the main worktree and the linked worktree on feature/recommendations](docs/screenshots/11-worktrees.png)

*Worktrees: the main worktree and the linked worktree on feature/recommendations*

![Interactive rebase plan onto HEAD~2 with per-commit actions](docs/screenshots/12-rebase.png)

*Interactive rebase plan onto HEAD~2 with per-commit actions*

![Bisect: mark a good and a bad commit to find the commit that introduced a problem](docs/screenshots/13-bisect.png)

*Bisect: mark a good and a bad commit to find the commit that introduced a problem*

![File tracing: line-by-line blame and file history of src/components/BookCard.tsx](docs/screenshots/14-blame.png)

*File tracing: line-by-line blame and file history of src/components/BookCard.tsx*

![Compare branches: commits and changed files between v1.1.0 and main](docs/screenshots/15-compare-branches.png)

*Compare branches: commits and changed files between v1.1.0 and main*

![Ignore rules: edit .gitignore / .git/info/exclude and preview why a path is ignored](docs/screenshots/16-tools-ignore.png)

*Ignore rules: edit .gitignore / .git/info/exclude and preview why a path is ignored*

![Code search (pickaxe): commits that added or removed the string cartTotal](docs/screenshots/17-tools-pickaxe-result.png)

*Code search (pickaxe): commits that added or removed the string cartTotal*

![Clean untracked files: preview of files git clean would remove (TODO.md)](docs/screenshots/18-tools-clean.png)

*Clean untracked files: preview of files git clean would remove (TODO.md)*

![Repository config: local git config entries, including user Lumen Books Dev](docs/screenshots/19-tools-config.png)

*Repository config: local git config entries, including user Lumen Books Dev*

![Commit signing: check GPG / SSH signing settings](docs/screenshots/20-tools-signing.png)

*Commit signing: check GPG / SSH signing settings*

![Git LFS: tracking rules and LFS file list](docs/screenshots/21-tools-lfs.png)

*Git LFS: tracking rules and LFS file list*

![Submodules: list, init, update and sync submodules](docs/screenshots/22-submodules.png)

*Submodules: list, init, update and sync submodules*

![PR & Issue: view GitHub / GitLab pull requests, merge requests and issues](docs/screenshots/23-forge.png)

*PR & Issue: view GitHub / GitLab pull requests, merge requests and issues*

![AI assistant: chat about the current repository with suggested questions](docs/screenshots/24-ai-assistant.png)

*AI assistant: chat about the current repository with suggested questions*

![AI assistant, quick tools: natural language to Git command, code review, PR description, branch naming](docs/screenshots/25-ai-quick-tools.png)

*AI assistant, quick tools: natural language to Git command, code review, PR description, branch naming*

![Cross-repo changes: pending changes across lumen-catalog and lumen-storefront with a selected file diff](docs/screenshots/26-cross-repo-changes.png)

*Cross-repo changes: pending changes across lumen-catalog and lumen-storefront with a selected file diff*

![Repositories and scan: all 6 discovered repositories in the Lumen Books project](docs/screenshots/27-repos-scan.png)

*Repositories and scan: all 6 discovered repositories in the Lumen Books project*

![Change summary (working-tree scope): global summary, affected modules and changed files](docs/screenshots/28-change-summary.png)

*Change summary (working-tree scope): global summary, affected modules and changed files*

![Change summary (latest commit scope): summary, affected module and files of the latest commit](docs/screenshots/29-summary-latest-commit.png)

*Change summary (latest commit scope): summary, affected module and files of the latest commit*

![Visualization, architecture diagram: layered module view before and after the change](docs/screenshots/30-viz-arch.png)

*Visualization, architecture diagram: layered module view before and after the change*

![Visualization, code map: file tree with sizes, line counts and change status](docs/screenshots/31-viz-code-map.png)

*Visualization, code map: file tree with sizes, line counts and change status*

![Visualization, reading tour: numbered reading order of the changed files](docs/screenshots/32-viz-reading-tour.png)

*Visualization, reading tour: numbered reading order of the changed files*

![Visualization, module dependencies: modules grouped by folder, before and after](docs/screenshots/33-viz-module-deps.png)

*Visualization, module dependencies: modules grouped by folder, before and after*

![Visualization, call graph: functions and files grouped by module, before and after](docs/screenshots/34-viz-call-graph.png)

*Visualization, call graph: functions and files grouped by module, before and after*

![Visualization, flowchart: control flow of the BookDetailPage function](docs/screenshots/35-viz-flowchart.png)

*Visualization, flowchart: control flow of the BookDetailPage function*

![Visualization, sequence diagram: calls between the caller, BookDetailPage and the API](docs/screenshots/36-viz-sequence.png)

*Visualization, sequence diagram: calls between the caller, BookDetailPage and the API*

![Architecture & knowledge, module architecture: HEAD module diagram of lumen-storefront](docs/screenshots/37-knowledge-arch.png)

*Architecture & knowledge, module architecture: HEAD module diagram of lumen-storefront*

![Architecture & knowledge, C4 layers: system context, containers and components](docs/screenshots/38-knowledge-c4.png)

*Architecture & knowledge, C4 layers: system context, containers and components*

![Architecture & knowledge, project Wiki: knowledge base built from the code](docs/screenshots/39-knowledge-wiki.png)

*Architecture & knowledge, project Wiki: knowledge base built from the code*

In **Architecture & knowledge → Wiki**, select a repository and ingest Git commits. The first run takes the latest batch from the current HEAD. Later runs import new commits in batches and deduplicate full SHAs per repository. Review the draft alongside the Git evidence, edit it, and publish it as a topic. Ask Wiki can open cited lines and save the answer with its sources.

To ingest after an operation in GitLoom, enable automatic updates in Wiki and configure a Wiki action under **Automation → Event triggers**. Ingestion and questions share a project budget which reserves estimated tokens before every model request and resets at local midnight. Git evidence, rule-based drafts, and search remain available when the budget is exhausted. The repository post-commit hook continues to write its own Markdown files. Use the Wiki migration action to copy existing `docs/llmwiki` pages into the local knowledge base.

![Architecture & knowledge, knowledge graph: relationships between files, modules and symbols](docs/screenshots/40-knowledge-graph.png)

*Architecture & knowledge, knowledge graph: relationships between files, modules and symbols*

![Architecture & knowledge, llmwiki hook: post-commit hook that keeps docs/llmwiki up to date](docs/screenshots/41-knowledge-llmwiki.png)

*Architecture & knowledge, llmwiki hook: post-commit hook that keeps docs/llmwiki up to date*

![Quality gate: one-click check with score 72 and findings for lumen-storefront](docs/screenshots/42-quality-check.png)

*Quality gate: one-click check with score 72 and findings for lumen-storefront*

![Automation, event triggers: quick-add rules that react to pulls, pushes, commits and merges](docs/screenshots/43-automation-events.png)

*Automation, event triggers: quick-add rules that react to pulls, pushes, commits and merges*

![Automation, Git hooks: hook list and the pre-commit sample script](docs/screenshots/44-git-hooks.png)

*Automation, Git hooks: hook list and the pre-commit sample script*

![Automation, scheduled tasks: templates for recurring AI tasks such as daily logs and weekly reports](docs/screenshots/45-ai-scheduled-tasks.png)

*Automation, scheduled tasks: templates for recurring AI tasks such as daily logs and weekly reports*

![Settings, AI models: provider configuration (API key left empty)](docs/screenshots/46-settings.png)

*Settings, AI models: provider configuration (API key left empty)*

![Settings, lower sections: appearance and behavior, current repository identity, PR & Issue tokens](docs/screenshots/47-settings-lower.png)

*Settings, lower sections: appearance and behavior, current repository identity, PR & Issue tokens*

![Command palette: search commands, views and repositories](docs/screenshots/48-command-palette.png)

*Command palette: search commands, views and repositories*

![Quick open repository: jump to any of the 6 Lumen Books repositories or worktrees](docs/screenshots/49-quick-open.png)

*Quick open repository: jump to any of the 6 Lumen Books repositories or worktrees*

![Sidebar in list mode: repositories shown as a flat list](docs/screenshots/50-sidebar-flat.png)

*Sidebar in list mode: repositories shown as a flat list*

![Sidebar in status mode: repositories grouped by status with change counts](docs/screenshots/51-sidebar-status.png)

*Sidebar in status mode: repositories grouped by status with change counts*

![Sidebar in tree mode: project and repositories as a folder tree](docs/screenshots/52-sidebar-tree.png)

*Sidebar in tree mode: project and repositories as a folder tree*

![Git command log drawer: every git command GitLoom ran, with duration and exit code](docs/screenshots/53-git-command-log.png)

*Git command log drawer: every git command GitLoom ran, with duration and exit code*

## Features

- Work with multiple local Git repositories: status, commits, branches, diffs, and common workflows.
- Built-in AI assistant for explaining changes and drafting messages (bring your own model config).
- Electron + React + TypeScript, developed and packaged with electron-vite.

## Requirements

- Electron + Vite + React + TypeScript
- Git

## Installation

Source is at the repository root. This repository does not include installers.

```bash
npm install
npm run dev
npm test
npm run build
```
See that directory's README for the full feature and development guide.

## Tech stack

- Electron + Vite + React + TypeScript
- Git

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please report security issues privately as described in [SECURITY.md](SECURITY.md), and follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) when participating.

## Security

Please report vulnerabilities privately via [GitHub Security Advisories](https://github.com/gatesenman/gitloom/security/advisories/new). Do not open public issues for security reports. See [SECURITY.md](SECURITY.md).

## License

This project is licensed under the MIT license. See the [LICENSE](LICENSE) file for details.

## 版本检查与更新

- **当前版本**：见本仓库 `package.json` / `VERSION` / 应用关于对话框中的版本号。
- **检查最新版**：打开 [GitHub Releases](https://github.com/gatesenman/gitloom/releases/latest)，或在桌面应用中使用 **帮助 → 检查更新…**（若提供）。
- **在线更新**：桌面安装版可从关于/帮助入口下载最新 Release 安装包并打开安装；库与 CLI 请使用对应包管理器或 `git pull` 后按文档重新安装。
- **命令行检查（可选）**：

```bash
curl -s https://api.github.com/repos/gatesenman/gitloom/releases/latest | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tag_name'), d.get('html_url'))"
```
