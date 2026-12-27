# Verifying the health checklist

How to check the items in [`health-checklist.md`](health-checklist.md) that need a
command or a warning, under the same bold names. Read the entry for the item you are
checking, not the file. An item with no entry here is a **(gate)** or is checked by
reading.

## Clean

**No `any`.** `grep -rnE ':\s*any\b|<any>|as any' src scripts` matches prose in comments
only.

**Motion tokens.** Every match must be a documented one-off, not a near miss of a token.
`lib/flip.ts`'s curves and the home page's `--site-ease` are such one-offs. Also read
the `transition:` and `animation:` lines in `src/styles/*.css`.

```sh
grep -rnE '(duration|delay)-\[[0-9.]+m?s\]|ease-\[' src
grep -rnE '\b(duration|delay)-[0-9]+\b' src
grep -rnE '\.style\.(transition|animation)\s*=|cubic-bezier' src
```

**Docs match the tree.** Read `AGENTS.md`'s command block against `package.json`'s
`scripts`, and its docs table against `ls docs/`.

**No dead code.** For each file the refactor touched, `grep -rn "<exported name>" src`. An
export with no importer outside its own file is dead. `knip` has no config here and
reports the exported types of every module, so read its list, do not count it.

## Correct

**Canonical fixtures.** `/give` in `src/schema/argument-types/item-stack.test.ts`,
`/tellraw` and `/execute` in `serialize.test.ts`. `/tellraw` is asserted apart from the
`custom_name` form, because a component written as an argument is bare and the same one in
a data-component field is a quoted string.

**No serializer branches on a version number.** Two layers, and neither is enough alone:
the `no version-number comparisons` invariant, and an ESLint rule for `.startsWith('1.21')`,
`.includes(…)`, relational operators, an identifier not spelled `version`, and `semver`
imports. Run `pnpm lint` and the runner.

**Registries are pinned by mcmeta tag.** `src/data/versions/` holds one tag per version,
and `scripts/lib/mcmeta.ts` builds every URL from it. `gen:diff` is the hole (backlog).

**The renderer never branches on command id.**
`grep -rnE "id === '|definitionId === '" src/components src/routes` matches tests, panel
ids and animation ids, never a command's.

**Silent wrong answers are tested.** What each test is checked against, so that a rewrite
does not weaken it:

- The evaluator's corpus is **transcribed** from WorldEdit's `ExpressionTest.java` and
  `RealExpressionTest.java`. A case that disagrees with upstream is this implementation
  being wrong. The traps an intuitive implementation falls into are listed in
  [`generate-editor.md`](generate-editor.md) § The expression language is a real language.
- The noise functions are held to values WorldEdit returned
  (`scripts/noise-fixtures/`). They are an exact port: an approximation draws a shape the
  command does not produce.
- The AST printer round-trips that corpus.
- The CSG compiler is compared bit for bit with `reference.ts`, a naive second
  implementation that shares nothing with it, over seeded and named graphs. `simplify.ts`
  is compared before and after. The named graphs are not decoration: dropping the
  coordinate frame from the compiler's memo key passes every seeded graph and fails only
  the one written for it.
- The layer stack's `lower.ts` is compared with `oracle.ts`, which reads a stack straight
  off the editor's rules.
- The pattern grammar is asserted against the rules in `RandomPatternParser`.

## Scalable / future-proof

**Adding a vanilla command touches only data.** `git diff` for the last command added:
`src/data/authored/ui/` and a test. An argument type of its own is allowed
([`architecture.md`](architecture.md) buckets it as authored editor code): `/give` brought
`item_stack` and `//generate` two. `/execute` cost a schema field and a deriver branch,
which was the claim working: it found a gap in the schema.

**A persisted format never breaks a reader.** `storage/local.test.ts` loads an entry of the
wrong shape and a newer format version; `shell/store`'s tests do the same for the shared
file.

**A moved structural fingerprint.** `pnpm gen:fingerprints`. It reads committed data only,
so it has no legitimate skip. Labels, descriptions and aliases do not move one. See
[`persistence.md`](persistence.md) § How values are keyed.

**Every argument type declares a value shape.**
`grep -rn "unknown" src/schema/argument-types/ src/schema/serialize.ts`: an `unknown` in a
persisted position is a declared erasure or a gap.

**The shared file is written atomically.** `go test ./shell/...`: `shell/atomicfile` owns
both rules, `shell/store` pins that a store-only change leaves the shared file alone.

**The web and desktop difference.**
`grep -rnE 'isDesktop|isWails|__WAILS|import\.meta\.env\.\w*DESKTOP' src` matches the
comment in `useSavedCommandsStore.ts` that forbids it.

**Dependencies are current.** `pnpm outdated`, and `pnpm why <pkg>` for a suspected
duplicate.

## Performant

**Registries load on demand.** `pnpm build` puts each version's registries and blocks in a
chunk of its own.

**The expression evaluator.** `pnpm vitest bench src/worldedit/expression`.

**The CSG compiler.** `pnpm vitest bench src/worldedit/csg`. Compiling and evaluating are
benched apart, because one happens once per edit and the other 262,144 times.
`compile.test.ts` ratchets the length: a compiler can also fail by emitting something
enormous that evaluates quickly.
