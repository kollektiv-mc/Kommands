# Architecture

How Kommands fits together, and why it is shaped this way.

The schema itself is specified in [`command-schema.md`](command-schema.md); this
document covers the system around it and the reasoning behind the structure.

Two axes are deliberately **not** here, because they are about what happens to a
command after it is generated rather than how it is generated:
[`distribution.md`](distribution.md) covers the web and standalone builds and the
Konnekt boundary, and [`persistence.md`](persistence.md) covers saved commands, links,
and the file that crosses that boundary.

---

## The constraint

More command types will be added, and which ones is undecided. Every structural
decision here follows from that: **adding a command must be a data change, not a
code change.** A design where each command is a hand-written page fails the moment
the command list grows, because the cost of each addition stays constant instead of
falling.

So a command is a **definition** — data describing its arguments, constraints, and
output — interpreted by a generic renderer.

---

## Layers

```
version data  ──►  command definitions  ──►  renderer  ──►  serializer  ──►  output
   traits            (derived|authored)       (editors)      (traits)      command text
   registries                                     │
                                                  └──►  preview module (optional, lazy)
```

| Layer            | Responsibility                                                           |
| ---------------- | ------------------------------------------------------------------------ |
| **Version data** | Which values exist (registries) and how they are written (traits)        |
| **Definitions**  | The shape of each command: nodes, argument types, constraints            |
| **Renderer**     | Walks a definition, renders an editor per argument, holds the value tree |
| **Serializer**   | Turns the value tree into command text, branching on traits              |
| **Preview**      | Optional 3D visualisation, bound to a definition, lazy-loaded            |

The renderer never knows which command it is rendering, and the serializer never
knows which version it is targeting beyond the traits it is handed.

This pipeline used to be the whole system, because its output was a string a user
copied and the app forgot. It no longer is: a **saved command** holds the value tree
between the renderer and the serializer, so the tree becomes a persisted format and
the string becomes a projection of it that can be regenerated. That inversion is the
subject of [`persistence.md`](persistence.md), and it is the reason the value tree now
has compatibility obligations it never had while it lived only in a tab.

---

## Derivation: what can and cannot be generated

Vanilla command _skeletons_ are derived from the Brigadier command tree that
Minecraft itself exports, republished per version by
[misode/mcmeta](https://github.com/misode/mcmeta). For 1.21.1 that tree holds 83 root
children across 1763 nodes, using 51 distinct argument parsers. Five of those children
are aliases, so it describes 78 commands.

**Brigadier describes shape, never semantics.** `/give` reduces to:

```
give → targets (minecraft:entity, {type:players, amount:multiple})
     → item   (minecraft:item_stack)          ← executable
     → count  (brigadier:integer, {min:1})    ← executable
```

Everything that makes a `/give` generator worth building — the entire data-component
system — sits behind the opaque token `minecraft:item_stack`. Likewise the whole
text-component tree is just `minecraft:component`.

This produces the real boundary in the system. It is **not** vanilla versus
WorldEdit; it cuts across both:

|               | Command skeleton           | Argument type editors              |
| ------------- | -------------------------- | ---------------------------------- |
| **Vanilla**   | **Derived** from Brigadier | **Authored**                       |
| **WorldEdit** | **Authored**               | **Authored** — shared with vanilla |

A vanilla command is therefore `derived skeleton + authored type bindings +
authored presentation metadata`. WorldEdit swaps only the first term. Everything
downstream is identical, which is why both use one schema with a `dialect` field
rather than two subsystems behind an interface.

### The derivation step

`scripts/derive-commands.ts`, run by `pnpm gen:commands`:

1. Fetch `<version>-summary/{commands,registries,blocks,sounds}/data.json` from mcmeta,
   pinned by tag. The `sound_event` ids come from `sounds`, the client's `sounds.json`:
   it is what the game completes and plays, and the server registry differs from it by a
   few ids.
2. Walk the tree, emitting schema nodes.
3. Resolve `redirect`, which carries two unrelated meanings told apart by shape: a
   depth-1 childless literal pointing at another root command is an **alias**, while a
   node pointing back at its own command root is **recursion** and closes a `Repeat`.
   Resolving both to `Repeat` would make `/tell` repeat itself.
4. Resolve a childless, non-executable literal into a `Ref` back to the command root.
5. Map each `parser` + `properties` pair to an argument-type key and options, via the
   table in `src/data/authored/parsers.ts`. A parser absent from that table is a hard
   error — the deriver cannot know whether degrading an argument it does not
   understand is safe. `ARGUMENT_REGISTRIES` beside it names the registry for an argument
   the tree leaves unnamed, such as `/playsound`'s sound.
6. Flatten nested single-child sequences, so a chain arrives as one `Sequence` rather
   than one per link.
7. Write `src/data/generated/<version>/`, stamped `provenance: 'derived'`.

**Failure policy:** an unmapped _shallow_ parser (a plain scalar such as an integer
or boolean) is a hard error — those must be generically representable. An unmapped
_deep_ parser binds a `raw_text` fallback editor and records the gap, so a command
degrades to a text field rather than breaking the build.

All of them are emitted, and all of them are reachable: one dynamic route resolves
any definition in the set, so a command needs no route of its own. What a command
still needs is an authored editor for each deep argument it uses, and presentation
metadata. Emitting the full tree costs nothing extra — it is one walk — and it means
adding a command later is an editor decision rather than a data problem.

The count is **78 commands and 5 aliases**, not 83. Eighty-three is the number of
Brigadier root children, and five of those — `tell`, `w`, `tm`, `tp`, `xp` — are
childless literals that `redirect` at another root command. `/tell` _is_ `/msg`, so it
becomes an entry in that definition's `aliases` rather than a definition of its own.

### Generated output is committed

`src/data/generated/**` is committed, not gitignored. The reasoning:

- Version bumps produce **reviewable diffs**. The 31 attribute renames in 1.21.2
  appear in a pull request instead of silently changing behaviour.
- Builds work **offline**; CI needs no network, and an mcmeta outage cannot break
  the build.
- No build-order dependency between data generation and typechecking.

The cost is repository size and the risk of hand-edits. The latter is mitigated by a
DO-NOT-EDIT header on every generated file and a rule in
`.claude/rules/generated-data.md`. JSON has no comments, so that header is a
`$generated` object at the top of each file, carrying the warning, the pinned mcmeta
tag, and the command that regenerates it. The loader checks it, so a file edited into
a different shape fails at load rather than three layers further on.

Files are pretty-printed with sorted keys. Compact JSON would be a third of the size
and one line long, which would give up the reviewable diff that is the whole reason
for committing them.

### The mcmeta quirk

mcmeta's summary format serialises redirect-to-root as a **childless literal**, so a
`run` node appears empty rather than pointing anywhere. The deriver special-cases it.

There are **two** such nodes at 1.21.1, not one: `execute/run` and `return/run`. The
deriver therefore matches on shape — a literal with no children, not executable, no
redirect — rather than on the name `run` or on the command being `/execute`. Matching
on either would have derived `/return` as a dead end.

---

## Why the schema is a tree

`/execute` rules this out as a flat argument list:

- `execute as <targets>` carries `redirect: ["execute"]` — it recurses, so clauses
  chain arbitrarily.
- `run` embeds **another entire command**.

A flat `arguments: []` array cannot express either. The schema is therefore a node
tree with `Sequence`, `Choice`, `Repeat`, and `Ref`. Any schema that survives
`/give` and `/tellraw` but not `/execute` is the wrong schema — `/execute` is the
acceptance case.

WorldEdit adds three further requirements, all visible in `//generate`:
boolean **flags**, a **variadic** tail, and a **mutual-exclusion constraint**
between the `-r`, `-o`, and `-c` origin modes. Only the first is a new node kind:
`variadic` is a field on the existing `ArgumentNode` and the exclusion is a
definition-level constraint outside the tree. All three extend the same schema.

---

## Versioning

Two independent axes — syntax traits and registry contents — specified in
[`minecraft-versions.md`](minecraft-versions.md).

The design requirement is that adding 1.21.5 must be a new definition set plus an
adapter, never a refactor. That holds because **serializers branch on traits, not
version numbers**. Adding 1.21.5 flips two of the three trait flags and adds a
generated registry set; adding 1.21.2 flips **none** — the attribute rename that
version carries is a registry change, not a syntax one. Neither touches serializer
control flow.

If a future version differs in a way no trait captures, the change is to add a
trait and give every existing version an explicit value — still additive.

---

## Where data lives

| Category                                                                       | Source                                               | Loading                        |
| ------------------------------------------------------------------------------ | ---------------------------------------------------- | ------------------------------ |
| Items, entities, enchantments, effects, particles, attributes, potions, sounds | mcmeta → `src/data/generated/<v>/registries.json`    | Lazy, per version              |
| Block states                                                                   | mcmeta → `src/data/generated/<v>/blocks.json`        | Lazy, route-split              |
| Command skeletons                                                              | Derived → `src/data/generated/<v>/commands.json`     | Lazy, per command route        |
| Definition fingerprints                                                        | Derived → `src/data/generated/<v>/fingerprints.json` | Lazy, loaded by the dashboard  |
| Version traits                                                                 | `src/data/versions/<v>.ts`                           | Static                         |
| Selectors, colour codes, item components                                       | `src/data/authored/`                                 | Static                         |
| WorldEdit pattern blocks                                                       | The `block` registry, via `isKnownBlock`             | Lazy, with blocks              |
| WorldEdit expression grammar and built-ins                                     | `src/worldedit/expression/`                          | Static (entry chunk)           |
| WorldEdit CSG vocabulary and its compiler                                      | `src/worldedit/csg/`                                 | Not yet reached by a route     |
| Three.js, the shared stage, and every preview module                           | `src/previews/`, `PreviewStage.tsx`                  | Lazy, per preview binding      |
| Design tokens                                                                  | Generated → `src/styles/tokens.css`                  | Global CSS                     |
| Saved commands                                                                 | `localStorage` (web) or a JSON file (standalone)     | Per backend, chosen at startup |

Nothing in this table is a literal inside a component. `/suite-kit:health` enforces it.

Every row but the last is **read-only, derived, and disposable** — regenerate it and
nothing is lost. Saved commands are the first row that is none of those: they are
user-authored, they outlive the build that wrote them, and one of the two backends is
read by another application. See [`persistence.md`](persistence.md).

Registry files are large — 660 KB for 1.21.1 registries, 260 KB for blocks — so they
are loaded on demand rather than bundled into the entry chunk.

---

## Previews

3D previews are first-class, not bolted on. A definition declares a preview the
same way it declares arguments:

```ts
preview: {
  module: 'worldedit/shape',
  inputs: ['expression', 'pattern', '-h'],
}
```

The contract that keeps this decoupled: **a preview module receives parsed argument
values, never the command string.** It never parses text, and no command definition
needs to know Three.js exists.

A shared `<PreviewCanvas>` owns the panel and its failure states; `<PreviewStage>`
inside it owns the renderer, camera, and lighting. Modules contribute scene content
only, and speak to the panel through a `report` callback — they render inside a
`<Canvas>`, so they have no DOM of their own to put a message in. Modules are
dynamically imported, so Three.js stays out of the main bundle — the abstraction is
eager, the code is lazy, and `pnpm check-bundle` fails if the entry chunk ever contains
the renderer rather than merely if it grows.

Design detail in [`adding-a-preview.md`](adding-a-preview.md).

---

## The editor's tiles and motion

The renderer does not lay a command out as a form. `schema/tiles.ts` flattens the
definition into tiles: an argument, a choice's picker followed by the branch it
picked, a flag set, an `@any` Ref's picker, and a tile that fills a column for a
chain of steps or a bound preview. Each tile takes a whole number of grid rows, which
its argument type declares (`tile`) rather than the layout measuring a form that is
still rendering. `lib/tileLayout.ts` packs them, the same procedure for every
command:

- The column count, one to four, comes from the command's busiest state (every
  choice on its tallest branch), so a choice never widens the sheet.
- Each tile then gets one column for every state the command can be in
  (`planColumns`, over the states `tileStates` walks), so a choice adds and removes
  tiles but never moves one to another column. Assignments are scored by summing,
  over the states, rows plus three per stretched row, with the state the editor
  opens in weighted to keep the layout it would have alone. A column a state leaves
  empty is dropped, and the last tile of a short column stretches, so every column
  ends level.
- A preview takes the height its column gives it and asks for none
  (`.arg-tile-elastic`), since its canvas is sized from its box: counted, it held
  the sheet at the tallest height a neighbour ever gave it.
- A tile whose editor needs the full width (a text component, `wideTile`) takes a
  band below the columns instead of counting toward them.

Motion is automatic rather than written per element. `lib/useMotion.ts` puts
AutoAnimate (`@formkit/auto-animate`, MIT, about 3.6 KB gzip) on a container: every
child it gains fades in, every child it loses fades out, and every child that moves
slides, on durations and the standard curve read from the token layer. The tile
grid uses it, so a tile added later animates with no code of its own. The three run
in order around the sheet's resize (`sequence`): what leaves fades out, what stays
slides while the sheet resizes, and what arrives fades in once the sheet has the room.
Moving to another command does the same with the whole content: a router blocker
fades it out before the route changes, and it fades back in after the resize. A rule in
`styles/index.css` eases the colours and borders of what can be acted on (buttons,
fields, options, tiles), and `.motion-arrive` fades in what appears often, such as an
argument's notes, with no JS behind it. Three pieces cover the rest: `useSheetSize`
glides the sheet to its content's size, `useSlidingMark` slides a list's highlight
between options, and `ui/Swap.tsx` crossfades a line of text when it changes. All of
it stands down under reduced motion.

The tiles animate `transform` and `opacity` only, which the compositor runs without
the main thread: a tile takes its new size at once, and what moves around it slides.
Three exceptions tween a size, each on a box whose change lays out little: the
sheet's width and height, whose content sits in a frame of fixed size so only the
sheet and its header band are laid out per frame (scaling a surface instead let the
header and tiles take their new size before the sheet had it); a sliding mark's width
and height (an empty, absolutely placed element); and `AnimatedHeight`'s `max-height`
on a swapped branch. A choice change drops under a tenth of its frames this way,
measured with the CPU slowed fourfold.

---

## Design tokens

The visual language is the suite's shared one, defined in
`kollektiv/design/tokens.json` and consumed by both products: a dense, dark-first
UI of **square, borderless blocks a small gap apart**, with status colours stored as RGB channel triplets so alpha can be composed in one
token. Konnekt generates its own output from the same source, so neither product
copies the other.

`pnpm gen:tokens` emits `src/styles/tokens.css` from the vendored
`tokens.source.json`; Tailwind's `@theme inline` exposes those custom properties as
semantic utilities. Components reference tokens only — never a literal hex or px
value. Pipeline and conventions in [`design-tokens.md`](design-tokens.md); the
values themselves live in `kollektiv/design/tokens.json`.

---

## Decision record

| Decision                       | Alternative rejected              | Why                                                                                                         |
| ------------------------------ | --------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Commands as data               | A page per command                | Command list is open-ended; per-page cost never falls                                                       |
| Schema as node tree            | Flat argument list                | `/execute` recurses and embeds commands                                                                     |
| One schema + `dialect`         | WorldEdit as sibling subsystem    | `//generate` needed one node kind and two argument types — no second schema                                 |
| Derive skeletons only          | Derive everything                 | Brigadier has no semantics for `item_stack` or `component` — the parts that matter                          |
| Emit every command             | Emit only the three in scope      | Same cost; makes future additions a routing decision                                                        |
| Commit generated data          | Gitignore and generate on install | Reviewable version diffs, offline builds, no network in CI                                                  |
| Traits, not eras               | Era enum                          | Changes do not land together — attributes moved at 1.21.2, enchantments at 1.21.5                           |
| Preview receives values        | Preview parses command text       | Keeps previews independent of serializer and version traits                                                 |
| Two builds, one codebase       | Web only, or desktop only         | A LAN server has no route to a hosted site; a browser tab cannot write a shared file                        |
| Capability interface           | A `isDesktop` flag at call sites  | The difference is a capability, so it belongs behind one — the same argument as traits over version numbers |
| Kommands writes, Konnekt reads | Either side may write             | A single writer makes divergence structurally impossible rather than merely unlikely                        |
| One packer for every layout    | A layout per command              | 79 commands and counting; a rule that is tested once is right for the next command too                      |
| Motion by container            | An animation per element          | A new field animates the day it is written, and nothing is left out because someone forgot                  |
