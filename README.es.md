# GitLoom

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Cliente Git de escritorio multi-repositorio con un asistente de IA integrado

**0.6.14** · Un cliente de escritorio Git multiplataforma para varios repositorios (Electron + React + TypeScript) con un asistente de IA integrado.

- Trabaje con varios repositorios Git locales: estado, confirmaciones, ramas, diferencias y flujos habituales.
- Asistente de IA integrado para explicar cambios y redactar mensajes (traiga su propia configuración de modelo).
- Electron + React + TypeScript, desarrollado y empaquetado con electron-vite.

- Electron + Vite + React + TypeScript
- Git

El código está en la raíz del repositorio. Este repositorio no incluye instaladores.

```bash
npm install
npm run dev
npm test
npm run build
```
Véase el README de ese directorio para la guía completa de funciones y desarrollo.

## Capturas de pantalla

![Resumen del espacio de trabajo de ejemplo Lumen Books con varios repositorios (6 repositorios)](docs/screenshots/01-main.png)

*Resumen del espacio de trabajo de ejemplo Lumen Books con varios repositorios (6 repositorios)*

![Visualización del impacto de los cambios: antes/después de los cambios del árbol de trabajo en lumen-storefront](docs/screenshots/02-change-impact.png)

*Visualización del impacto de los cambios: antes/después de los cambios del árbol de trabajo en lumen-storefront*

![Vista de cambios: diff lado a lado del archivo sin preparar src/lib/cart.ts, con listas de preparados/sin preparar y el cuadro de commit](docs/screenshots/03-diff-view.png)

*Vista de cambios: diff lado a lado del archivo sin preparar src/lib/cart.ts, con listas de preparados/sin preparar y el cuadro de commit*

![Vista de cambios: un archivo nuevo preparado src/pages/BookDetailPage.tsx mostrado todo como adiciones](docs/screenshots/04-changes-staged.png)

*Vista de cambios: un archivo nuevo preparado src/pages/BookDetailPage.tsx mostrado todo como adiciones*

![Vista de cambios, modo de preparación por bloques: preparar líneas o bloques individuales de src/lib/cart.ts](docs/screenshots/05-changes-hunks.png)

*Vista de cambios, modo de preparación por bloques: preparar líneas o bloques individuales de src/lib/cart.ts*

![Historial: lista de commits de lumen-storefront con los archivos y el diff del commit seleccionado](docs/screenshots/06-history.png)

*Historial: lista de commits de lumen-storefront con los archivos y el diff del commit seleccionado*

![Grafo de commits: líneas de ramas y etiquetas (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)](docs/screenshots/07-commit-graph.png)

*Grafo de commits: líneas de ramas y etiquetas (feature/recommendations, feature/dark-mode, feature/gift-cards, v1.1.0, v1.2.0)*

![Ramas: ramas locales con estado de upstream/publicación, último commit y adelanto/retraso](docs/screenshots/08-branches.png)

*Ramas: ramas locales con estado de upstream/publicación, último commit y adelanto/retraso*

![Etiquetas y versiones: etiquetas v1.1.0 y v1.2.0 con tipo, commit y acciones](docs/screenshots/09-tags.png)

*Etiquetas y versiones: etiquetas v1.1.0 y v1.2.0 con tipo, commit y acciones*

![Stash: dos stashes, el diff del stash seleccionado de src/lib/paging.ts y acciones pop/apply/rama](docs/screenshots/10-stash.png)

*Stash: dos stashes, el diff del stash seleccionado de src/lib/paging.ts y acciones pop/apply/rama*

![Worktrees: el worktree principal y el worktree vinculado en feature/recommendations](docs/screenshots/11-worktrees.png)

*Worktrees: el worktree principal y el worktree vinculado en feature/recommendations*

![Plan de rebase interactivo sobre HEAD~2 con acciones por commit](docs/screenshots/12-rebase.png)

*Plan de rebase interactivo sobre HEAD~2 con acciones por commit*

![Bisect: marca un commit bueno y uno malo para encontrar el commit que introdujo un problema](docs/screenshots/13-bisect.png)

*Bisect: marca un commit bueno y uno malo para encontrar el commit que introdujo un problema*

![Rastreo de archivo: blame línea a línea e historial del archivo src/components/BookCard.tsx](docs/screenshots/14-blame.png)

*Rastreo de archivo: blame línea a línea e historial del archivo src/components/BookCard.tsx*

![Comparar ramas: commits y archivos cambiados entre v1.1.0 y main](docs/screenshots/15-compare-branches.png)

*Comparar ramas: commits y archivos cambiados entre v1.1.0 y main*

![Reglas de ignorados: editar .gitignore / .git/info/exclude y ver por qué se ignora una ruta](docs/screenshots/16-tools-ignore.png)

*Reglas de ignorados: editar .gitignore / .git/info/exclude y ver por qué se ignora una ruta*

![Búsqueda de código (pickaxe): commits que añadieron o eliminaron la cadena cartTotal](docs/screenshots/17-tools-pickaxe-result.png)

*Búsqueda de código (pickaxe): commits que añadieron o eliminaron la cadena cartTotal*

![Limpiar archivos sin seguimiento: vista previa de los archivos que eliminaría git clean (TODO.md)](docs/screenshots/18-tools-clean.png)

*Limpiar archivos sin seguimiento: vista previa de los archivos que eliminaría git clean (TODO.md)*

![Configuración del repositorio: entradas locales de git config, incluido el usuario Lumen Books Dev](docs/screenshots/19-tools-config.png)

*Configuración del repositorio: entradas locales de git config, incluido el usuario Lumen Books Dev*

![Firma de commits: comprobar la configuración de firma GPG / SSH](docs/screenshots/20-tools-signing.png)

*Firma de commits: comprobar la configuración de firma GPG / SSH*

![Git LFS: reglas de seguimiento y lista de archivos LFS](docs/screenshots/21-tools-lfs.png)

*Git LFS: reglas de seguimiento y lista de archivos LFS*

![Submódulos: listar, inicializar, actualizar y sincronizar submódulos](docs/screenshots/22-submodules.png)

*Submódulos: listar, inicializar, actualizar y sincronizar submódulos*

![PR e Issue: ver pull requests, merge requests e issues de GitHub / GitLab](docs/screenshots/23-forge.png)

*PR e Issue: ver pull requests, merge requests e issues de GitHub / GitLab*

![Asistente de IA: chat sobre el repositorio actual con preguntas sugeridas](docs/screenshots/24-ai-assistant.png)

*Asistente de IA: chat sobre el repositorio actual con preguntas sugeridas*

![Asistente de IA, herramientas rápidas: lenguaje natural a comando Git, revisión de código, descripción de PR, nombres de ramas](docs/screenshots/25-ai-quick-tools.png)

*Asistente de IA, herramientas rápidas: lenguaje natural a comando Git, revisión de código, descripción de PR, nombres de ramas*

![Cambios entre repositorios: cambios pendientes en lumen-catalog y lumen-storefront con el diff de un archivo seleccionado](docs/screenshots/26-cross-repo-changes.png)

*Cambios entre repositorios: cambios pendientes en lumen-catalog y lumen-storefront con el diff de un archivo seleccionado*

![Repositorios y escaneo: los 6 repositorios descubiertos en el proyecto Lumen Books](docs/screenshots/27-repos-scan.png)

*Repositorios y escaneo: los 6 repositorios descubiertos en el proyecto Lumen Books*

![Resumen de cambios (árbol de trabajo): resumen global, módulos afectados y archivos cambiados](docs/screenshots/28-change-summary.png)

*Resumen de cambios (árbol de trabajo): resumen global, módulos afectados y archivos cambiados*

![Resumen de cambios (último commit): resumen, módulo afectado y archivos del último commit](docs/screenshots/29-summary-latest-commit.png)

*Resumen de cambios (último commit): resumen, módulo afectado y archivos del último commit*

![Visualización, diagrama de arquitectura: vista de módulos por capas antes y después del cambio](docs/screenshots/30-viz-arch.png)

*Visualización, diagrama de arquitectura: vista de módulos por capas antes y después del cambio*

![Visualización, mapa de código: árbol de archivos con tamaños, líneas y estado de cambios](docs/screenshots/31-viz-code-map.png)

*Visualización, mapa de código: árbol de archivos con tamaños, líneas y estado de cambios*

![Visualización, recorrido de lectura: orden de lectura numerado de los archivos cambiados](docs/screenshots/32-viz-reading-tour.png)

*Visualización, recorrido de lectura: orden de lectura numerado de los archivos cambiados*

![Visualización, dependencias de módulos: módulos agrupados por carpeta, antes y después](docs/screenshots/33-viz-module-deps.png)

*Visualización, dependencias de módulos: módulos agrupados por carpeta, antes y después*

![Visualización, grafo de llamadas: funciones y archivos agrupados por módulo, antes y después](docs/screenshots/34-viz-call-graph.png)

*Visualización, grafo de llamadas: funciones y archivos agrupados por módulo, antes y después*

![Visualización, diagrama de flujo: flujo de control de la función BookDetailPage](docs/screenshots/35-viz-flowchart.png)

*Visualización, diagrama de flujo: flujo de control de la función BookDetailPage*

![Visualización, diagrama de secuencia: llamadas entre el llamador, BookDetailPage y la API](docs/screenshots/36-viz-sequence.png)

*Visualización, diagrama de secuencia: llamadas entre el llamador, BookDetailPage y la API*

![Arquitectura y conocimiento, arquitectura de módulos: diagrama de módulos de lumen-storefront en HEAD](docs/screenshots/37-knowledge-arch.png)

*Arquitectura y conocimiento, arquitectura de módulos: diagrama de módulos de lumen-storefront en HEAD*

![Arquitectura y conocimiento, capas C4: contexto del sistema, contenedores y componentes](docs/screenshots/38-knowledge-c4.png)

*Arquitectura y conocimiento, capas C4: contexto del sistema, contenedores y componentes*

![Arquitectura y conocimiento, Wiki del proyecto: base de conocimiento generada desde el código](docs/screenshots/39-knowledge-wiki.png)

*Arquitectura y conocimiento, Wiki del proyecto: base de conocimiento generada desde el código*

![Arquitectura y conocimiento, grafo de conocimiento: relaciones entre archivos, módulos y símbolos](docs/screenshots/40-knowledge-graph.png)

*Arquitectura y conocimiento, grafo de conocimiento: relaciones entre archivos, módulos y símbolos*

![Arquitectura y conocimiento, hook llmwiki: hook post-commit que mantiene docs/llmwiki al día](docs/screenshots/41-knowledge-llmwiki.png)

*Arquitectura y conocimiento, hook llmwiki: hook post-commit que mantiene docs/llmwiki al día*

![Control de calidad: comprobación con un clic con puntuación 72 y hallazgos de lumen-storefront](docs/screenshots/42-quality-check.png)

*Control de calidad: comprobación con un clic con puntuación 72 y hallazgos de lumen-storefront*

![Automatización, disparadores de eventos: reglas rápidas que reaccionan a pulls, pushes, commits y merges](docs/screenshots/43-automation-events.png)

*Automatización, disparadores de eventos: reglas rápidas que reaccionan a pulls, pushes, commits y merges*

![Automatización, hooks de Git: lista de hooks y el script de ejemplo pre-commit](docs/screenshots/44-git-hooks.png)

*Automatización, hooks de Git: lista de hooks y el script de ejemplo pre-commit*

![Automatización, tareas programadas: plantillas de tareas de IA recurrentes como registros diarios e informes semanales](docs/screenshots/45-ai-scheduled-tasks.png)

*Automatización, tareas programadas: plantillas de tareas de IA recurrentes como registros diarios e informes semanales*

![Ajustes, modelos de IA: configuración del proveedor (clave API vacía)](docs/screenshots/46-settings.png)

*Ajustes, modelos de IA: configuración del proveedor (clave API vacía)*

![Ajustes, secciones inferiores: apariencia y comportamiento, identidad del repositorio actual, tokens de PR e Issue](docs/screenshots/47-settings-lower.png)

*Ajustes, secciones inferiores: apariencia y comportamiento, identidad del repositorio actual, tokens de PR e Issue*

![Paleta de comandos: buscar comandos, vistas y repositorios](docs/screenshots/48-command-palette.png)

*Paleta de comandos: buscar comandos, vistas y repositorios*

![Apertura rápida de repositorio: ir a cualquiera de los 6 repositorios o worktrees de Lumen Books](docs/screenshots/49-quick-open.png)

*Apertura rápida de repositorio: ir a cualquiera de los 6 repositorios o worktrees de Lumen Books*

![Barra lateral en modo lista: repositorios como lista plana](docs/screenshots/50-sidebar-flat.png)

*Barra lateral en modo lista: repositorios como lista plana*

![Barra lateral en modo estado: repositorios agrupados por estado con número de cambios](docs/screenshots/51-sidebar-status.png)

*Barra lateral en modo estado: repositorios agrupados por estado con número de cambios*

![Barra lateral en modo árbol: proyecto y repositorios como árbol de carpetas](docs/screenshots/52-sidebar-tree.png)

*Barra lateral en modo árbol: proyecto y repositorios como árbol de carpetas*

![Registro de comandos Git: cada comando git ejecutado por GitLoom, con duración y código de salida](docs/screenshots/53-git-command-log.png)

*Registro de comandos Git: cada comando git ejecutado por GitLoom, con duración y código de salida*

## Funciones

- Trabaje con varios repositorios Git locales: estado, confirmaciones, ramas, diferencias y flujos de trabajo habituales.
- Asistente de IA integrado para explicar cambios y redactar mensajes (use su propia configuración de modelo).
- Electron + React + TypeScript, desarrollado y empaquetado con electron-vite.

## Requisitos

- Electron + Vite + React + TypeScript
- Git

## Instalación

El código está en la raíz del repositorio. Este repositorio no incluye instaladores.

```bash
npm install
npm run dev
npm test
npm run build
```
Véase el README de ese directorio para la guía completa de funciones y desarrollo.

## Stack tecnológico

- Electron + Vite + React + TypeScript
- Git

## Contribuir

Se aceptan incidencias y solicitudes de incorporación. Consulte [CONTRIBUTING.md](CONTRIBUTING.md). Si existe [SECURITY.md](SECURITY.md), informe los problemas de seguridad en privado según ese documento, y siga [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) al participar.

## Licencia

Este repositorio no incluye un archivo LICENSE, por lo que la licencia no está especificada.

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

