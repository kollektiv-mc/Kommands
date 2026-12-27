# Health backlog

Open gaps against [`health-checklist.md`](health-checklist.md). An entry is a few lines:
what is wrong, what stands in the way, the issue. When it closes, delete it. If the
reasoning would otherwise have to be found again, put it in the doc or the code comment
that owns the subject.

Checked against the tree on 2026-12-27.

## P2

- **The aislop gate holds 97, not the suite's 100.** `npx --yes aislop@0.16.0 scan` lists
  what is left. Each finding is a judgement: fix it, or give it a directive with a reason.
  Raise `failBelow` in `.aislop/config.yml` as they close; the override goes at 100.
- **Dragging is the only way to reorder saved tiles or file a command under a group.** A
  "Move to group" menu on the row and arrow keys on a focused tile would close both.
- **Dialogs, menus and lists are hand-written,** against `.claude/rules/widgets.md`:
  `SettingsDialog`, `ConfirmDialog`, `TemplatesDialog`, `CommandOverlay` and the pickers in
  `ui/` other than `Combobox`. A native `<dialog>` draws in the top layer, over the
  popovers portalled to the root, so moving to it means moving both.
  [#214](https://github.com/kollektiv-mc/Kommands/issues/214)
- **Quiet text is below WCAG AA contrast** (4.5:1). `--text-muted` measures 3.5:1 on dark
  and 3.1:1 on light; the light theme's status colours 2.8 to 3.3:1. The values are
  kollektiv's ([Kollektiv#78](https://github.com/kollektiv-mc/Kollektiv/issues/78)). Until
  then sentences and empty states use `text-secondary`, and muted is for labels, counts and
  dates.
- **The version-comparison guard cannot see a named constant,** as in
  `version === DEFAULT_VERSION_ID`. Resolving it needs a type-aware lint rule
  (`typescript-eslint` with `projectService`), which slows the lint run.
  [#16](https://github.com/kollektiv-mc/Kommands/issues/16)
- **`attribute_modifiers` hard-codes the 1.21.1 wrapper.** From 1.21.5 it is a bare array,
  and no trait describes that, so adding 1.21.5 is a serializer change until the trait
  matrix gains a flag. [#26](https://github.com/kollektiv-mc/Kommands/issues/26)
- **`gen:diff` can pin to a branch.** It passes an unknown argument through as a ref, and
  `fetchSummary` caches it for good. Nothing shipped is wrong. The guard belongs in
  `fetchSummary`, which owns the cache.
  [#31](https://github.com/kollektiv-mc/Kommands/issues/31)
- **The preview cannot draw the three origin modes** (`-r`, `-o`, `-c`). They resolve
  against a selection in a world the browser has never seen, so it draws the default origin
  and says so. They move the shape without changing it.
- **Argument types have no declared value shape,** apart from those written down in
  [`persistence.md`](persistence.md) § Value shapes.

## P3

- **The disabled link control has no route to the desktop build,** only the reason. The
  download page exists now, so the control can point at it.
- **The shape editor has no token for the z axis, the modifier and reference rows, or the
  to-scale player,** so they draw in `text-secondary`, `text-muted` and neutral tones. The
  fix is role tokens in kollektiv's `design/tokens.json`, never a literal here.
- **The scrollbar and the editor's motion are unseen in the desktop engines.** Headless
  Chromium reserves no scrollbar gutter, and the motion was profiled there only. Look at a
  snapshot build on WebKitGTK, WebView2 and WKWebView.
- **The hover sentences have no keyboard path.** A title or a piece of the command takes no
  focus. A field's sentence is already its accessible description.
- **A Choice inside a step is labelled "Action" whatever it picks,** so `/execute store`
  shows two rows with that name. `UiMetadata` needs a selector-keyed `choices` beside
  `arguments`, with the same invariant that every key names a node.
- **The status line calls `/execute` with no `run` ready to paste,** though the game rejects
  a chain of `as @a` alone. The rule belongs in the definition's `constraints`; the status
  line must not learn which command it shows.
- **The splash mark's size is a deliberate one-off that no check covers:** `.splash-mark` is
  in `src/styles/`, outside the `no literal hex or px in components` paths.
