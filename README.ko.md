# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

내장 AI 도우미가 있는 다중 저장소 Git 데스크톱 클라이언트

**0.6.14** · 크로스 플랫폼 다중 저장소 Git 데스크톱 클라이언트(Electron + React + TypeScript). 내장 AI 도우미가 있습니다.

- 여러 로컬 Git 저장소를 다룹니다: 상태, 커밋, 분기, 차이, 일반적인 작업 흐름.
- 변경 설명과 메시지 초안을 위한 내장 AI 도우미(모델 구성은 직접 가져오세요).
- Electron + React + TypeScript. electron-vite로 개발하고 패키징합니다.

- Electron + Vite + React + TypeScript
- Git

소스는 저장소 루트에 있습니다. 이 저장소에는 설치 프로그램이 포함되지 않습니다.

```bash
npm install
npm run dev
npm test
npm run build
```
전체 기능과 개발 안내는 그 디렉터리의 README를 보세요.

## 스크린샷

![샘플 다중 저장소 워크스페이스 Lumen Books 개요(저장소 6개)](docs/screenshots/01-main.png)

*샘플 다중 저장소 워크스페이스 Lumen Books 개요(저장소 6개)*

![변경 영향 범위 시각화: lumen-storefront 작업 트리 변경의 변경 전/후](docs/screenshots/02-change-impact.png)

*변경 영향 범위 시각화: lumen-storefront 작업 트리 변경의 변경 전/후*

![변경 보기: 스테이징되지 않은 파일 src/lib/cart.ts의 좌우 비교 diff, 스테이징/비스테이징 목록과 커밋 입력란](docs/screenshots/03-diff-view.png)

*변경 보기: 스테이징되지 않은 파일 src/lib/cart.ts의 좌우 비교 diff, 스테이징/비스테이징 목록과 커밋 입력란*

![변경 보기: 스테이징된 새 파일 src/pages/BookDetailPage.tsx(전체가 추가로 표시)](docs/screenshots/04-changes-staged.png)

*변경 보기: 스테이징된 새 파일 src/pages/BookDetailPage.tsx(전체가 추가로 표시)*

![변경 보기의 블록 스테이징 모드: src/lib/cart.ts의 줄 또는 블록 단위 스테이징](docs/screenshots/05-changes-hunks.png)

*변경 보기의 블록 스테이징 모드: src/lib/cart.ts의 줄 또는 블록 단위 스테이징*

![기록: lumen-storefront 커밋 목록과 선택한 커밋의 파일 및 diff](docs/screenshots/06-history.png)

*기록: lumen-storefront 커밋 목록과 선택한 커밋의 파일 및 diff*

![커밋 그래프: 브랜치 및 태그 레인(feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*커밋 그래프: 브랜치 및 태그 레인(feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![브랜치: 로컬 브랜치의 업스트림/게시 상태, 최신 커밋, 앞섬/뒤처짐](docs/screenshots/08-branches.png)

*브랜치: 로컬 브랜치의 업스트림/게시 상태, 최신 커밋, 앞섬/뒤처짐*

![태그 및 릴리스: 태그 v1.1.0과 v1.2.0(유형, 커밋, 작업)](docs/screenshots/09-tags.png)

*태그 및 릴리스: 태그 v1.1.0과 v1.2.0(유형, 커밋, 작업)*

![스태시: 스태시 2개, 선택한 스태시의 src/lib/paging.ts diff, 팝/적용/브랜치 작업](docs/screenshots/10-stash.png)

*스태시: 스태시 2개, 선택한 스태시의 src/lib/paging.ts diff, 팝/적용/브랜치 작업*

![워크트리: 메인 워크트리와 feature/recommendations의 연결된 워크트리](docs/screenshots/11-worktrees.png)

*워크트리: 메인 워크트리와 feature/recommendations의 연결된 워크트리*

![HEAD~2로의 대화형 리베이스 계획(커밋별 작업)](docs/screenshots/12-rebase.png)

*HEAD~2로의 대화형 리베이스 계획(커밋별 작업)*

![이분 탐색: 좋은 커밋과 나쁜 커밋을 지정해 문제를 일으킨 커밋 찾기](docs/screenshots/13-bisect.png)

*이분 탐색: 좋은 커밋과 나쁜 커밋을 지정해 문제를 일으킨 커밋 찾기*

![파일 추적: src/components/BookCard.tsx의 줄 단위 blame 및 파일 기록](docs/screenshots/14-blame.png)

*파일 추적: src/components/BookCard.tsx의 줄 단위 blame 및 파일 기록*

![브랜치 비교: v1.1.0과 main 사이의 커밋 및 변경 파일](docs/screenshots/15-compare-branches.png)

*브랜치 비교: v1.1.0과 main 사이의 커밋 및 변경 파일*

![무시 규칙: .gitignore / .git/info/exclude 편집 및 경로가 무시되는 이유 미리 보기](docs/screenshots/16-tools-ignore.png)

*무시 규칙: .gitignore / .git/info/exclude 편집 및 경로가 무시되는 이유 미리 보기*

![코드 검색(pickaxe): 문자열 cartTotal을 추가하거나 삭제한 커밋](docs/screenshots/17-tools-pickaxe-result.png)

*코드 검색(pickaxe): 문자열 cartTotal을 추가하거나 삭제한 커밋*

![추적되지 않은 파일 정리: git clean이 삭제할 파일 미리 보기(TODO.md)](docs/screenshots/18-tools-clean.png)

*추적되지 않은 파일 정리: git clean이 삭제할 파일 미리 보기(TODO.md)*

![저장소 구성: 로컬 git config 항목(사용자 Lumen Books Dev 포함)](docs/screenshots/19-tools-config.png)

*저장소 구성: 로컬 git config 항목(사용자 Lumen Books Dev 포함)*

![커밋 서명: GPG / SSH 서명 설정 확인](docs/screenshots/20-tools-signing.png)

*커밋 서명: GPG / SSH 서명 설정 확인*

![Git LFS: 추적 규칙 및 LFS 파일 목록](docs/screenshots/21-tools-lfs.png)

*Git LFS: 추적 규칙 및 LFS 파일 목록*

![서브모듈: 목록, 초기화, 업데이트, 동기화](docs/screenshots/22-submodules.png)

*서브모듈: 목록, 초기화, 업데이트, 동기화*

![PR 및 Issue: GitHub / GitLab의 풀 리퀘스트, 머지 리퀘스트, 이슈 보기](docs/screenshots/23-forge.png)

*PR 및 Issue: GitHub / GitLab의 풀 리퀘스트, 머지 리퀘스트, 이슈 보기*

![AI 어시스턴트: 현재 저장소에 대해 대화(추천 질문 포함)](docs/screenshots/24-ai-assistant.png)

*AI 어시스턴트: 현재 저장소에 대해 대화(추천 질문 포함)*

![AI 어시스턴트 빠른 도구: 자연어→Git 명령, 코드 리뷰, PR 설명, 브랜치 이름 짓기](docs/screenshots/25-ai-quick-tools.png)

*AI 어시스턴트 빠른 도구: 자연어→Git 명령, 코드 리뷰, PR 설명, 브랜치 이름 짓기*

![저장소 간 변경: lumen-catalog와 lumen-storefront의 대기 중인 변경과 선택한 파일 diff](docs/screenshots/26-cross-repo-changes.png)

*저장소 간 변경: lumen-catalog와 lumen-storefront의 대기 중인 변경과 선택한 파일 diff*

![저장소 및 스캔: Lumen Books 프로젝트에서 발견된 저장소 6개](docs/screenshots/27-repos-scan.png)

*저장소 및 스캔: Lumen Books 프로젝트에서 발견된 저장소 6개*

![변경 요약(작업 트리): 전체 요약, 영향받은 모듈, 변경 파일](docs/screenshots/28-change-summary.png)

*변경 요약(작업 트리): 전체 요약, 영향받은 모듈, 변경 파일*

![변경 요약(최신 커밋): 최신 커밋의 요약, 영향받은 모듈, 파일](docs/screenshots/29-summary-latest-commit.png)

*변경 요약(최신 커밋): 최신 커밋의 요약, 영향받은 모듈, 파일*

![시각화 아키텍처 다이어그램: 변경 전/후 계층별 모듈 보기](docs/screenshots/30-viz-arch.png)

*시각화 아키텍처 다이어그램: 변경 전/후 계층별 모듈 보기*

![시각화 코드 맵: 크기, 줄 수, 변경 상태가 표시된 파일 트리](docs/screenshots/31-viz-code-map.png)

*시각화 코드 맵: 크기, 줄 수, 변경 상태가 표시된 파일 트리*

![시각화 변경 투어: 변경된 파일의 번호가 매겨진 읽기 순서](docs/screenshots/32-viz-reading-tour.png)

*시각화 변경 투어: 변경된 파일의 번호가 매겨진 읽기 순서*

![시각화 모듈 의존성: 폴더별로 묶은 모듈의 변경 전/후](docs/screenshots/33-viz-module-deps.png)

*시각화 모듈 의존성: 폴더별로 묶은 모듈의 변경 전/후*

![시각화 호출 그래프: 모듈별로 묶은 함수와 파일의 변경 전/후](docs/screenshots/34-viz-call-graph.png)

*시각화 호출 그래프: 모듈별로 묶은 함수와 파일의 변경 전/후*

![시각화 순서도: BookDetailPage 함수의 제어 흐름](docs/screenshots/35-viz-flowchart.png)

*시각화 순서도: BookDetailPage 함수의 제어 흐름*

![시각화 시퀀스 다이어그램: 호출자, BookDetailPage, API 간의 호출](docs/screenshots/36-viz-sequence.png)

*시각화 시퀀스 다이어그램: 호출자, BookDetailPage, API 간의 호출*

![아키텍처 및 지식, 모듈 아키텍처: lumen-storefront HEAD의 모듈 다이어그램](docs/screenshots/37-knowledge-arch.png)

*아키텍처 및 지식, 모듈 아키텍처: lumen-storefront HEAD의 모듈 다이어그램*

![아키텍처 및 지식, C4 계층: 시스템 컨텍스트, 컨테이너, 컴포넌트](docs/screenshots/38-knowledge-c4.png)

*아키텍처 및 지식, C4 계층: 시스템 컨텍스트, 컨테이너, 컴포넌트*

![아키텍처 및 지식, 프로젝트 Wiki: 코드에서 구축하는 지식 베이스](docs/screenshots/39-knowledge-wiki.png)

*아키텍처 및 지식, 프로젝트 Wiki: 코드에서 구축하는 지식 베이스*

![아키텍처 및 지식, 지식 그래프: 파일, 모듈, 심볼 간의 관계](docs/screenshots/40-knowledge-graph.png)

*아키텍처 및 지식, 지식 그래프: 파일, 모듈, 심볼 간의 관계*

![아키텍처 및 지식, llmwiki 후크: docs/llmwiki를 최신으로 유지하는 post-commit 후크](docs/screenshots/41-knowledge-llmwiki.png)

*아키텍처 및 지식, llmwiki 후크: docs/llmwiki를 최신으로 유지하는 post-commit 후크*

![품질 검사: 원클릭 검사, 점수 72 및 lumen-storefront 발견 사항](docs/screenshots/42-quality-check.png)

*품질 검사: 원클릭 검사, 점수 72 및 lumen-storefront 발견 사항*

![자동화 이벤트 트리거: 풀, 푸시, 커밋, 머지에 반응하는 빠른 추가 규칙](docs/screenshots/43-automation-events.png)

*자동화 이벤트 트리거: 풀, 푸시, 커밋, 머지에 반응하는 빠른 추가 규칙*

![자동화 Git 후크: 후크 목록과 pre-commit 샘플 스크립트](docs/screenshots/44-git-hooks.png)

*자동화 Git 후크: 후크 목록과 pre-commit 샘플 스크립트*

![자동화 예약 작업: 일일 로그, 주간 보고서 등 반복 AI 작업 템플릿](docs/screenshots/45-ai-scheduled-tasks.png)

*자동화 예약 작업: 일일 로그, 주간 보고서 등 반복 AI 작업 템플릿*

![설정 AI 모델: 공급자 구성(API 키는 비워 둠)](docs/screenshots/46-settings.png)

*설정 AI 모델: 공급자 구성(API 키는 비워 둠)*

![설정 하단 섹션: 모양 및 동작, 현재 저장소 사용자 정보, PR 및 Issue 토큰](docs/screenshots/47-settings-lower.png)

*설정 하단 섹션: 모양 및 동작, 현재 저장소 사용자 정보, PR 및 Issue 토큰*

![명령 팔레트: 명령, 보기, 저장소 검색](docs/screenshots/48-command-palette.png)

*명령 팔레트: 명령, 보기, 저장소 검색*

![저장소 빠른 열기: Lumen Books의 저장소/워크트리 6개 중 하나로 이동](docs/screenshots/49-quick-open.png)

*저장소 빠른 열기: Lumen Books의 저장소/워크트리 6개 중 하나로 이동*

![목록 모드 사이드바: 저장소를 평면 목록으로 표시](docs/screenshots/50-sidebar-flat.png)

*목록 모드 사이드바: 저장소를 평면 목록으로 표시*

![상태 모드 사이드바: 상태별로 묶은 저장소와 변경 수](docs/screenshots/51-sidebar-status.png)

*상태 모드 사이드바: 상태별로 묶은 저장소와 변경 수*

![트리 모드 사이드바: 프로젝트와 저장소를 폴더 트리로 표시](docs/screenshots/52-sidebar-tree.png)

*트리 모드 사이드바: 프로젝트와 저장소를 폴더 트리로 표시*

![Git 명령 로그: GitLoom이 실행한 모든 git 명령(소요 시간 및 종료 코드 포함)](docs/screenshots/53-git-command-log.png)

*Git 명령 로그: GitLoom이 실행한 모든 git 명령(소요 시간 및 종료 코드 포함)*

## 기능

- 여러 로컬 Git 저장소를 다룹니다: 상태, 커밋, 분기, 차이, 일반적인 작업 흐름.
- 변경을 설명하고 메시지를 초안하는 내장 AI 어시스턴트(자신의 모델 구성을 가져옵니다).
- Electron + React + TypeScript. electron-vite로 개발하고 패키징합니다.

## 요구 사항

- Electron + Vite + React + TypeScript
- Git

## 설치

소스는 저장소 루트에 있습니다. 이 저장소에는 설치 프로그램이 포함되지 않습니다.

```bash
npm install
npm run dev
npm test
npm run build
```
전체 기능과 개발 안내는 해당 디렉터리의 README를 보세요.

## 기술 스택

- Electron + Vite + React + TypeScript
- Git

## 기여

이슈와 풀 리퀘스트를 환영합니다. 자세한 내용은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요. [SECURITY.md](SECURITY.md)가 있으면 그 안내에 따라 보안 문제를 비공개로 보고하고, 참여 시 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)를 지켜 주세요.

## 라이선스

이 저장소에는 LICENSE 파일이 없어 라이선스가 지정되지 않았습니다.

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

