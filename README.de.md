# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · **Deutsch** · [Português](README.pt.md) · [Русский](README.ru.md)

Multi-Repository-Git-Desktop-Client mit einem eingebauten KI-Assistenten

**0.6.14** · Ein plattformübergreifender Git-Desktop-Client für mehrere Repositories (Electron + React + TypeScript) mit einem eingebauten KI-Assistenten.

- Arbeiten Sie mit mehreren lokalen Git-Repositories: Status, Commits, Zweige, Differenzen und übliche Arbeitsabläufe.
- Eingebauter KI-Assistent zum Erklären von Änderungen und Entwerfen von Nachrichten (bringen Sie Ihre eigene Modellkonfiguration mit).
- Electron + React + TypeScript, entwickelt und verpackt mit electron-vite.

- Electron + Vite + React + TypeScript
- Git

Der Quellcode liegt im Wurzelverzeichnis des Repositories. Dieses Repository enthält keine Installer.

```bash
npm install
npm run dev
npm test
npm run build
```
Das vollständige Funktions- und Entwicklungsleitfaden steht im README dieses Verzeichnisses.

## Screenshots

![Arbeitsbereich-Übersicht des Beispiel-Arbeitsbereichs Lumen Books mit mehreren Repos (6 Repositories)](docs/screenshots/01-main.png)

*Arbeitsbereich-Übersicht des Beispiel-Arbeitsbereichs Lumen Books mit mehreren Repos (6 Repositories)*

![Visualisierung der Änderungsauswirkung: Vorher/Nachher der Arbeitsbaum-Änderungen in lumen-storefront](docs/screenshots/02-change-impact.png)

*Visualisierung der Änderungsauswirkung: Vorher/Nachher der Arbeitsbaum-Änderungen in lumen-storefront*

![Änderungsansicht: Side-by-side-Diff der nicht vorgemerkten Datei src/lib/cart.ts mit Listen vorgemerkter/nicht vorgemerkter Dateien und Commit-Feld](docs/screenshots/03-diff-view.png)

*Änderungsansicht: Side-by-side-Diff der nicht vorgemerkten Datei src/lib/cart.ts mit Listen vorgemerkter/nicht vorgemerkter Dateien und Commit-Feld*

![Änderungsansicht: eine vorgemerkte neue Datei src/pages/BookDetailPage.tsx, komplett als Hinzufügung](docs/screenshots/04-changes-staged.png)

*Änderungsansicht: eine vorgemerkte neue Datei src/pages/BookDetailPage.tsx, komplett als Hinzufügung*

![Änderungsansicht im Modus Block-Staging: einzelne Zeilen oder Blöcke von src/lib/cart.ts vormerken](docs/screenshots/05-changes-hunks.png)

*Änderungsansicht im Modus Block-Staging: einzelne Zeilen oder Blöcke von src/lib/cart.ts vormerken*

![Verlauf: Commit-Liste von lumen-storefront mit Dateien und Diff des ausgewählten Commits](docs/screenshots/06-history.png)

*Verlauf: Commit-Liste von lumen-storefront mit Dateien und Diff des ausgewählten Commits*

![Commit-Graph: Branch- und Tag-Linien (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*Commit-Graph: Branch- und Tag-Linien (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![Branches: lokale Branches mit Upstream-/Veröffentlichungsstatus, letztem Commit und Vorlauf/Rückstand](docs/screenshots/08-branches.png)

*Branches: lokale Branches mit Upstream-/Veröffentlichungsstatus, letztem Commit und Vorlauf/Rückstand*

![Tags und Releases: Tags v1.1.0 und v1.2.0 mit Typ, Commit und Aktionen](docs/screenshots/09-tags.png)

*Tags und Releases: Tags v1.1.0 und v1.2.0 mit Typ, Commit und Aktionen*

![Stash: zwei Stashes, Diff des ausgewählten Stash für src/lib/paging.ts sowie Aktionen Pop/Apply/Branch](docs/screenshots/10-stash.png)

*Stash: zwei Stashes, Diff des ausgewählten Stash für src/lib/paging.ts sowie Aktionen Pop/Apply/Branch*

![Worktrees: der Haupt-Worktree und der verknüpfte Worktree auf feature/recommendations](docs/screenshots/11-worktrees.png)

*Worktrees: der Haupt-Worktree und der verknüpfte Worktree auf feature/recommendations*

![Plan für interaktives Rebase auf HEAD~2 mit Aktionen pro Commit](docs/screenshots/12-rebase.png)

*Plan für interaktives Rebase auf HEAD~2 mit Aktionen pro Commit*

![Bisect: einen guten und einen schlechten Commit markieren, um den fehlerverursachenden Commit zu finden](docs/screenshots/13-bisect.png)

*Bisect: einen guten und einen schlechten Commit markieren, um den fehlerverursachenden Commit zu finden*

![Dateiverfolgung: Blame Zeile für Zeile und Dateiverlauf von src/components/BookCard.tsx](docs/screenshots/14-blame.png)

*Dateiverfolgung: Blame Zeile für Zeile und Dateiverlauf von src/components/BookCard.tsx*

![Branches vergleichen: Commits und geänderte Dateien zwischen v1.1.0 und main](docs/screenshots/15-compare-branches.png)

*Branches vergleichen: Commits und geänderte Dateien zwischen v1.1.0 und main*

![Ignorierregeln: .gitignore / .git/info/exclude bearbeiten und prüfen, warum ein Pfad ignoriert wird](docs/screenshots/16-tools-ignore.png)

*Ignorierregeln: .gitignore / .git/info/exclude bearbeiten und prüfen, warum ein Pfad ignoriert wird*

![Codesuche (Pickaxe): Commits, die die Zeichenfolge cartTotal hinzugefügt oder entfernt haben](docs/screenshots/17-tools-pickaxe-result.png)

*Codesuche (Pickaxe): Commits, die die Zeichenfolge cartTotal hinzugefügt oder entfernt haben*

![Nicht verfolgte Dateien bereinigen: Vorschau der Dateien, die git clean entfernen würde (TODO.md)](docs/screenshots/18-tools-clean.png)

*Nicht verfolgte Dateien bereinigen: Vorschau der Dateien, die git clean entfernen würde (TODO.md)*

![Repository-Konfiguration: lokale git-config-Einträge, einschließlich Benutzer Lumen Books Dev](docs/screenshots/19-tools-config.png)

*Repository-Konfiguration: lokale git-config-Einträge, einschließlich Benutzer Lumen Books Dev*

![Commit-Signierung: GPG-/SSH-Signierungseinstellungen prüfen](docs/screenshots/20-tools-signing.png)

*Commit-Signierung: GPG-/SSH-Signierungseinstellungen prüfen*

![Git LFS: Tracking-Regeln und Liste der LFS-Dateien](docs/screenshots/21-tools-lfs.png)

*Git LFS: Tracking-Regeln und Liste der LFS-Dateien*

![Submodule: Submodule auflisten, initialisieren, aktualisieren und synchronisieren](docs/screenshots/22-submodules.png)

*Submodule: Submodule auflisten, initialisieren, aktualisieren und synchronisieren*

![PR & Issue: Pull Requests, Merge Requests und Issues von GitHub / GitLab ansehen](docs/screenshots/23-forge.png)

*PR & Issue: Pull Requests, Merge Requests und Issues von GitHub / GitLab ansehen*

![KI-Assistent: Chat über das aktuelle Repository mit Fragevorschlägen](docs/screenshots/24-ai-assistant.png)

*KI-Assistent: Chat über das aktuelle Repository mit Fragevorschlägen*

![KI-Assistent, Schnellwerkzeuge: natürliche Sprache zu Git-Befehl, Code-Review, PR-Beschreibung, Branch-Benennung](docs/screenshots/25-ai-quick-tools.png)

*KI-Assistent, Schnellwerkzeuge: natürliche Sprache zu Git-Befehl, Code-Review, PR-Beschreibung, Branch-Benennung*

![Repo-übergreifende Änderungen: ausstehende Änderungen in lumen-catalog und lumen-storefront mit Diff einer ausgewählten Datei](docs/screenshots/26-cross-repo-changes.png)

*Repo-übergreifende Änderungen: ausstehende Änderungen in lumen-catalog und lumen-storefront mit Diff einer ausgewählten Datei*

![Repositories und Scan: alle 6 gefundenen Repositories im Projekt Lumen Books](docs/screenshots/27-repos-scan.png)

*Repositories und Scan: alle 6 gefundenen Repositories im Projekt Lumen Books*

![Änderungszusammenfassung (Arbeitsbaum): Gesamtübersicht, betroffene Module und geänderte Dateien](docs/screenshots/28-change-summary.png)

*Änderungszusammenfassung (Arbeitsbaum): Gesamtübersicht, betroffene Module und geänderte Dateien*

![Änderungszusammenfassung (letzter Commit): Übersicht, betroffenes Modul und Dateien des letzten Commits](docs/screenshots/29-summary-latest-commit.png)

*Änderungszusammenfassung (letzter Commit): Übersicht, betroffenes Modul und Dateien des letzten Commits*

![Visualisierung, Architekturdiagramm: geschichtete Modulansicht vor und nach der Änderung](docs/screenshots/30-viz-arch.png)

*Visualisierung, Architekturdiagramm: geschichtete Modulansicht vor und nach der Änderung*

![Visualisierung, Code-Karte: Dateibaum mit Größen, Zeilenzahlen und Änderungsstatus](docs/screenshots/31-viz-code-map.png)

*Visualisierung, Code-Karte: Dateibaum mit Größen, Zeilenzahlen und Änderungsstatus*

![Visualisierung, Lesetour: nummerierte Lesereihenfolge der geänderten Dateien](docs/screenshots/32-viz-reading-tour.png)

*Visualisierung, Lesetour: nummerierte Lesereihenfolge der geänderten Dateien*

![Visualisierung, Modulabhängigkeiten: nach Ordner gruppierte Module, vorher und nachher](docs/screenshots/33-viz-module-deps.png)

*Visualisierung, Modulabhängigkeiten: nach Ordner gruppierte Module, vorher und nachher*

![Visualisierung, Aufrufgraph: nach Modul gruppierte Funktionen und Dateien, vorher und nachher](docs/screenshots/34-viz-call-graph.png)

*Visualisierung, Aufrufgraph: nach Modul gruppierte Funktionen und Dateien, vorher und nachher*

![Visualisierung, Flussdiagramm: Kontrollfluss der Funktion BookDetailPage](docs/screenshots/35-viz-flowchart.png)

*Visualisierung, Flussdiagramm: Kontrollfluss der Funktion BookDetailPage*

![Visualisierung, Sequenzdiagramm: Aufrufe zwischen Aufrufer, BookDetailPage und API](docs/screenshots/36-viz-sequence.png)

*Visualisierung, Sequenzdiagramm: Aufrufe zwischen Aufrufer, BookDetailPage und API*

![Architektur & Wissen, Modul-Architektur: Moduldiagramm von lumen-storefront bei HEAD](docs/screenshots/37-knowledge-arch.png)

*Architektur & Wissen, Modul-Architektur: Moduldiagramm von lumen-storefront bei HEAD*

![Architektur & Wissen, C4-Ebenen: Systemkontext, Container und Komponenten](docs/screenshots/38-knowledge-c4.png)

*Architektur & Wissen, C4-Ebenen: Systemkontext, Container und Komponenten*

![Architektur & Wissen, Projekt-Wiki: aus dem Code erzeugte Wissensbasis](docs/screenshots/39-knowledge-wiki.png)

*Architektur & Wissen, Projekt-Wiki: aus dem Code erzeugte Wissensbasis*

![Architektur & Wissen, Wissensgraph: Beziehungen zwischen Dateien, Modulen und Symbolen](docs/screenshots/40-knowledge-graph.png)

*Architektur & Wissen, Wissensgraph: Beziehungen zwischen Dateien, Modulen und Symbolen*

![Architektur & Wissen, llmwiki-Hook: post-commit-Hook, der docs/llmwiki aktuell hält](docs/screenshots/41-knowledge-llmwiki.png)

*Architektur & Wissen, llmwiki-Hook: post-commit-Hook, der docs/llmwiki aktuell hält*

![Qualitätsprüfung: Ein-Klick-Prüfung mit Punktzahl 72 und Befunden für lumen-storefront](docs/screenshots/42-quality-check.png)

*Qualitätsprüfung: Ein-Klick-Prüfung mit Punktzahl 72 und Befunden für lumen-storefront*

![Automatisierung, Ereignis-Trigger: Schnellregeln, die auf Pulls, Pushes, Commits und Merges reagieren](docs/screenshots/43-automation-events.png)

*Automatisierung, Ereignis-Trigger: Schnellregeln, die auf Pulls, Pushes, Commits und Merges reagieren*

![Automatisierung, Git-Hooks: Hook-Liste und das pre-commit-Beispielskript](docs/screenshots/44-git-hooks.png)

*Automatisierung, Git-Hooks: Hook-Liste und das pre-commit-Beispielskript*

![Automatisierung, geplante Aufgaben: Vorlagen für wiederkehrende KI-Aufgaben wie Tagesprotokolle und Wochenberichte](docs/screenshots/45-ai-scheduled-tasks.png)

*Automatisierung, geplante Aufgaben: Vorlagen für wiederkehrende KI-Aufgaben wie Tagesprotokolle und Wochenberichte*

![Einstellungen, KI-Modelle: Anbieterkonfiguration (API-Schlüssel leer gelassen)](docs/screenshots/46-settings.png)

*Einstellungen, KI-Modelle: Anbieterkonfiguration (API-Schlüssel leer gelassen)*

![Einstellungen, untere Abschnitte: Erscheinungsbild und Verhalten, Identität des aktuellen Repositorys, PR-&-Issue-Tokens](docs/screenshots/47-settings-lower.png)

*Einstellungen, untere Abschnitte: Erscheinungsbild und Verhalten, Identität des aktuellen Repositorys, PR-&-Issue-Tokens*

![Befehlspalette: Befehle, Ansichten und Repositories suchen](docs/screenshots/48-command-palette.png)

*Befehlspalette: Befehle, Ansichten und Repositories suchen*

![Repository schnell öffnen: zu einem der 6 Repositories oder Worktrees von Lumen Books springen](docs/screenshots/49-quick-open.png)

*Repository schnell öffnen: zu einem der 6 Repositories oder Worktrees von Lumen Books springen*

![Seitenleiste im Listenmodus: Repositories als flache Liste](docs/screenshots/50-sidebar-flat.png)

*Seitenleiste im Listenmodus: Repositories als flache Liste*

![Seitenleiste im Statusmodus: Repositories nach Status gruppiert mit Änderungszahlen](docs/screenshots/51-sidebar-status.png)

*Seitenleiste im Statusmodus: Repositories nach Status gruppiert mit Änderungszahlen*

![Seitenleiste im Baummodus: Projekt und Repositories als Ordnerbaum](docs/screenshots/52-sidebar-tree.png)

*Seitenleiste im Baummodus: Projekt und Repositories als Ordnerbaum*

![Git-Befehlsprotokoll: jeden von GitLoom ausgeführten git-Befehl mit Dauer und Exit-Code](docs/screenshots/53-git-command-log.png)

*Git-Befehlsprotokoll: jeden von GitLoom ausgeführten git-Befehl mit Dauer und Exit-Code*

## Funktionen

- Arbeiten Sie mit mehreren lokalen Git-Repositories: Status, Commits, Zweige, Unterschiede und gängige Arbeitsabläufe.
- Eingebauter KI-Assistent zum Erklären von Änderungen und Entwerfen von Nachrichten (bringen Sie Ihre eigene Modellkonfiguration mit).
- Electron + React + TypeScript, entwickelt und paketiert mit electron-vite.

## Voraussetzungen

- Electron + Vite + React + TypeScript
- Git

## Installation

Der Quellcode liegt im Wurzelverzeichnis des Repositories. Dieses Repository enthält keine Installer.

```bash
npm install
npm run dev
npm test
npm run build
```
Siehe das README dieses Verzeichnisses für den vollständigen Funktions- und Entwicklungsleitfaden.

## Technik

- Electron + Vite + React + TypeScript
- Git

## Mitwirken

Issues und Pull Requests sind willkommen. Siehe [CONTRIBUTING.md](CONTRIBUTING.md). Falls [SECURITY.md](SECURITY.md) vorhanden ist, melden Sie Sicherheitsprobleme vertraulich gemäß dieser Datei, und halten Sie sich beim Mitwirken an [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Lizenz

Dieses Repository enthält keine LICENSE-Datei; die Lizenz ist daher nicht angegeben.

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

