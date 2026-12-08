# GitLoom 織線

[English](README.md) · [简体中文](README.zh-CN.md) · **繁體中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

GitLoom 織線 — 跨平臺多倉庫 Git 桌面客戶端，內建 AI 助手

**0.6.14** · 跨平臺多倉庫 Git 桌面客戶端（Electron + React + TypeScript），內建 AI 助手。

- 同時管理多個本地 Git 倉庫：狀態、提交、分支、差異與常用工作流。
- 內建 AI 助手，可協助解釋變更、撰寫說明等（需自行配置模型）。
- 使用 Electron + React + TypeScript，可通過 electron-vite 開發與打包。

- Electron + Vite + React + TypeScript
- Git

源碼在倉庫根目錄。本倉庫不包含安裝包。

```bash
npm install
npm run dev
npm test
npm run build
```
完整功能與開發說明見該目錄 README。

## 介面截圖

![範例多儲存庫工作區 Lumen Books 的概覽（6 個儲存庫）](docs/screenshots/01-main.png)

*範例多儲存庫工作區 Lumen Books 的概覽（6 個儲存庫）*

![改動影響範圍可視化：lumen-storefront 工作區改動的改動前／改動後對比](docs/screenshots/02-change-impact.png)

*改動影響範圍可視化：lumen-storefront 工作區改動的改動前／改動後對比*

![變更視圖：未暫存檔案 src/lib/cart.ts 的左右對比差異，右側為已暫存／未暫存清單與提交框](docs/screenshots/03-diff-view.png)

*變更視圖：未暫存檔案 src/lib/cart.ts 的左右對比差異，右側為已暫存／未暫存清單與提交框*

![變更視圖：已暫存的新檔案 src/pages/BookDetailPage.tsx，整體顯示為新增](docs/screenshots/04-changes-staged.png)

*變更視圖：已暫存的新檔案 src/pages/BookDetailPage.tsx，整體顯示為新增*

![變更視圖的分塊暫存模式：按行或按塊暫存 src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*變更視圖的分塊暫存模式：按行或按塊暫存 src/lib/cart.ts*

![歷史：lumen-storefront 的提交清單，下方為所選提交的檔案與差異](docs/screenshots/06-history.png)

*歷史：lumen-storefront 的提交清單，下方為所選提交的檔案與差異*

![提交圖：分支與標籤泳道（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）](docs/screenshots/07-commit-graph.png)

*提交圖：分支與標籤泳道（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）*

![分支：本機分支清單，含上游／發佈狀態、最新提交與領先／落後](docs/screenshots/08-branches.png)

*分支：本機分支清單，含上游／發佈狀態、最新提交與領先／落後*

![標籤與發佈：標籤 v1.1.0 與 v1.2.0，含類型、提交與操作](docs/screenshots/09-tags.png)

*標籤與發佈：標籤 v1.1.0 與 v1.2.0，含類型、提交與操作*

![儲藏：2 個儲藏，所選儲藏中 src/lib/paging.ts 的差異，以及彈出／套用／轉為分支操作](docs/screenshots/10-stash.png)

*儲藏：2 個儲藏，所選儲藏中 src/lib/paging.ts 的差異，以及彈出／套用／轉為分支操作*

![工作樹：主工作樹與 feature/recommendations 上的關聯工作樹](docs/screenshots/11-worktrees.png)

*工作樹：主工作樹與 feature/recommendations 上的關聯工作樹*

![整理提交（變基）：基於 HEAD~2 的互動式變基計劃，可為每個提交選擇操作](docs/screenshots/12-rebase.png)

*整理提交（變基）：基於 HEAD~2 的互動式變基計劃，可為每個提交選擇操作*

![二分查錯：標記好壞提交，自動定位引入問題的那次提交](docs/screenshots/13-bisect.png)

*二分查錯：標記好壞提交，自動定位引入問題的那次提交*

![檔案追溯：src/components/BookCard.tsx 的逐行追溯（blame）與檔案歷史](docs/screenshots/14-blame.png)

*檔案追溯：src/components/BookCard.tsx 的逐行追溯（blame）與檔案歷史*

![比較分支：v1.1.0 與 main 之間的提交與變更檔案](docs/screenshots/15-compare-branches.png)

*比較分支：v1.1.0 與 main 之間的提交與變更檔案*

![忽略規則：編輯 .gitignore / .git/info/exclude，並預覽某路徑為何被忽略](docs/screenshots/16-tools-ignore.png)

*忽略規則：編輯 .gitignore / .git/info/exclude，並預覽某路徑為何被忽略*

![程式碼搜尋（pickaxe）：新增或刪除了字串 cartTotal 的提交](docs/screenshots/17-tools-pickaxe-result.png)

*程式碼搜尋（pickaxe）：新增或刪除了字串 cartTotal 的提交*

![清理未追蹤檔案：git clean 將刪除的檔案預覽（TODO.md）](docs/screenshots/18-tools-clean.png)

*清理未追蹤檔案：git clean 將刪除的檔案預覽（TODO.md）*

![儲存庫設定：本機 git config 條目，含使用者 Lumen Books Dev](docs/screenshots/19-tools-config.png)

*儲存庫設定：本機 git config 條目，含使用者 Lumen Books Dev*

![提交簽名：檢查 GPG / SSH 簽名設定](docs/screenshots/20-tools-signing.png)

*提交簽名：檢查 GPG / SSH 簽名設定*

![Git LFS：追蹤規則與 LFS 檔案清單](docs/screenshots/21-tools-lfs.png)

*Git LFS：追蹤規則與 LFS 檔案清單*

![子模組：列出、初始化、更新與同步子模組](docs/screenshots/22-submodules.png)

*子模組：列出、初始化、更新與同步子模組*

![PR 與 Issue：查看 GitHub / GitLab 的拉取請求、合併請求與 Issue](docs/screenshots/23-forge.png)

*PR 與 Issue：查看 GitHub / GitLab 的拉取請求、合併請求與 Issue*

![AI 助手：圍繞目前儲存庫對話，附帶建議問題](docs/screenshots/24-ai-assistant.png)

*AI 助手：圍繞目前儲存庫對話，附帶建議問題*

![AI 助手快捷工具：自然語言轉 Git 命令、程式碼審查與解釋、PR 描述、分支命名](docs/screenshots/25-ai-quick-tools.png)

*AI 助手快捷工具：自然語言轉 Git 命令、程式碼審查與解釋、PR 描述、分支命名*

![跨倉變更：lumen-catalog 與 lumen-storefront 的待提交改動，及所選檔案的差異](docs/screenshots/26-cross-repo-changes.png)

*跨倉變更：lumen-catalog 與 lumen-storefront 的待提交改動，及所選檔案的差異*

![儲存庫與掃描：Lumen Books 專案中發現的全部 6 個儲存庫](docs/screenshots/27-repos-scan.png)

*儲存庫與掃描：Lumen Books 專案中發現的全部 6 個儲存庫*

![改動摘要（工作區改動）：全域摘要、影響模組與改檔案清單](docs/screenshots/28-change-summary.png)

*改動摘要（工作區改動）：全域摘要、影響模組與改檔案清單*

![改動摘要（最新提交）：最新提交的全域摘要、影響模組與檔案](docs/screenshots/29-summary-latest-commit.png)

*改動摘要（最新提交）：最新提交的全域摘要、影響模組與檔案*

![可視化·架構圖：改動前／改動後的分層模組視圖](docs/screenshots/30-viz-arch.png)

*可視化·架構圖：改動前／改動後的分層模組視圖*

![可視化·程式碼地圖：帶大小、行數與變更狀態的檔案樹](docs/screenshots/31-viz-code-map.png)

*可視化·程式碼地圖：帶大小、行數與變更狀態的檔案樹*

![可視化·改動導覽：改動檔案的編號閱讀順序](docs/screenshots/32-viz-reading-tour.png)

*可視化·改動導覽：改動檔案的編號閱讀順序*

![可視化·模組依賴：按目錄分組的模組，改動前／改動後對比](docs/screenshots/33-viz-module-deps.png)

*可視化·模組依賴：按目錄分組的模組，改動前／改動後對比*

![可視化·呼叫圖：按模組分組的函式與檔案，改動前／改動後對比](docs/screenshots/34-viz-call-graph.png)

*可視化·呼叫圖：按模組分組的函式與檔案，改動前／改動後對比*

![可視化·流程圖：BookDetailPage 函式的控制流](docs/screenshots/35-viz-flowchart.png)

*可視化·流程圖：BookDetailPage 函式的控制流*

![可視化·時序圖：呼叫方、BookDetailPage 與 API 之間的呼叫](docs/screenshots/36-viz-sequence.png)

*可視化·時序圖：呼叫方、BookDetailPage 與 API 之間的呼叫*

![架構與知識·模組架構圖：lumen-storefront 在 HEAD 的模組圖](docs/screenshots/37-knowledge-arch.png)

*架構與知識·模組架構圖：lumen-storefront 在 HEAD 的模組圖*

![架構與知識·C4 分層：系統上下文、容器與組件](docs/screenshots/38-knowledge-c4.png)

*架構與知識·C4 分層：系統上下文、容器與組件*

![架構與知識·專案 Wiki：由程式碼構建的知識庫](docs/screenshots/39-knowledge-wiki.png)

*架構與知識·專案 Wiki：由程式碼構建的知識庫*

![架構與知識·知識圖譜：檔案、模組與符號之間的關係](docs/screenshots/40-knowledge-graph.png)

*架構與知識·知識圖譜：檔案、模組與符號之間的關係*

![架構與知識·llmwiki 鉤子：讓 docs/llmwiki 保持最新的 post-commit 鉤子](docs/screenshots/41-knowledge-llmwiki.png)

*架構與知識·llmwiki 鉤子：讓 docs/llmwiki 保持最新的 post-commit 鉤子*

![品質把關：一鍵體檢，lumen-storefront 得分 72 及問題清單](docs/screenshots/42-quality-check.png)

*品質把關：一鍵體檢，lumen-storefront 得分 72 及問題清單*

![自動化·事件觸發：對拉取、推送、提交、合併作出反應的快速新增規則](docs/screenshots/43-automation-events.png)

*自動化·事件觸發：對拉取、推送、提交、合併作出反應的快速新增規則*

![自動化·鉤子：Git 鉤子清單與 pre-commit 範例腳本](docs/screenshots/44-git-hooks.png)

*自動化·鉤子：Git 鉤子清單與 pre-commit 範例腳本*

![自動化·定時任務：線上問題日誌日報、主動安全掃描週報等週期 AI 任務範本](docs/screenshots/45-ai-scheduled-tasks.png)

*自動化·定時任務：線上問題日誌日報、主動安全掃描週報等週期 AI 任務範本*

![設定·AI 模型：服務商設定（API Key 為空）](docs/screenshots/46-settings.png)

*設定·AI 模型：服務商設定（API Key 為空）*

![設定下部：外觀與行為、目前儲存庫身分、PR 與 Issue 權杖](docs/screenshots/47-settings-lower.png)

*設定下部：外觀與行為、目前儲存庫身分、PR 與 Issue 權杖*

![命令面板：搜尋命令、視圖與儲存庫](docs/screenshots/48-command-palette.png)

*命令面板：搜尋命令、視圖與儲存庫*

![快速開啟儲存庫：跳轉到 Lumen Books 的 6 個儲存庫或工作樹之一](docs/screenshots/49-quick-open.png)

*快速開啟儲存庫：跳轉到 Lumen Books 的 6 個儲存庫或工作樹之一*

![側欄清單模式：儲存庫以平鋪清單顯示](docs/screenshots/50-sidebar-flat.png)

*側欄清單模式：儲存庫以平鋪清單顯示*

![側欄狀態模式：按狀態分組的儲存庫及改動計數](docs/screenshots/51-sidebar-status.png)

*側欄狀態模式：按狀態分組的儲存庫及改動計數*

![側欄樹狀模式：專案與儲存庫以目錄樹顯示](docs/screenshots/52-sidebar-tree.png)

*側欄樹狀模式：專案與儲存庫以目錄樹顯示*

![Git 命令日誌抽屜：GitLoom 執行的每一條 git 命令，含耗時與結束碼](docs/screenshots/53-git-command-log.png)

*Git 命令日誌抽屜：GitLoom 執行的每一條 git 命令，含耗時與結束碼*

## 功能特色

- 同時管理多個本地 Git 倉庫：狀態、提交、分支、差異與常用工作流。
- 內建 AI 助手，可協助解釋變更、撰寫說明等（需自行配置模型）。
- 使用 Electron + React + TypeScript，可通過 electron-vite 開發與打包。

## 執行環境

- Electron + Vite + React + TypeScript
- Git

## 安裝

源碼在倉庫根目錄。本倉庫不包含安裝包。

```bash
npm install
npm run dev
npm test
npm run build
```
完整功能與開發說明見該目錄 README。

## 技術棧

- Electron + Vite + React + TypeScript
- Git

## 貢獻

歡迎透過 Issue 和 Pull Request 參與，詳見 [CONTRIBUTING.md](CONTRIBUTING.md)。安全問題請按 [SECURITY.md](SECURITY.md) 私下回報。參與時請遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 安全性

請透過 [GitHub Security Advisories](https://github.com/gatesenman/gitloom/security/advisories/new) 私下回報安全漏洞，不要在公開 Issue 中回報。詳見 [SECURITY.md](SECURITY.md)。

## 授權條款

本專案使用 MIT 授權條款。詳見 [LICENSE](LICENSE) 檔案。

## 版本检查与更新

- **当前版本**：见本仓库 `package.json` / `VERSION` / 应用关于对话框中的版本号。
- **检查最新版**：打开 [GitHub Releases](https://github.com/gatesenman/gitloom/releases/latest)，或在桌面应用中使用 **帮助 → 检查更新…**（若提供）。
- **在线更新**：桌面安装版可从关于/帮助入口下载最新 Release 安装包并打开安装；库与 CLI 请使用对应包管理器或 `git pull` 后按文档重新安装。
- **命令行检查（可选）**：

```bash
curl -s https://api.github.com/repos/gatesenman/gitloom/releases/latest | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tag_name'), d.get('html_url'))"
```

## 版权说明

Copyright © 2026 gaosichun540（ken · https://x.com/gaosichun540）

