# Design tokens

The visual language is the suite's shared one, defined in
`kollektiv/design/tokens.json`. Its character: **dense, dark-first, square blocks
without borders.** A block is `bg-surface` on `bg-canvas`, `6px` from the next one, and
the gap is what separates them. Konnekt draws its app the same way.

---

## Where the values live

**This file does not list token values.** They live in one place —
`kollektiv/design/tokens.json` — vendored into this repo as `tokens.source.json`
and consumed by both Kommands and Konnekt. Read that file for the current set:
`color`, `type`, `space`, `radius`, `border`, `motion`.

A second copy here would drift the first time a token changed in one place and not
the other, which is exactly the duplication kollektiv exists to remove.

## Pipeline

```
kollektiv/design/tokens.json
   │  scripts/sync-tokens.sh  (run from the kollektiv root)
   ▼
tokens.source.json  ──►  pnpm gen:tokens  ──►  src/styles/tokens.css  ──►  @theme inline
   (vendored, committed)                        (generated, committed)      Tailwind utilities
```

`tokens.source.json` and `src/styles/tokens.css` are both committed — a build must
work from a standalone clone, without a `kollektiv` checkout beside it.
`src/styles/tokens.css` carries a DO-NOT-EDIT header. Tailwind v4's `@theme inline`
maps each custom property to a semantic utility, so `--color-canvas: var(--bg-base)`
yields `bg-canvas`.

Runtime theming works by overriding custom properties on `document.documentElement`,
so theme and accent changes need no rebuild and no re-render.

### What `gen:tokens` must do

1. Read `tokens.source.json` from the repo root.
2. Refuse a `version` it does not understand, rather than guessing at a shape.
3. Emit `src/styles/tokens.css` with a DO-NOT-EDIT header naming the source and the
   regeneration command.

Three details are easy to get wrong, and Konnekt got each of them wrong once:

- **Colours belong in `@theme inline`; scalars do not.** Under `inline`, Tailwind
  substitutes the literal into each utility and never emits the custom property —
  so `rounded-panel` compiles correctly while `var(--radius-panel)` resolves to
  nothing in hand-written CSS. Colours need `inline` so a utility resolves straight
  to the themed property that runtime theming overrides. Everything else belongs in
  a plain `@theme` block.
- **Border widths need `@utility`.** Tailwind v4 has no `--border-width-*`
  namespace, so `border-hairline` has to be declared:
  ```css
  @utility border-hairline {
    border-width: var(--border-hairline);
  }
  ```
- **Do not emit the space scale.** Tailwind's default `--spacing: 0.25rem` already
  yields `p-0.5` = 2px through `p-6` = 24px, identical to the shared scale.
  Re-declaring it adds a second thing to keep in step for no gain. Font weights are
  likewise covered by `font-normal` / `font-medium` / `font-semibold` / `font-black`.

---

## Rule: no literal hex or px in components

`src/components/**` and `src/routes/**` use `var(--token)` or a semantic Tailwind
utility. Never a raw `#hex`, and never an arbitrary pixel value like `text-[10px]`.

`/suite-kit:health` greps for `#[0-9a-f]{3,8}` and `\[[0-9.]+px\]` in those directories
and fails on a hit.

Every value the design needs has a named token — including the awkward ones
(`9px`, `0.5px`, `10px` radius) that would otherwise be inlined. **If a value seems
to be missing, add a token; do not inline it.** The scale names those non-standard
steps precisely because they are the ones that get inlined.

---

## Conventions the values encode

These are the things a bare list of tokens would not tell you.

**Names describe role, never appearance** — `--bg-elevated`, not `--grey-800`.
Theme is switched by `[data-theme]` on the root element.

**Status colours are RGB channel triplets.** Stored as space-separated channels so
alpha composes from a single token rather than needing a second one:

```css
--accent-rgb: 74 222 128;
--accent: rgb(var(--accent-rgb));

/* compose alpha without a second token */
box-shadow: 0 0 20px 4px rgb(var(--accent-rgb) / 0.2);
```

Light mode darkens success, warning, and danger for contrast against a light
canvas; accent is user-configurable.

**This is a dense UI** — the body size is 13px, not 16px. Space is on a 4px grid and
tight by default: `6px` gaps between blocks and `px-2`/`px-3` padding dominate, and anything above
`24px` is rare and usually wrong at this density.

**Only what floats over the page has a shadow.** The editor sheet, dialogs, popovers and
tooltips wear `shadow-overlay` (`src/styles/index.css`), since they have no border and lie
on blocks of nearly their own colour. The token schema has no shadow type, so the value
lives in that utility. Nothing inside the page casts one.

---

## The three faces

`type.family` names Schibsted Grotesk (`--font-sans`) and JetBrains Mono
(`--font-mono`), both under the SIL Open Font License and shipped from their
`@fontsource-variable` packages (`src/styles/index.css`). Excon (`--font-title`) and
Satoshi (`--font-display`) forbid redistributing the files, so **this repo does not ship
them** (kollektiv-mc/Kollektiv#40): their stacks fall through to `--font-sans` on a
machine that does not have them.

Each of the four `--font-*` properties can be overridden per person from the
Settings dialog: `src/lib/fonts.ts` sets the chosen family in front of the token's own
stack on `<html>`, so the rest of the stack still catches a family that is not
installed. The list of installed families comes from the shell's `GET /api/fonts` on
the standalone build, and from the browser's Local Font Access API on the web where
the browser has it. Everywhere else the field takes a typed name.

## Component patterns

| Pattern                      | Shape                                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel / tile                 | `bg-surface`, square, no border, `gap-1.5` to its neighbours                                                                                                |
| Segmented control            | `bg-canvas` strip, sliding `bg-active-surface` mark                                                                                                         |
| Toggle                       | `32×18px` square switch, grey in both states, lighter when on                                                                                               |
| Selected                     | `bg-active-surface`. The accent never marks a choice                                                                                                        |
| Scrollbar                    | `4px`, `--border-subtle` thumb, transparent track                                                                                                           |
| Floating panel               | `bg-floating` + `shadow-overlay`, square, flush to its trigger and clear of the window's edge; fades in on `--duration-fast`, no exit                       |
| Dialog                       | `bg-overlay` + `shadow-overlay` over a dimmed, `inert` page; takes the focus and gives it back (`useDialogFocus`)                                           |
| A step that throws work away | Asks first in a `ConfirmDialog`, focus on Cancel                                                                                                            |
| Repeating rows               | `AddButton` below them, `RemoveButton` at the row's right (`ui/RowButtons`)                                                                                 |
| Panel over the 3D view       | `bg-surface-solid`, since the view is drawn behind it                                                                                                       |
| Option row                   | `bg-hover` when highlighted, a check when chosen                                                                                                            |
| Stepper                      | Number field between `−` and `+` buttons, both out of the tab order                                                                                         |
| Argument row                 | Name and help in a `10rem` column, control beside it; stacked below a `32rem` form; `bg-hover` on hover                                                     |
| Button                       | `h-8`, `bg-hover`, `bg-active-surface` on hover, no border                                                                                                  |
| Primary action               | One per surface: `bg-accent` with `text-canvas`, `h-8`                                                                                                      |
| Text field                   | `bg-canvas` well, no border until it has focus                                                                                                              |
| Text that is cut             | A command or a name in a tile or a row fades with `fade-end`. A label sized by its own text keeps an ellipsis                                               |
| Command output               | Pieces by kind: keywords `text-secondary`, values `text-primary`, defaults muted italic, gaps boxed in a dashed hairline                                    |
| Focus                        | Text fields and whole-tile targets: `ring-hairline`, inside the box. Everything else: `ring-focus`, 1px outside it. Both are outlines in `--text-secondary` |

**No control here is a native `<select>` or `<datalist>`.** Both are drawn by the
platform, which no stylesheet reaches: in the desktop build's WebKitGTK view they open
as a white GTK list over a dark panel, which is why Konnekt replaced its own (its #160).
`src/components/ui/` holds the replacements (`Listbox` for a closed list, `Combobox` for
a field completed from one, `Segmented`, `Switch`, `Stepper`, `MenuButton`), each on the
native element underneath where one fits, so the keyboard and the accessibility tree
come from the browser. `Combobox` is Base UI's Autocomplete instead, and the rest follow
it ([#214](https://github.com/kollektiv-mc/Kommands/issues/214)). `FontSettings` keeps its
datalist on purpose: the Settings dialog is in the entry chunk and a font name is typed
rather than picked.

The scrollbar thumb rests at `--border-subtle` rather than `--border-hover`, which is
Konnekt's correction rather than this repo's choice: at `--border-hover`'s alpha a 4px
bar is the loudest thing in a column, because alpha is not weight — the value that
suits a 1.5px icon stroke is too much spread over a bar.

**`::-webkit-scrollbar` and `scrollbar-width` are an either/or, not a pair.** Chromium
stops applying `::-webkit-scrollbar` to any element whose `scrollbar-width` or
`scrollbar-color` is set to anything but its initial value. Setting both — the obvious
thing to do, for Firefox's benefit — therefore throws the 4px and the thumb colour away
on every Chromium and WebView2 session, silently, leaving the platform's own `thin` bar.
Konnekt measured this and dropped the standard properties outright, which it can afford
because it only ships in a WebView. This app also ships hosted, so instead the standard
properties are gated behind `@supports not selector(::-webkit-scrollbar)`: engines that
have the pseudo-element take the webkit path, engines that do not take the standard one,
and neither cancels the other.

The bar does **not** float over content — Chromium removed `overflow: overlay` in 106
and a styled `::-webkit-scrollbar` is always classic, so there is nothing to float
with. A 4px bar at 6% alpha over a transparent track is most of what "floating" was
after anyway.

Monospace is for generated command text and Minecraft identifiers. Names, counts, dates
and labels are in the body face.

---

## The product skin

Two things about this app's look are **not** in the shared source and must not be:
its accent, and the canvas that accent sits on. Both live in
[`src/lib/theme.ts`](../src/lib/theme.ts), which is the one place in `src/` where a
colour is a value rather than a token reference.

The mechanism is a runtime override of shared token _names_ on
`document.documentElement`. kollektiv's own `design/README.md` names this pattern
and puts it exactly here — it is what Konnekt's `BUILTIN_SKINS` are, and it stays in
the product rather than in the umbrella repo, because it is a product-local look and
not a shared design decision.

| Written at runtime                           | Why it cannot be a token                                                                                                         |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--accent-rgb`                               | Both products read one source. An ember written there turns Konnekt orange too.                                                  |
| `--bg-base`, `--bg-elevated`, `--bg-overlay` | Same reason, one step out: the canvas is what makes the two products distinguishable at a glance.                                |
| `--text-primary` and its three lighter steps | Tinted toward the accent's hue. Pure white on the ember canvas was roughly 18:1 and glared; the tint keeps it near 16:1 on dark. |

### The canvas is derived from the accent

Only saturation and lightness are stored. **Hue is read from the accent**, so
retinting one retints the other and the ground can never drift from the thing it is a
ground for. The dark skin resolves to `#1c1612` / `#2a221c`, which carries white text
at roughly 18:1 and the accent itself at roughly 7.9:1 — both asserted in
`theme.test.ts` rather than eyeballed, because the values are computed and a nudge to
the lightness is a one-character change that could quietly cross a line.

The lift off the shared `#05060a` is the point rather than a side effect: at 3%
lightness every hue is black, so a tint alone would have changed nothing anyone could
see.

The text ramp follows the same rule. The primary is the accent's hue at a low
saturation, and the three lighter steps are that primary at the shared source's own
alphas, so the steps keep the spacing kollektiv gave them. `theme.test.ts` asserts the
primary above 12:1 on both grounds, and secondary above 4.5:1 composited onto a panel,
which is where help text actually sits. Muted is near 3:1 there in the shared ramp as
well as this one, which is why the form uses secondary for anything meant to be read
and keeps muted for marks like the "optional" badge.

`--bg-overlay` is **computed, never chosen** — `0.82 × elevated + 0.18 × base`, which
is the definition this document's own source gives it. Picking a fourth colour by eye
is how that relationship gets lost.

### Two traps this arrangement sets

- **An inline property outranks the stylesheet in _both_ themes.** That is what makes
  the accent override work, and it is a trap for the canvas, because unlike the
  accent, `bg-base` and friends _do_ have `[data-theme='light']` values in the
  generated sheet. Writing a skin once at startup and then flipping `data-theme`
  leaves light mode wearing the dark canvas with the sheet's own values unreachable.
  So `applyTheme()` never sets the attribute without rewriting the skin for it.
- **The Go shell restates `--bg-base` and cannot read it.** `main.go`'s
  `BackgroundColour` paints the window before the webview renders anything, so a
  stale value there is a coloured flash on every launch. `theme.test.ts` reads
  `main.go` and asserts the two agree.

---

## Adding a token

The source is `kollektiv/design/tokens.json`. This repo is a **consumer** and does
not define the set, so a value added here alone never reaches Konnekt.

1. Add it to `kollektiv/design/tokens.json`, named by role, not appearance.
2. Run `./scripts/sync-tokens.sh` from the kollektiv root — refreshes
   `tokens.source.json` in each cloned product.
3. Run `pnpm gen:tokens` here, and commit the regenerated `src/styles/tokens.css`
   alongside the updated `tokens.source.json`.
4. If components should reach it as a utility, map it in `@theme inline`.
5. Regenerate in Konnekt too, so both products move together.

Never edit `src/styles/tokens.css` directly — it is overwritten. Editing
`tokens.source.json` directly is the same mistake one step earlier: the next
`sync-tokens.sh` overwrites it, and Konnekt never sees the value.

See `/suite-kit:design-tokens` for the suite-wide rule this repo inherits.
