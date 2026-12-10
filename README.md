# Right Justify

Right-justify, center, and fully justify text to a configurable column in VS Code — by line, selection, or cursor. Works with multiple selections/cursors, handles tabs by visual column (using your editor tab size), leaves empty lines empty, and each command is a single undo step.

## Features

- **Right Justify** — pad on the left so text ends at the target column.
- **Center** — center text within the target column.
- **Full Justify** — spread the words on a line evenly across the column.
- **Remove Justification** — strip the padding again.
- **Multiple selections/cursors** — every selected line (or the line each cursor is on) is justified in one command.
- **Tabs by visual column** — tab stops are computed from `editor.tabSize`, not raw character counts.
- **Single undo step** — one command invocation undoes as one edit.
- **Optional justify-on-Enter** — in plaintext and Markdown files, pressing Enter right-justifies the line you just finished (off by default).

Lines longer than the target column are left unchanged by default (`rightJustify.skipOverlongLines`). Empty (or whitespace-only) lines stay empty.

### Before / after

With `rightJustify.column` set to `20`:

Before:

```text
hello
world
a longer line
```

After **Right Justify**:

```text
               hello
               world
       a longer line
```

After **Full Justify** (column 20) on `one two three`:

```text
one     two    three
```

## Commands

| Command | Title | Default keybinding |
| --- | --- | --- |
| `right-justify.rightJustify` | Right Justify | `Ctrl+Alt+R` / `Cmd+Alt+R` |
| `right-justify.center` | Center | `Ctrl+Alt+C` / `Cmd+Alt+C` |
| `right-justify.fullJustify` | Full Justify | `Ctrl+Alt+F` / `Cmd+Alt+F` |
| `right-justify.removeJustification` | Remove Justification | `Ctrl+Alt+Shift+R` / `Cmd+Alt+Shift+R` |
| `right-justify.rj_document` | Right Justify Document (legacy alias) | — |

Commands appear in the Command Palette and in the editor context menu (right-click). The legacy `right-justify.rj_document` command ID still works, so keybindings bound to it in 0.0.1 keep working.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `rightJustify.column` | `0` (auto) | Column to justify to. `0` means: use the first editor ruler (`editor.rulers`), else `editor.wordWrapColumn`, else `80`. |
| `rightJustify.skipOverlongLines` | `true` | Leave lines longer than the column unchanged. |
| `rightJustify.justifyOnEnter` | `false` | In plaintext/Markdown, right-justify the current line when you press Enter. |

Example `settings.json`:

```json
{
  "rightJustify.column": 80,
  "rightJustify.justifyOnEnter": true
}
```

## Development

```bash
npm ci
npm run lint
npm run build          # type-check + bundle to dist/extension.js (esbuild)
npm run test:unit      # mocha unit tests for the pure justification logic
npm run test:integration  # runs in VS Code via @vscode/test-cli (needs a display; use xvfb-run on Linux CI)
npx vsce package       # build the .vsix
```

CI (`.github/workflows/ci.yml`) runs lint, build, both test suites, and `vsce package` on GitHub-hosted `ubuntu-latest`, uploading the `.vsix` as a workflow artifact.

## License

MIT — see [LICENSE](LICENSE).
