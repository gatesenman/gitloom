# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

内蔵 AI アシスタント付きの複数リポジトリ Git デスクトップクライアント

**0.6.14** · クロスプラットフォームの複数リポジトリ向け Git デスクトップクライアント（Electron + React + TypeScript）。組み込みの AI アシスタント付き。

- 複数のローカル Git リポジトリを扱います：状態、コミット、ブランチ、差分、よく使う作業の流れ。
- 変更の説明とメッセージ草案のための組み込み AI アシスタント（モデル設定は各自用意）。
- Electron + React + TypeScript。electron-vite で開発・パッケージします。

- Electron + Vite + React + TypeScript
- Git

ソースはリポジトリのルートにあります。本リポジトリにインストーラーは含まれません。

```bash
npm install
npm run dev
npm test
npm run build
```
機能と開発ガイドの全体はそのディレクトリの README を参照してください。

## スクリーンショット

![サンプルの複数リポジトリ ワークスペース Lumen Books の概要（6 リポジトリ）](docs/screenshots/01-main.png)

*サンプルの複数リポジトリ ワークスペース Lumen Books の概要（6 リポジトリ）*

![変更の影響範囲の可視化：lumen-storefront の作業ツリー変更の変更前／変更後](docs/screenshots/02-change-impact.png)

*変更の影響範囲の可視化：lumen-storefront の作業ツリー変更の変更前／変更後*

![変更ビュー：未ステージのファイル src/lib/cart.ts の左右比較差分、ステージ済み／未ステージの一覧とコミット欄](docs/screenshots/03-diff-view.png)

*変更ビュー：未ステージのファイル src/lib/cart.ts の左右比較差分、ステージ済み／未ステージの一覧とコミット欄*

![変更ビュー：ステージ済みの新規ファイル src/pages/BookDetailPage.tsx（すべて追加として表示）](docs/screenshots/04-changes-staged.png)

*変更ビュー：ステージ済みの新規ファイル src/pages/BookDetailPage.tsx（すべて追加として表示）*

![変更ビューのブロックステージングモード：src/lib/cart.ts の行やブロック単位でステージ](docs/screenshots/05-changes-hunks.png)

*変更ビューのブロックステージングモード：src/lib/cart.ts の行やブロック単位でステージ*

![履歴：lumen-storefront のコミット一覧と、選択したコミットのファイルと差分](docs/screenshots/06-history.png)

*履歴：lumen-storefront のコミット一覧と、選択したコミットのファイルと差分*

![コミットグラフ：ブランチとタグのレーン（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）](docs/screenshots/07-commit-graph.png)

*コミットグラフ：ブランチとタグのレーン（feature/recommendations、feature/dark-mode、feature/gift-cards、v1.1.0、v1.2.0）*

![ブランチ：ローカルブランチの上流／公開状態、最新コミット、先行／遅延](docs/screenshots/08-branches.png)

*ブランチ：ローカルブランチの上流／公開状態、最新コミット、先行／遅延*

![タグとリリース：タグ v1.1.0 と v1.2.0（種類、コミット、操作）](docs/screenshots/09-tags.png)

*タグとリリース：タグ v1.1.0 と v1.2.0（種類、コミット、操作）*

![スタッシュ：2 件のスタッシュ、選択したスタッシュの src/lib/paging.ts の差分、ポップ／適用／ブランチ操作](docs/screenshots/10-stash.png)

*スタッシュ：2 件のスタッシュ、選択したスタッシュの src/lib/paging.ts の差分、ポップ／適用／ブランチ操作*

![ワークツリー：メインのワークツリーと feature/recommendations のリンクされたワークツリー](docs/screenshots/11-worktrees.png)

*ワークツリー：メインのワークツリーと feature/recommendations のリンクされたワークツリー*

![HEAD~2 へのインタラクティブ リベース計画（コミットごとの操作）](docs/screenshots/12-rebase.png)

*HEAD~2 へのインタラクティブ リベース計画（コミットごとの操作）*

![二分査錯：良いコミットと悪いコミットを指定して問題を持ち込んだコミットを探す](docs/screenshots/13-bisect.png)

*二分査錯：良いコミットと悪いコミットを指定して問題を持ち込んだコミットを探す*

![ファイル追跡：src/components/BookCard.tsx の行ごとの blame とファイル履歴](docs/screenshots/14-blame.png)

*ファイル追跡：src/components/BookCard.tsx の行ごとの blame とファイル履歴*

![ブランチ比較：v1.1.0 と main の間のコミットと変更ファイル](docs/screenshots/15-compare-branches.png)

*ブランチ比較：v1.1.0 と main の間のコミットと変更ファイル*

![無視ルール：.gitignore / .git/info/exclude の編集と、パスが無視される理由のプレビュー](docs/screenshots/16-tools-ignore.png)

*無視ルール：.gitignore / .git/info/exclude の編集と、パスが無視される理由のプレビュー*

![コード検索（pickaxe）：文字列 cartTotal を追加または削除したコミット](docs/screenshots/17-tools-pickaxe-result.png)

*コード検索（pickaxe）：文字列 cartTotal を追加または削除したコミット*

![未追跡ファイルのクリーン：git clean で削除されるファイルのプレビュー（TODO.md）](docs/screenshots/18-tools-clean.png)

*未追跡ファイルのクリーン：git clean で削除されるファイルのプレビュー（TODO.md）*

![リポジトリ設定：ローカルの git config 項目（ユーザー Lumen Books Dev を含む）](docs/screenshots/19-tools-config.png)

*リポジトリ設定：ローカルの git config 項目（ユーザー Lumen Books Dev を含む）*

![コミット署名：GPG / SSH 署名設定の確認](docs/screenshots/20-tools-signing.png)

*コミット署名：GPG / SSH 署名設定の確認*

![Git LFS：追跡ルールと LFS ファイル一覧](docs/screenshots/21-tools-lfs.png)

*Git LFS：追跡ルールと LFS ファイル一覧*

![サブモジュール：一覧、初期化、更新、同期](docs/screenshots/22-submodules.png)

*サブモジュール：一覧、初期化、更新、同期*

![PR と Issue：GitHub / GitLab のプルリクエスト、マージリクエスト、Issue を表示](docs/screenshots/23-forge.png)

*PR と Issue：GitHub / GitLab のプルリクエスト、マージリクエスト、Issue を表示*

![AI アシスタント：現在のリポジトリについて質問できるチャット（質問候補付き）](docs/screenshots/24-ai-assistant.png)

*AI アシスタント：現在のリポジトリについて質問できるチャット（質問候補付き）*

![AI アシスタントのクイックツール：自然言語から Git コマンド、コードレビュー、PR 説明、ブランチ命名](docs/screenshots/25-ai-quick-tools.png)

*AI アシスタントのクイックツール：自然言語から Git コマンド、コードレビュー、PR 説明、ブランチ命名*

![リポジトリ横断の変更：lumen-catalog と lumen-storefront の未コミット変更と、選択したファイルの差分](docs/screenshots/26-cross-repo-changes.png)

*リポジトリ横断の変更：lumen-catalog と lumen-storefront の未コミット変更と、選択したファイルの差分*

![リポジトリとスキャン：Lumen Books プロジェクトで検出された 6 つのリポジトリ](docs/screenshots/27-repos-scan.png)

*リポジトリとスキャン：Lumen Books プロジェクトで検出された 6 つのリポジトリ*

![改動サマリー（作業ツリー）：全体の要約、影響モジュール、変更ファイル](docs/screenshots/28-change-summary.png)

*改動サマリー（作業ツリー）：全体の要約、影響モジュール、変更ファイル*

![改動サマリー（最新コミット）：最新コミットの要約、影響モジュール、ファイル](docs/screenshots/29-summary-latest-commit.png)

*改動サマリー（最新コミット）：最新コミットの要約、影響モジュール、ファイル*

![可視化のアーキテクチャ図：変更前／変更後のレイヤー別モジュール表示](docs/screenshots/30-viz-arch.png)

*可視化のアーキテクチャ図：変更前／変更後のレイヤー別モジュール表示*

![可視化のコードマップ：サイズ、行数、変更状態付きのファイルツリー](docs/screenshots/31-viz-code-map.png)

*可視化のコードマップ：サイズ、行数、変更状態付きのファイルツリー*

![可視化の改動ツアー：変更ファイルの番号付き読み順](docs/screenshots/32-viz-reading-tour.png)

*可視化の改動ツアー：変更ファイルの番号付き読み順*

![可視化のモジュール依存：フォルダーごとにまとめたモジュールの変更前／変更後](docs/screenshots/33-viz-module-deps.png)

*可視化のモジュール依存：フォルダーごとにまとめたモジュールの変更前／変更後*

![可視化の呼び出しグラフ：モジュールごとにまとめた関数とファイルの変更前／変更後](docs/screenshots/34-viz-call-graph.png)

*可視化の呼び出しグラフ：モジュールごとにまとめた関数とファイルの変更前／変更後*

![可視化のフローチャート：BookDetailPage 関数の制御フロー](docs/screenshots/35-viz-flowchart.png)

*可視化のフローチャート：BookDetailPage 関数の制御フロー*

![可視化のシーケンス図：呼び出し元、BookDetailPage、API 間の呼び出し](docs/screenshots/36-viz-sequence.png)

*可視化のシーケンス図：呼び出し元、BookDetailPage、API 間の呼び出し*

![アーキテクチャと知識のモジュール構成図：lumen-storefront の HEAD のモジュール図](docs/screenshots/37-knowledge-arch.png)

*アーキテクチャと知識のモジュール構成図：lumen-storefront の HEAD のモジュール図*

![アーキテクチャと知識の C4 階層：システムコンテキスト、コンテナ、コンポーネント](docs/screenshots/38-knowledge-c4.png)

*アーキテクチャと知識の C4 階層：システムコンテキスト、コンテナ、コンポーネント*

![アーキテクチャと知識のプロジェクト Wiki：コードから構築するナレッジベース](docs/screenshots/39-knowledge-wiki.png)

*アーキテクチャと知識のプロジェクト Wiki：コードから構築するナレッジベース*

![アーキテクチャと知識の知識グラフ：ファイル、モジュール、シンボル間の関係](docs/screenshots/40-knowledge-graph.png)

*アーキテクチャと知識の知識グラフ：ファイル、モジュール、シンボル間の関係*

![アーキテクチャと知識の llmwiki フック：docs/llmwiki を最新に保つ post-commit フック](docs/screenshots/41-knowledge-llmwiki.png)

*アーキテクチャと知識の llmwiki フック：docs/llmwiki を最新に保つ post-commit フック*

![品質チェック：ワンクリック検査、スコア 72 と lumen-storefront の検出結果](docs/screenshots/42-quality-check.png)

*品質チェック：ワンクリック検査、スコア 72 と lumen-storefront の検出結果*

![自動化のイベントトリガー：プル、プッシュ、コミット、マージに反応するクイック追加ルール](docs/screenshots/43-automation-events.png)

*自動化のイベントトリガー：プル、プッシュ、コミット、マージに反応するクイック追加ルール*

![自動化の Git フック：フック一覧と pre-commit のサンプルスクリプト](docs/screenshots/44-git-hooks.png)

*自動化の Git フック：フック一覧と pre-commit のサンプルスクリプト*

![自動化の定時タスク：日報や週報など定期 AI タスクのテンプレート](docs/screenshots/45-ai-scheduled-tasks.png)

*自動化の定時タスク：日報や週報など定期 AI タスクのテンプレート*

![設定の AI モデル：プロバイダー設定（API キーは未入力）](docs/screenshots/46-settings.png)

*設定の AI モデル：プロバイダー設定（API キーは未入力）*

![設定の下部セクション：外観と動作、現在のリポジトリのユーザー情報、PR と Issue のトークン](docs/screenshots/47-settings-lower.png)

*設定の下部セクション：外観と動作、現在のリポジトリのユーザー情報、PR と Issue のトークン*

![コマンドパレット：コマンド、ビュー、リポジトリを検索](docs/screenshots/48-command-palette.png)

*コマンドパレット：コマンド、ビュー、リポジトリを検索*

![リポジトリのクイックオープン：Lumen Books の 6 つのリポジトリ／ワークツリーへ移動](docs/screenshots/49-quick-open.png)

*リポジトリのクイックオープン：Lumen Books の 6 つのリポジトリ／ワークツリーへ移動*

![サイドバーのリストモード：リポジトリをフラットな一覧で表示](docs/screenshots/50-sidebar-flat.png)

*サイドバーのリストモード：リポジトリをフラットな一覧で表示*

![サイドバーのステータスモード：状態ごとにグループ化されたリポジトリと変更数](docs/screenshots/51-sidebar-status.png)

*サイドバーのステータスモード：状態ごとにグループ化されたリポジトリと変更数*

![サイドバーのツリーモード：プロジェクトとリポジトリをフォルダーツリーで表示](docs/screenshots/52-sidebar-tree.png)

*サイドバーのツリーモード：プロジェクトとリポジトリをフォルダーツリーで表示*

![Git コマンドログ：GitLoom が実行したすべての git コマンド（所要時間と終了コード付き）](docs/screenshots/53-git-command-log.png)

*Git コマンドログ：GitLoom が実行したすべての git コマンド（所要時間と終了コード付き）*

## 機能

- 複数のローカル Git リポジトリを扱います：状態、コミット、ブランチ、差分、よく使う作業の流れ。
- 変更の説明とメッセージ下書き向けの組み込み AI アシスタント（自分のモデル設定を使います）。
- Electron + React + TypeScript。electron-vite で開発・パッケージします。

## 動作環境

- Electron + Vite + React + TypeScript
- Git

## インストール

ソースはリポジトリのルートにあります。本リポジトリにインストーラーは含まれません。

```bash
npm install
npm run dev
npm test
npm run build
```
機能と開発の完全な案内は、そのディレクトリの README を参照してください。

## 技術スタック

- Electron + Vite + React + TypeScript
- Git

## 貢献

Issue とプルリクエストを歓迎します。詳細は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。 [SECURITY.md](SECURITY.md) がある場合は、その手順に従ってセキュリティ問題を非公開で報告し、参加時は [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) を守ってください。

## ライセンス

このリポジトリには LICENSE ファイルがなく、ライセンスは未指定です。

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

