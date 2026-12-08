# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Português** · [Русский](README.ru.md)

Cliente Git de ambiente de trabalho multi-repositório com um assistente de IA incluído

**0.6.14** · Um cliente de ambiente de trabalho Git multiplataforma para vários repositórios (Electron + React + TypeScript) com um assistente de IA embutido.

- Trabalhe com vários repositórios Git locais: estado, commits, ramos, diferenças e fluxos habituais.
- Assistente de IA embutido para explicar alterações e redigir mensagens (traga a sua própria configuração de modelo).
- Electron + React + TypeScript, desenvolvido e empacotado com electron-vite.

- Electron + Vite + React + TypeScript
- Git

O código está na raiz do repositório. Este repositório não inclui instaladores.

```bash
npm install
npm run dev
npm test
npm run build
```
Consulte o README desse diretório para o guia completo de funções e desenvolvimento.

## Capturas de ecrã

![Visão geral do espaço de trabalho de exemplo Lumen Books com vários repositórios (6 repositórios)](docs/screenshots/01-main.png)

*Visão geral do espaço de trabalho de exemplo Lumen Books com vários repositórios (6 repositórios)*

![Visualização do impacto das alterações: antes/depois das alterações da árvore de trabalho em lumen-storefront](docs/screenshots/02-change-impact.png)

*Visualização do impacto das alterações: antes/depois das alterações da árvore de trabalho em lumen-storefront*

![Vista de alterações: diff lado a lado do ficheiro não preparado src/lib/cart.ts, com listas de preparados/não preparados e a caixa de commit](docs/screenshots/03-diff-view.png)

*Vista de alterações: diff lado a lado do ficheiro não preparado src/lib/cart.ts, com listas de preparados/não preparados e a caixa de commit*

![Vista de alterações: um novo ficheiro preparado src/pages/BookDetailPage.tsx mostrado todo como adições](docs/screenshots/04-changes-staged.png)

*Vista de alterações: um novo ficheiro preparado src/pages/BookDetailPage.tsx mostrado todo como adições*

![Vista de alterações, modo de preparação por blocos: preparar linhas ou blocos individuais de src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*Vista de alterações, modo de preparação por blocos: preparar linhas ou blocos individuais de src/lib/cart.ts*

![Histórico: lista de commits de lumen-storefront com os ficheiros e o diff do commit selecionado](docs/screenshots/06-history.png)

*Histórico: lista de commits de lumen-storefront com os ficheiros e o diff do commit selecionado*

![Grafo de commits: linhas de ramos e etiquetas (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*Grafo de commits: linhas de ramos e etiquetas (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![Ramos: ramos locais com estado de upstream/publicação, último commit e avanço/atraso](docs/screenshots/08-branches.png)

*Ramos: ramos locais com estado de upstream/publicação, último commit e avanço/atraso*

![Etiquetas e lançamentos: etiquetas v1.1.0 e v1.2.0 com tipo, commit e ações](docs/screenshots/09-tags.png)

*Etiquetas e lançamentos: etiquetas v1.1.0 e v1.2.0 com tipo, commit e ações*

![Stash: dois stashes, o diff do stash selecionado de src/lib/paging.ts e ações pop/apply/ramo](docs/screenshots/10-stash.png)

*Stash: dois stashes, o diff do stash selecionado de src/lib/paging.ts e ações pop/apply/ramo*

![Worktrees: o worktree principal e o worktree associado em feature/recommendations](docs/screenshots/11-worktrees.png)

*Worktrees: o worktree principal e o worktree associado em feature/recommendations*

![Plano de rebase interativo para HEAD~2 com ações por commit](docs/screenshots/12-rebase.png)

*Plano de rebase interativo para HEAD~2 com ações por commit*

![Bisect: marque um commit bom e um mau para encontrar o commit que introduziu um problema](docs/screenshots/13-bisect.png)

*Bisect: marque um commit bom e um mau para encontrar o commit que introduziu um problema*

![Rastreio de ficheiro: blame linha a linha e histórico do ficheiro src/components/BookCard.tsx](docs/screenshots/14-blame.png)

*Rastreio de ficheiro: blame linha a linha e histórico do ficheiro src/components/BookCard.tsx*

![Comparar ramos: commits e ficheiros alterados entre v1.1.0 e main](docs/screenshots/15-compare-branches.png)

*Comparar ramos: commits e ficheiros alterados entre v1.1.0 e main*

![Regras de ignorados: editar .gitignore / .git/info/exclude e ver porque um caminho é ignorado](docs/screenshots/16-tools-ignore.png)

*Regras de ignorados: editar .gitignore / .git/info/exclude e ver porque um caminho é ignorado*

![Pesquisa de código (pickaxe): commits que adicionaram ou removeram a cadeia cartTotal](docs/screenshots/17-tools-pickaxe-result.png)

*Pesquisa de código (pickaxe): commits que adicionaram ou removeram a cadeia cartTotal*

![Limpar ficheiros não rastreados: pré-visualização dos ficheiros que o git clean removeria (TODO.md)](docs/screenshots/18-tools-clean.png)

*Limpar ficheiros não rastreados: pré-visualização dos ficheiros que o git clean removeria (TODO.md)*

![Configuração do repositório: entradas locais de git config, incluindo o utilizador Lumen Books Dev](docs/screenshots/19-tools-config.png)

*Configuração do repositório: entradas locais de git config, incluindo o utilizador Lumen Books Dev*

![Assinatura de commits: verificar as definições de assinatura GPG / SSH](docs/screenshots/20-tools-signing.png)

*Assinatura de commits: verificar as definições de assinatura GPG / SSH*

![Git LFS: regras de rastreio e lista de ficheiros LFS](docs/screenshots/21-tools-lfs.png)

*Git LFS: regras de rastreio e lista de ficheiros LFS*

![Submódulos: listar, inicializar, atualizar e sincronizar submódulos](docs/screenshots/22-submodules.png)

*Submódulos: listar, inicializar, atualizar e sincronizar submódulos*

![PR e Issue: ver pull requests, merge requests e issues do GitHub / GitLab](docs/screenshots/23-forge.png)

*PR e Issue: ver pull requests, merge requests e issues do GitHub / GitLab*

![Assistente de IA: conversar sobre o repositório atual com perguntas sugeridas](docs/screenshots/24-ai-assistant.png)

*Assistente de IA: conversar sobre o repositório atual com perguntas sugeridas*

![Assistente de IA, ferramentas rápidas: linguagem natural para comando Git, revisão de código, descrição de PR, nomes de ramos](docs/screenshots/25-ai-quick-tools.png)

*Assistente de IA, ferramentas rápidas: linguagem natural para comando Git, revisão de código, descrição de PR, nomes de ramos*

![Alterações entre repositórios: alterações pendentes em lumen-catalog e lumen-storefront com o diff de um ficheiro selecionado](docs/screenshots/26-cross-repo-changes.png)

*Alterações entre repositórios: alterações pendentes em lumen-catalog e lumen-storefront com o diff de um ficheiro selecionado*

![Repositórios e análise: os 6 repositórios descobertos no projeto Lumen Books](docs/screenshots/27-repos-scan.png)

*Repositórios e análise: os 6 repositórios descobertos no projeto Lumen Books*

![Resumo de alterações (árvore de trabalho): resumo global, módulos afetados e ficheiros alterados](docs/screenshots/28-change-summary.png)

*Resumo de alterações (árvore de trabalho): resumo global, módulos afetados e ficheiros alterados*

![Resumo de alterações (último commit): resumo, módulo afetado e ficheiros do último commit](docs/screenshots/29-summary-latest-commit.png)

*Resumo de alterações (último commit): resumo, módulo afetado e ficheiros do último commit*

![Visualização, diagrama de arquitetura: vista de módulos em camadas antes e depois da alteração](docs/screenshots/30-viz-arch.png)

*Visualização, diagrama de arquitetura: vista de módulos em camadas antes e depois da alteração*

![Visualização, mapa de código: árvore de ficheiros com tamanhos, linhas e estado de alterações](docs/screenshots/31-viz-code-map.png)

*Visualização, mapa de código: árvore de ficheiros com tamanhos, linhas e estado de alterações*

![Visualização, percurso de leitura: ordem de leitura numerada dos ficheiros alterados](docs/screenshots/32-viz-reading-tour.png)

*Visualização, percurso de leitura: ordem de leitura numerada dos ficheiros alterados*

![Visualização, dependências de módulos: módulos agrupados por pasta, antes e depois](docs/screenshots/33-viz-module-deps.png)

*Visualização, dependências de módulos: módulos agrupados por pasta, antes e depois*

![Visualização, grafo de chamadas: funções e ficheiros agrupados por módulo, antes e depois](docs/screenshots/34-viz-call-graph.png)

*Visualização, grafo de chamadas: funções e ficheiros agrupados por módulo, antes e depois*

![Visualização, fluxograma: fluxo de controlo da função BookDetailPage](docs/screenshots/35-viz-flowchart.png)

*Visualização, fluxograma: fluxo de controlo da função BookDetailPage*

![Visualização, diagrama de sequência: chamadas entre o chamador, BookDetailPage e a API](docs/screenshots/36-viz-sequence.png)

*Visualização, diagrama de sequência: chamadas entre o chamador, BookDetailPage e a API*

![Arquitetura e conhecimento, arquitetura de módulos: diagrama de módulos de lumen-storefront em HEAD](docs/screenshots/37-knowledge-arch.png)

*Arquitetura e conhecimento, arquitetura de módulos: diagrama de módulos de lumen-storefront em HEAD*

![Arquitetura e conhecimento, camadas C4: contexto do sistema, contentores e componentes](docs/screenshots/38-knowledge-c4.png)

*Arquitetura e conhecimento, camadas C4: contexto do sistema, contentores e componentes*

![Arquitetura e conhecimento, Wiki do projeto: base de conhecimento gerada a partir do código](docs/screenshots/39-knowledge-wiki.png)

*Arquitetura e conhecimento, Wiki do projeto: base de conhecimento gerada a partir do código*

![Arquitetura e conhecimento, grafo de conhecimento: relações entre ficheiros, módulos e símbolos](docs/screenshots/40-knowledge-graph.png)

*Arquitetura e conhecimento, grafo de conhecimento: relações entre ficheiros, módulos e símbolos*

![Arquitetura e conhecimento, hook llmwiki: hook post-commit que mantém docs/llmwiki atualizado](docs/screenshots/41-knowledge-llmwiki.png)

*Arquitetura e conhecimento, hook llmwiki: hook post-commit que mantém docs/llmwiki atualizado*

![Controlo de qualidade: verificação com um clique com pontuação 72 e resultados de lumen-storefront](docs/screenshots/42-quality-check.png)

*Controlo de qualidade: verificação com um clique com pontuação 72 e resultados de lumen-storefront*

![Automatização, gatilhos de eventos: regras rápidas que reagem a pulls, pushes, commits e merges](docs/screenshots/43-automation-events.png)

*Automatização, gatilhos de eventos: regras rápidas que reagem a pulls, pushes, commits e merges*

![Automatização, hooks do Git: lista de hooks e o script de exemplo pre-commit](docs/screenshots/44-git-hooks.png)

*Automatização, hooks do Git: lista de hooks e o script de exemplo pre-commit*

![Automatização, tarefas agendadas: modelos de tarefas de IA recorrentes como registos diários e relatórios semanais](docs/screenshots/45-ai-scheduled-tasks.png)

*Automatização, tarefas agendadas: modelos de tarefas de IA recorrentes como registos diários e relatórios semanais*

![Definições, modelos de IA: configuração do fornecedor (chave de API deixada vazia)](docs/screenshots/46-settings.png)

*Definições, modelos de IA: configuração do fornecedor (chave de API deixada vazia)*

![Definições, secções inferiores: aparência e comportamento, identidade do repositório atual, tokens de PR e Issue](docs/screenshots/47-settings-lower.png)

*Definições, secções inferiores: aparência e comportamento, identidade do repositório atual, tokens de PR e Issue*

![Paleta de comandos: pesquisar comandos, vistas e repositórios](docs/screenshots/48-command-palette.png)

*Paleta de comandos: pesquisar comandos, vistas e repositórios*

![Abertura rápida de repositório: ir para qualquer um dos 6 repositórios ou worktrees de Lumen Books](docs/screenshots/49-quick-open.png)

*Abertura rápida de repositório: ir para qualquer um dos 6 repositórios ou worktrees de Lumen Books*

![Barra lateral em modo lista: repositórios numa lista simples](docs/screenshots/50-sidebar-flat.png)

*Barra lateral em modo lista: repositórios numa lista simples*

![Barra lateral em modo estado: repositórios agrupados por estado com contagem de alterações](docs/screenshots/51-sidebar-status.png)

*Barra lateral em modo estado: repositórios agrupados por estado com contagem de alterações*

![Barra lateral em modo árvore: projeto e repositórios como árvore de pastas](docs/screenshots/52-sidebar-tree.png)

*Barra lateral em modo árvore: projeto e repositórios como árvore de pastas*

![Registo de comandos Git: cada comando git executado pelo GitLoom, com duração e código de saída](docs/screenshots/53-git-command-log.png)

*Registo de comandos Git: cada comando git executado pelo GitLoom, com duração e código de saída*

## Funcionalidades

- Trabalhe com vários repositórios Git locais: estado, submissões, ramos, diferenças e fluxos de trabalho habituais.
- Assistente de IA integrado para explicar alterações e redigir mensagens (traga a sua própria configuração de modelo).
- Electron + React + TypeScript, desenvolvido e empacotado com electron-vite.

## Requisitos

- Electron + Vite + React + TypeScript
- Git

## Instalação

O código está na raiz do repositório. Este repositório não inclui instaladores.

```bash
npm install
npm run dev
npm test
npm run build
```
Ver o README desse diretório para o guia completo de funções e desenvolvimento.

## Stack tecnológica

- Electron + Vite + React + TypeScript
- Git

## Contribuir

Issues e pull requests são bem-vindos. Consulte [CONTRIBUTING.md](CONTRIBUTING.md). Se existir [SECURITY.md](SECURITY.md), reporte problemas de segurança em privado conforme esse ficheiro, e siga [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) ao participar.

## Licença

Este repositório não inclui um ficheiro LICENSE, pelo que a licença não está especificada.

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

