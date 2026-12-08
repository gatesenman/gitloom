# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Client Git de bureau multi-dépôts avec un assistant IA intégré

**0.6.14** · Un client de bureau Git multiplateforme pour plusieurs dépôts (Electron + React + TypeScript) avec un assistant IA intégré.

- Travaillez avec plusieurs dépôts Git locaux : état, validations, branches, différences et flux habituels.
- Assistant IA intégré pour expliquer les changements et rédiger des messages (apportez votre propre configuration de modèle).
- Electron + React + TypeScript, développé et empaqueté avec electron-vite.

- Electron + Vite + React + TypeScript
- Git

Les sources sont à la racine du dépôt. Ce dépôt ne contient pas d'installeurs.

```bash
npm install
npm run dev
npm test
npm run build
```
Voir le README de ce répertoire pour le guide complet des fonctions et du développement.

## Captures d'écran

![Vue d’ensemble de l’espace de travail d’exemple Lumen Books multi-dépôts (6 dépôts)](docs/screenshots/01-main.png)

*Vue d’ensemble de l’espace de travail d’exemple Lumen Books multi-dépôts (6 dépôts)*

![Visualisation de l’impact des changements : avant/après des modifications de l’arbre de travail dans lumen-storefront](docs/screenshots/02-change-impact.png)

*Visualisation de l’impact des changements : avant/après des modifications de l’arbre de travail dans lumen-storefront*

![Vue des changements : diff côte à côte du fichier non indexé src/lib/cart.ts, avec les listes indexées/non indexées et la zone de commit](docs/screenshots/03-diff-view.png)

*Vue des changements : diff côte à côte du fichier non indexé src/lib/cart.ts, avec les listes indexées/non indexées et la zone de commit*

![Vue des changements : un nouveau fichier indexé src/pages/BookDetailPage.tsx affiché entièrement en ajouts](docs/screenshots/04-changes-staged.png)

*Vue des changements : un nouveau fichier indexé src/pages/BookDetailPage.tsx affiché entièrement en ajouts*

![Vue des changements, mode indexation par blocs : indexer des lignes ou des blocs individuels de src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*Vue des changements, mode indexation par blocs : indexer des lignes ou des blocs individuels de src/lib/cart.ts*

![Historique : liste des commits de lumen-storefront avec les fichiers et le diff du commit sélectionné](docs/screenshots/06-history.png)

*Historique : liste des commits de lumen-storefront avec les fichiers et le diff du commit sélectionné*

![Graphe des commits : lignes de branches et de tags (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*Graphe des commits : lignes de branches et de tags (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![Branches : branches locales avec état upstream/publication, dernier commit et avance/retard](docs/screenshots/08-branches.png)

*Branches : branches locales avec état upstream/publication, dernier commit et avance/retard*

![Tags et releases : tags v1.1.0 et v1.2.0 avec type, commit et actions](docs/screenshots/09-tags.png)

*Tags et releases : tags v1.1.0 et v1.2.0 avec type, commit et actions*

![Stash : deux stashs, le diff du stash sélectionné pour src/lib/paging.ts et les actions pop/apply/branche](docs/screenshots/10-stash.png)

*Stash : deux stashs, le diff du stash sélectionné pour src/lib/paging.ts et les actions pop/apply/branche*

![Worktrees : le worktree principal et le worktree lié sur feature/recommendations](docs/screenshots/11-worktrees.png)

*Worktrees : le worktree principal et le worktree lié sur feature/recommendations*

![Plan de rebase interactif sur HEAD~2 avec actions par commit](docs/screenshots/12-rebase.png)

*Plan de rebase interactif sur HEAD~2 avec actions par commit*

![Bisect : marquer un bon et un mauvais commit pour trouver le commit à l’origine d’un problème](docs/screenshots/13-bisect.png)

*Bisect : marquer un bon et un mauvais commit pour trouver le commit à l’origine d’un problème*

![Suivi de fichier : blame ligne par ligne et historique du fichier src/components/BookCard.tsx](docs/screenshots/14-blame.png)

*Suivi de fichier : blame ligne par ligne et historique du fichier src/components/BookCard.tsx*

![Comparer les branches : commits et fichiers modifiés entre v1.1.0 et main](docs/screenshots/15-compare-branches.png)

*Comparer les branches : commits et fichiers modifiés entre v1.1.0 et main*

![Règles d’ignorance : modifier .gitignore / .git/info/exclude et voir pourquoi un chemin est ignoré](docs/screenshots/16-tools-ignore.png)

*Règles d’ignorance : modifier .gitignore / .git/info/exclude et voir pourquoi un chemin est ignoré*

![Recherche de code (pickaxe) : commits ayant ajouté ou supprimé la chaîne cartTotal](docs/screenshots/17-tools-pickaxe-result.png)

*Recherche de code (pickaxe) : commits ayant ajouté ou supprimé la chaîne cartTotal*

![Nettoyer les fichiers non suivis : aperçu des fichiers que git clean supprimerait (TODO.md)](docs/screenshots/18-tools-clean.png)

*Nettoyer les fichiers non suivis : aperçu des fichiers que git clean supprimerait (TODO.md)*

![Configuration du dépôt : entrées git config locales, dont l’utilisateur Lumen Books Dev](docs/screenshots/19-tools-config.png)

*Configuration du dépôt : entrées git config locales, dont l’utilisateur Lumen Books Dev*

![Signature des commits : vérifier les réglages de signature GPG / SSH](docs/screenshots/20-tools-signing.png)

*Signature des commits : vérifier les réglages de signature GPG / SSH*

![Git LFS : règles de suivi et liste des fichiers LFS](docs/screenshots/21-tools-lfs.png)

*Git LFS : règles de suivi et liste des fichiers LFS*

![Sous-modules : lister, initialiser, mettre à jour et synchroniser les sous-modules](docs/screenshots/22-submodules.png)

*Sous-modules : lister, initialiser, mettre à jour et synchroniser les sous-modules*

![PR et Issue : consulter les pull requests, merge requests et issues GitHub / GitLab](docs/screenshots/23-forge.png)

*PR et Issue : consulter les pull requests, merge requests et issues GitHub / GitLab*

![Assistant IA : discuter du dépôt actuel avec des questions suggérées](docs/screenshots/24-ai-assistant.png)

*Assistant IA : discuter du dépôt actuel avec des questions suggérées*

![Assistant IA, outils rapides : langage naturel vers commande Git, revue de code, description de PR, nommage de branches](docs/screenshots/25-ai-quick-tools.png)

*Assistant IA, outils rapides : langage naturel vers commande Git, revue de code, description de PR, nommage de branches*

![Changements inter-dépôts : modifications en attente dans lumen-catalog et lumen-storefront avec le diff d’un fichier sélectionné](docs/screenshots/26-cross-repo-changes.png)

*Changements inter-dépôts : modifications en attente dans lumen-catalog et lumen-storefront avec le diff d’un fichier sélectionné*

![Dépôts et analyse : les 6 dépôts découverts dans le projet Lumen Books](docs/screenshots/27-repos-scan.png)

*Dépôts et analyse : les 6 dépôts découverts dans le projet Lumen Books*

![Résumé des changements (arbre de travail) : résumé global, modules touchés et fichiers modifiés](docs/screenshots/28-change-summary.png)

*Résumé des changements (arbre de travail) : résumé global, modules touchés et fichiers modifiés*

![Résumé des changements (dernier commit) : résumé, module touché et fichiers du dernier commit](docs/screenshots/29-summary-latest-commit.png)

*Résumé des changements (dernier commit) : résumé, module touché et fichiers du dernier commit*

![Visualisation, diagramme d’architecture : vue des modules en couches avant et après le changement](docs/screenshots/30-viz-arch.png)

*Visualisation, diagramme d’architecture : vue des modules en couches avant et après le changement*

![Visualisation, carte du code : arborescence avec tailles, nombre de lignes et état des changements](docs/screenshots/31-viz-code-map.png)

*Visualisation, carte du code : arborescence avec tailles, nombre de lignes et état des changements*

![Visualisation, parcours de lecture : ordre de lecture numéroté des fichiers modifiés](docs/screenshots/32-viz-reading-tour.png)

*Visualisation, parcours de lecture : ordre de lecture numéroté des fichiers modifiés*

![Visualisation, dépendances de modules : modules groupés par dossier, avant et après](docs/screenshots/33-viz-module-deps.png)

*Visualisation, dépendances de modules : modules groupés par dossier, avant et après*

![Visualisation, graphe d’appels : fonctions et fichiers groupés par module, avant et après](docs/screenshots/34-viz-call-graph.png)

*Visualisation, graphe d’appels : fonctions et fichiers groupés par module, avant et après*

![Visualisation, organigramme : flux de contrôle de la fonction BookDetailPage](docs/screenshots/35-viz-flowchart.png)

*Visualisation, organigramme : flux de contrôle de la fonction BookDetailPage*

![Visualisation, diagramme de séquence : appels entre l’appelant, BookDetailPage et l’API](docs/screenshots/36-viz-sequence.png)

*Visualisation, diagramme de séquence : appels entre l’appelant, BookDetailPage et l’API*

![Architecture et connaissances, architecture des modules : diagramme des modules de lumen-storefront à HEAD](docs/screenshots/37-knowledge-arch.png)

*Architecture et connaissances, architecture des modules : diagramme des modules de lumen-storefront à HEAD*

![Architecture et connaissances, couches C4 : contexte système, conteneurs et composants](docs/screenshots/38-knowledge-c4.png)

*Architecture et connaissances, couches C4 : contexte système, conteneurs et composants*

![Architecture et connaissances, Wiki du projet : base de connaissances générée à partir du code](docs/screenshots/39-knowledge-wiki.png)

*Architecture et connaissances, Wiki du projet : base de connaissances générée à partir du code*

![Architecture et connaissances, graphe de connaissances : relations entre fichiers, modules et symboles](docs/screenshots/40-knowledge-graph.png)

*Architecture et connaissances, graphe de connaissances : relations entre fichiers, modules et symboles*

![Architecture et connaissances, hook llmwiki : hook post-commit qui tient docs/llmwiki à jour](docs/screenshots/41-knowledge-llmwiki.png)

*Architecture et connaissances, hook llmwiki : hook post-commit qui tient docs/llmwiki à jour*

![Contrôle qualité : vérification en un clic avec un score de 72 et des constats pour lumen-storefront](docs/screenshots/42-quality-check.png)

*Contrôle qualité : vérification en un clic avec un score de 72 et des constats pour lumen-storefront*

![Automatisation, déclencheurs d’événements : règles rapides réagissant aux pulls, pushes, commits et merges](docs/screenshots/43-automation-events.png)

*Automatisation, déclencheurs d’événements : règles rapides réagissant aux pulls, pushes, commits et merges*

![Automatisation, hooks Git : liste des hooks et le script d’exemple pre-commit](docs/screenshots/44-git-hooks.png)

*Automatisation, hooks Git : liste des hooks et le script d’exemple pre-commit*

![Automatisation, tâches planifiées : modèles de tâches IA récurrentes comme journaux quotidiens et rapports hebdomadaires](docs/screenshots/45-ai-scheduled-tasks.png)

*Automatisation, tâches planifiées : modèles de tâches IA récurrentes comme journaux quotidiens et rapports hebdomadaires*

![Paramètres, modèles IA : configuration du fournisseur (clé API laissée vide)](docs/screenshots/46-settings.png)

*Paramètres, modèles IA : configuration du fournisseur (clé API laissée vide)*

![Paramètres, sections inférieures : apparence et comportement, identité du dépôt actuel, jetons PR et Issue](docs/screenshots/47-settings-lower.png)

*Paramètres, sections inférieures : apparence et comportement, identité du dépôt actuel, jetons PR et Issue*

![Palette de commandes : rechercher des commandes, des vues et des dépôts](docs/screenshots/48-command-palette.png)

*Palette de commandes : rechercher des commandes, des vues et des dépôts*

![Ouverture rapide de dépôt : accéder à l’un des 6 dépôts ou worktrees de Lumen Books](docs/screenshots/49-quick-open.png)

*Ouverture rapide de dépôt : accéder à l’un des 6 dépôts ou worktrees de Lumen Books*

![Barre latérale en mode liste : dépôts affichés en liste plate](docs/screenshots/50-sidebar-flat.png)

*Barre latérale en mode liste : dépôts affichés en liste plate*

![Barre latérale en mode statut : dépôts groupés par statut avec le nombre de changements](docs/screenshots/51-sidebar-status.png)

*Barre latérale en mode statut : dépôts groupés par statut avec le nombre de changements*

![Barre latérale en mode arborescence : projet et dépôts sous forme d’arborescence](docs/screenshots/52-sidebar-tree.png)

*Barre latérale en mode arborescence : projet et dépôts sous forme d’arborescence*

![Journal des commandes Git : chaque commande git exécutée par GitLoom, avec durée et code de sortie](docs/screenshots/53-git-command-log.png)

*Journal des commandes Git : chaque commande git exécutée par GitLoom, avec durée et code de sortie*

## Fonctionnalités

- Travaillez avec plusieurs dépôts Git locaux : état, validations, branches, différences et flux de travail courants.
- Assistant IA intégré pour expliquer les changements et rédiger des messages (apportez votre propre configuration de modèle).
- Electron + React + TypeScript, développé et empaqueté avec electron-vite.

## Prérequis

- Electron + Vite + React + TypeScript
- Git

## Installation

Les sources sont à la racine du dépôt. Ce dépôt ne contient pas d'installeurs.

```bash
npm install
npm run dev
npm test
npm run build
```
Voir le README de ce répertoire pour le guide complet des fonctions et du développement.

## Pile technique

- Electron + Vite + React + TypeScript
- Git

## Contribution

Les issues et les pull requests sont les bienvenues. Voir [CONTRIBUTING.md](CONTRIBUTING.md). Si [SECURITY.md](SECURITY.md) existe, signalez les problèmes de sécurité en privé selon ce document, et respectez [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) lorsque vous participez.

## Licence

Ce dépôt n'inclut pas de fichier LICENSE ; la licence n'est donc pas spécifiée.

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

