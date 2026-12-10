# Change Log

All notable changes to the "right-justify" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [0.2.0] - Unreleased

### Added

- Center and Full Justify commands, plus Remove Justification.
- Multiple-selection/multiple-cursor support: justify every selected line, or the line each cursor is on.
- Configurable column (`rightJustify.column`), defaulting to the first editor ruler, then `editor.wordWrapColumn`, else 80.
- `rightJustify.skipOverlongLines` (default `true`): lines longer than the column are left alone.
- Tabs handled by visual column using the editor tab size; empty lines stay empty; each command is a single undo step.
- Optional justify-on-Enter for plaintext and Markdown (`rightJustify.justifyOnEnter`, off by default).
- Commands in the Command Palette and editor context menu, with default keybindings (`Ctrl+Alt+R/C/F`, `Ctrl+Alt+Shift+R`).
- Unit tests for the pure justification logic and VS Code integration tests.
- GitHub Actions CI on `ubuntu-latest` that lints, builds, tests, packages with `vsce`, and uploads the `.vsix` artifact.
- MIT LICENSE.

### Changed

- Modernized tooling: current `@types/vscode` (engines `^1.85.0`), TypeScript 5.x, ESLint flat config with `typescript-eslint` (replacing `.eslintrc.json`), esbuild bundling, `@vscode/test-cli`/`@vscode/test-electron` tests, `@vscode/vsce` packaging. Removed `vsc-extension-quickstart.md`.
- The `right-justify.rj_document` command now behaves like the new Right Justify command (line/selection aware) and is kept as a legacy alias so existing keybindings keep working.

## [0.0.1]

- Initial release: Right Justify Document command.
