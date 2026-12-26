# Health checklist

An evergreen yardstick for measuring project health across four pillars:
**Clean, Correct, Scalable/Future-proof, Performant.** Run it before each roadmap
phase closes (Now → Next), or roughly monthly.

**How to use this doc:** compare the current codebase against the items below. Do
**not** edit this list to match whatever the code currently does — it is the target,
not a snapshot. When a gap is found, track it under `Open backlog` (or as a GitHub
issue), fix it, then re-run. This file should look almost the same every time it is
opened; only `Open backlog` should churn.

Most boxes are unticked because the code they describe does not exist yet. That is
the point of writing the checklist alongside the scaffold rather than after the
codebase: the items are what each piece has to satisfy on arrival, so they are read
before the code is written rather than as an audit afterwards.

See [`architecture.md`](architecture.md) for how the system fits together and
[`roadmap.md`](roadmap.md) for scope. This doc duplicates neither — it is the quality
gate that sits alongside them.

---

## The mechanical layer

Every check below that a machine can run is declared in
[`.claude/suite.json`](../.claude/suite.json) and run together by `/suite-kit:health`,
which reports them as a table:

```bash
pnpm lint                        # eslint src scripts
pnpm typecheck                   # tsc --noEmit
pnpm test                        # vitest run
pnpm test:coverage               # src/ line-coverage floor, threshold in vite.config.ts
pnpm format:check                # prettier --check .
pnpm build && pnpm check-bundle  # entry-chunk gzip budget
go vet ./shell/... ./scripts/gen-appicon ./scripts/coverage-floor
go test ./shell/...
go run ./scripts/coverage-floor  # shell/ statement-coverage floor, threshold in the script
python3 .github/scripts/release-notes_test.py  # release-notes classifier, from the AllesSandro template
python3 .github/scripts/release-tag_test.py    # the release tag ladder
python3 .github/scripts/version-precedence_test.py  # semver ordering, and rpm's agreement with it
npx --yes aislop@0.16.0 ci       # AI-slop gate, policy in .aislop/base.yml, ratchet in .aislop/config.yml
```

Both coverage floors are ratchets: a few points under the measurement that set
them (89.1% of lines on 770 tests, 86.0% of statements over `shell/`, both
2026-09-11), raised as coverage rises, never lowered to make a build pass.

Plus three `invariants` — greps that must find nothing — and three `generated`
entries: `pnpm gen:commands` and `pnpm gen:fingerprints`, each followed by a
clean-diff check on `src/data/generated`, and `pnpm gen:tokens` followed by the same
check on `src/styles/tokens.css`. A non-empty diff means the generated file was
hand-edited (the next run reverts it) or its input — the pinned mcmeta tag, an edited
definition, or `tokens.source.json` — was refreshed without regenerating. Only
`gen:commands` declares `requiresNetwork`, and only for a cold `.cache/mcmeta`; the
fingerprint index is derived from data already in the tree, so it has no skip at all.
The `gen:fingerprints` diff is the one to read rather than regenerate past — see the
release gate under § 3.

The Go checks in that list are the second toolchain's, and they are there for the
reason the skip-is-not-a-pass rule below exists: a manifest covering only the
frontend would have reported green while covering half the product. What is
deliberately _not_ declared is the full shell compile, which needs the built
frontend and system webkit headers and would report skip nearly everywhere. It
runs as explicit steps in CI's `shell` job instead, alongside the `-ldflags`
probe that proves the release stamp reaches the binary. See
[`distribution.md`](distribution.md) § Releases.

Where the plugin is not installed — CI, a cloud container, an unattended agent —
[`.claude/suite-check.py`](../.claude/suite-check.py) reads the same manifest and runs
the same three sections. `--json` for one record per check, `--require-runnable` to
turn a skip into a failure. CI runs it with that flag on every push.

**A skip is never a pass.** The runner says so on every run, and it is the whole
reason the file exists: for most of this repo's life all nine declared checks reported
`skip`, which is indistinguishable from green unless something states it out loud.

Read an invariant's `diagnosis` before judging a match, and when a match is
legitimate, **encode it** — add to that entry's `exclude` or sharpen its `grep`. A
decision made once in a session is invisible to CI and to the next session.

---

## 1. Clean

- [x] `pnpm lint` runs against a real ESLint config and passes with zero warnings.
- [x] `pnpm typecheck` has zero errors.
- [x] Formatting is Prettier-enforced, not manual, and the **whole tree** is clean —
      `pnpm format:check` covers docs and config, not just `src/`. Non-default
      settings are in [`AGENTS.md`](../AGENTS.md) § Conventions.
- [ ] No `any` anywhere — use `unknown` and narrow. Every exception carries a
      comment saying which upstream type is wrong.
      Verify: `grep -rnE ':\s*any\b|<any>|as any' src scripts` — expect no matches.
- [x] No literal hex or px in `src/components/**` or `src/routes/**`. Enforced by the
      `no literal hex or px in components` invariant.
- [x] No inline `style={{}}` beyond genuinely computed values (transforms, animation
      delays). Enforced as an ESLint error across `src/**`, with no per-directory
      allowlist, so a new file is covered the moment it exists. Justified exceptions
      carry a documented `eslint-disable-next-line`.
- [ ] New transition durations and easing curves reuse an existing
      `--duration-*`/`--ease-*` token. The token layer is **generated**, so the gate
      is "reuse a token", never "edit one" — a new value is an upstream
      `kollektiv/design/tokens.json` edit followed by `pnpm gen:tokens`. This is not
      "all motion must look identical": a snappy hover and a panel slide legitimately
      differ. The goal is a shared vocabulary for the common cases.
      Verify: `grep -rnE '(duration|delay)-\[[0-9.]+m?s\]|ease-\[' src` — every match
      must be a documented one-off, not a near-miss of an existing token.
- [x] Generated output is never hand-edited. `src/styles/tokens.css` carries a
      DO-NOT-EDIT header, and both it and `src/data/generated/**` carry a clean-diff
      check — one `generated` entry each in `.claude/suite.json`, so a hand edit fails
      the gate rather than surviving until the next regeneration reverts it.
      See [`.claude/rules/generated-data.md`](../.claude/rules/generated-data.md).
- [x] No committed build artifacts — `.gitignore` covers `dist/`, `node_modules/`,
      and caches, and deliberately does **not** cover `src/data/generated/`,
      `tokens.source.json`, or `src/styles/tokens.css`.
- [ ] The docs still describe the real tree. Each fact lives in exactly one file
      ([`AGENTS.md`](../AGENTS.md)); a fact stated twice is a fact that will drift.
      Verify: read AGENTS.md's command block against `package.json`'s `scripts`, and
      its docs table against `ls docs/`.
- [ ] No dead code left after a refactor — unused exports, orphaned files.
      Verify: for each file the last refactor touched, `grep -rn "<exported name>" src`;
      an export with no importer outside its own file is dead.

## 2. Correct

This pillar replaces Konnekt's _Stable_. Kommands has no processes to supervise and
no sockets to time out; it emits text. Its failure mode is **a command that looks
right and silently does nothing in game** — so correctness of emitted syntax is what
belongs here.

- [x] Every canonical fixture in [`minecraft-versions.md`](minecraft-versions.md)
      § Canonical 1.21.1 output generates **byte-exact**. All four `/give` fixtures are
      asserted in `src/schema/argument-types/item-stack.test.ts`, against the _derived_
      skeleton rather than a transcription of it, so a deriver change that reshapes
      `/give` fails there too. All three `/tellraw` fixtures are asserted in
      `serialize.test.ts`, and separately from the `custom_name` form, because a
      component written as an argument is bare and the same component written into a
      data-component field is a quoted string. `/execute`'s is asserted there too,
      against the derived skeletons of both `/execute` and `/particle`, so the embedded
      command is the real one rather than a stand-in — and it is the fixture that found
      the optional-clause gap, because until `ChoiceNode` could say "or none" it
      generated two tokens too many. All eight now assert. These are regression
      fixtures: a serializer change that breaks one is wrong, not the fixture.
      Verify: `pnpm test` — each must be an assertion, not a comment.
- [x] Every fixture has been checked against a **primary source** —
      [minecraft.wiki](https://minecraft.wiki) or the pinned mcmeta data — not against
      training data or a third-party tutorial. 1.21.1 sits between two breaking
      changes and is easy to get wrong in both directions; third-party examples
      routinely mix eras. Use `/suite-kit:mc-syntax`.
- [x] No game value appears as a literal outside `src/data/`. Enforced by the
      `no hardcoded game values` invariant. Item IDs, entities, enchantments,
      effects, particles and attributes are versioned data — an item that exists in
      1.21.1 may not exist in another version.
- [x] No serializer branches on a version number, **in any form**. Two layers:
      the `no version-number comparisons` invariant catches
      `version === '1.21.1'`, and an ESLint rule catches the shapes a regex
      structurally cannot see — `.startsWith('1.21')`, `.includes(…)`, relational
      operators, an identifier not spelled `version`, and any `semver` import.
      One shape is still uncovered; see `Open backlog`.
      Verify: `pnpm lint` and the invariant, together. Neither alone is sufficient.
- [x] Version definitions declare **every** trait explicitly — no inheritance, no
      defaults, no partials. A missing trait must be a type error, not a silent
      fallback to another version's behaviour.
- [ ] Registries are pinned per version by mcmeta **tag**, never by branch, and
      never merged across versions. Entries are removed as well as added — 31 of 31
      attributes were renamed at 1.21.2 — so a shared "latest" registry would offer
      values that do not exist in the target version.
      Verify: `grep -rn "mcmeta" scripts` — every URL must carry a version tag.
- [x] Validation **warns, never blocks**. Output always renders; the user decides.
      A validator that throws, or a diagnostic that gates the output panel, is the
      failure.
- [x] The renderer never branches on command id. If a command appears to need custom
      component logic, the schema is missing something — extend the schema, not the
      renderer.
      Verify: `grep -rnE "id === '|definitionId === '" src/components src/routes` —
      expect no matches.
- [x] A `Ref` never resolves to its own definition without passing through a
      `Repeat`. Otherwise rendering does not terminate.
- [x] Tests exist and pass for the paths where a silent wrong answer is possible:
      each serializer, the trait branches, the deriver's parser mapping, and the
      WorldEdit expression evaluator's golden fixtures. All three trait branches have
      a branch site and a test, the parser table and the SNBT writer are covered, the
      text-component grammar is asserted in both of its forms, the deriver is asserted
      through its committed artefact, the path model has its own suite, and the
      WorldEdit pattern grammar is asserted against the rules read out of
      `RandomPatternParser`. The evaluator was the last of them, and the one where a
      silent wrong answer was likely rather than merely possible, so its corpus is
      **transcribed** from `ExpressionTest.java` and `RealExpressionTest.java` rather
      than paraphrased: a case that disagrees with upstream is this implementation
      being wrong, not the case. The four traps are why that distinction earns its
      keep — `^` is power rather than xor, postfix `!` is factorial, `&&`/`||` return
      an operand rather than a boolean, `~=` compares by ULPs — each one something an
      implementation written from intuition gets wrong while passing everything else.
      The CSG compiler and the AST printer are the two since, and both are checked
      against something rather than against expectations. The printer round-trips the
      whole of that same corpus, so cases written to specify the language also specify
      it. The compiler is checked against `reference.ts`, a second and deliberately
      naive implementation that shares nothing with it — 200 seeded graphs and 17 named
      ones (one per modifier and one for the affine node among them), bit-exact at 265
      points each, because the reference mirrors the emitted
      arithmetic operator for operator rather than comparing within a tolerance that
      would hide a boundary error. `simplify.ts` is checked the same way, before and
      after, which is the only thing that catches a rewrite rule that is quietly wrong.
      The named graphs are not decoration: dropping the coordinate frame from the
      compiler's memo key — the exact bug its sharing design is about — leaves all 200
      generated graphs passing, and only the fixture written for it fails.
      The shape editor's layer stack is held to the same standard one level up:
      `src/worldedit/stack/lower.ts` is checked against `oracle.ts`, which reads a stack
      straight off the editor's rules, on 300 generated stacks. Composing Euler turns in
      the wrong order, or putting a modifier's pivot on the wrong side, fails it.
      Verify: `pnpm test`.

## 3. Scalable / future-proof

- [x] Adding a vanilla command touches **only** data, presentation metadata, and a
      route — never the renderer, never a new page component. This is the design's
      load-bearing claim; if it starts requiring code changes, surface it rather than
      absorbing the cost. There is now one dynamic route for all 78, so a command
      needs no route entry of its own: `src/data/authored/ui/<command>.ts` and a test
      are the whole diff. `/give` itself is not the evidence — it brought the
      `item_stack` argument type with it, which
      [`architecture.md`](architecture.md) buckets as authored editor code by design.
      `/execute` did **not** hold to this and was not expected to: it cost a schema
      field (`ChoiceNode.optional`), a deriver branch, and the Ref rendering #9 had
      deferred. That is the claim behaving correctly rather than failing — `/execute`
      is in the acceptance set precisely because it stresses the schema, and what it
      found was a gap in the schema rather than a command needing special-casing.
      `//generate` is the closest thing to a clean test so far, and came nearer to
      holding: no new node kind, no second schema, no renderer change — a definition,
      two argument types, and one merge. Two argument types is more than the claim
      allows, but [`architecture.md`](architecture.md) buckets authored editors that
      way by design, the same allowance `/give` took for `item_stack`. The renderer
      still branches on node kind alone.
      Verify: `git diff` for the last command added — expect
      `src/data/authored/ui/` and a test. Nothing else.
- [ ] A persisted format never breaks a reader it cannot see. Saved commands, links
      and the shared file all outlive the build that wrote them, and the shared file is
      read by **another repository on another release cycle**, so a schema change here
      cannot be fixed in the same commit. Every one carries a version marker, and a
      reader skips an entry it does not understand rather than rejecting the whole
      file. Nothing in `src/` had this obligation before saved commands existed.
      Verify: load a fixture containing an unknown entry shape — expect it to load
      minus that entry. See [`persistence.md`](persistence.md).
      [#42](https://github.com/kollektiv-mc/Kommands/issues/42), [#45](https://github.com/kollektiv-mc/Kommands/issues/45)
- [x] A change that moves a definition's **structural fingerprint** for an
      already-shipped version ships with a migration or an explicitly accepted loss —
      never unnoticed. This is the release gate that makes storing raw paths safe:
      paths are positional in a structure `pnpm gen:commands` regenerates, so a deriver
      change or an edited authored definition silently invalidates every saved command
      for that definition. mcmeta being pinned by immutable tag is what keeps this rare;
      it is not what makes it safe.
      **Mechanised rather than remembered.** The fingerprints are committed to
      `src/data/generated/<v>/fingerprints.json` by `pnpm gen:fingerprints`, with its
      own `generated` entry in `.claude/suite.json` — so a fingerprint that moves
      cannot merge without the diff appearing in the pull request, and CI fails if the
      index was not regenerated. It reads only committed data, so unlike
      `gen:commands` it has no legitimate skip. The judgement the gate asks for is
      still a human's; what changed is that nobody has to remember to look.
      `fingerprints.test.ts` holds the index to `fingerprintOf` over every definition,
      with both negative controls — a reordered Choice moves it, a relabel does not —
      so the index cannot quietly become a constant.
      Verify: `pnpm gen:fingerprints` and `pnpm test`. A non-empty diff is a finding,
      not a detail. See [`persistence.md`](persistence.md) § How values are keyed.
      [#42](https://github.com/kollektiv-mc/Kommands/issues/42)
- [ ] Every argument type declares a versioned **value shape** — what it stores, not
      what it emits. `CommandValue.args` is `Record<Path, unknown>` and
      `ItemStackValue.components` is `Record<string, unknown>`, so today no type has
      one, and `unknown` hides that this is now a persisted surface. Data components
      are what 1.21.5 restructures, so a saved `/give` is the first thing a version
      bump meets.
      Verify: `grep -rn "unknown" src/schema/argument-types/ src/schema/serialize.ts` —
      every remaining `unknown` in a persisted position must be a declared, documented
      erasure rather than an undecided shape.
- [x] A saved command's `id` is stable and never reused. It is generated once at save
      time and survives rename, re-save and reorder; a deleted command's id is retired
      permanently. A changed id breaks every Konnekt link pointing at it silently, and
      a **reused** one turns a deleted command into a replacement for a working button
      on someone's dashboard. Asserted in `saved.test.ts`: revise and rename both keep
      the id, and delete-then-create takes a fresh one.
      Verify: `pnpm test` — rename/reorder/re-save assert an unchanged id, and
      delete-then-create asserts a fresh one.
- [x] A saved command round-trips. Save a value tree, reload it, resume editing, and
      serialize to **byte-identical** command text; the same for encode → decode →
      serialize on a link. This is the one assertion that holds the whole chain to the
      only thing a user observes. Asserted in `useSavedCommandsStore.test.ts` against
      `/execute` with two clauses — a Repeat, a Choice selection and two arguments, so
      the tree exercises the path grammar rather than a flat argument list. The link
      half is unwritten because links are: it lands with
      [#43](https://github.com/kollektiv-mc/Kommands/issues/43).
      Verify: `pnpm test`.
- [x] The shared file is written atomically — temp file in the same directory, renamed
      over the target — and a rewrite that changes nothing does not move the mtime.
      Konnekt polls `os.Stat`, so a partial write **will** be caught eventually, and a
      spurious mtime bump makes every poll interval a re-read on the other side.
      `shell/atomicfile` owns both rules for every file the shell persists, and
      `shell/store`'s tests pin the harder consequence: a store-only change rewrites
      `store.json` and leaves the shared file's mtime alone.
      Verify: `go test ./shell/...`.
      [#45](https://github.com/kollektiv-mc/Kommands/issues/45)
- [ ] Adding a Minecraft version touches only version data and generated files.
      Adding 1.21.5 flips two of the three trait flags; 1.21.2 flips none. Neither
      touches serializer control flow.
- [x] Routes are assembled from definitions rather than generated per command. A file
      per command reintroduces exactly the per-command cost
      [`architecture.md`](architecture.md) § The constraint rules out.
- [x] Three.js and every preview module are lazily imported and stay out of the entry
      chunk. The abstraction is eager; the code is lazy. `three` lands in
      `three.core-*.js` (100.5 KB gzip) and `@react-three/fiber` with the shared stage in
      `PreviewStage-*.js`; the entry chunk moved 104.2 → 105.3 KB, which is the registry,
      the binding check and the panel shell — the descriptors, not the renderer.
      Enforced rather than observed: `scripts/check-bundle.ts` fails if the entry chunk
      contains `WebGLRenderer`, `BufferGeometry` or `InstancedMesh`. A budget alone would
      not do, because a budget is a number someone can raise.
      Verify: `pnpm build && pnpm check-bundle`.
- [x] Preview modules receive **parsed argument values, never the command string**.
      A module that parses text depends on the serializer and on version traits, and
      breaks whenever syntax changes. Structural rather than merely observed: `PreviewProps`
      has no field through which command text could arrive, and `src/previews/inputs.ts`
      reads the value tree through `pathsForTarget` — the same function
      `src/schema/constraints.ts` uses, so a preview and a constraint naming one argument
      cannot disagree about which node they mean. No serializer is imported anywhere under
      `src/previews/`. See [`.claude/rules/previews.md`](../.claude/rules/previews.md).
- [x] Preview `inputs` are validated at **build time** against real argument names
      and types, so a typo fails the build rather than rendering an empty canvas. Both
      halves now. Invariant 7 covers the names: `definitionProblems` requires every
      `inputs` entry to resolve to exactly one node, over the whole catalogue, and reports
      the qualified selector to use when it does not. The types half is `previewProblems`
      in `src/previews/binding.ts`, run over the same catalogue by `binding.test.ts`,
      with a module's `accepts` asserting the argument **types** it reads. Neither implies
      the other, and the negative controls say why: a rename is caught by invariant 7, and
      a _retype_ is invisible to it — every selector still resolves to exactly one node,
      and that node no longer holds an expression. `StaticLocation` grew a `type` field so
      the answer comes off the walk that already found the node.
      Verify: `pnpm test`.
- [ ] The web/desktop difference lives behind a capability interface, never behind a
      build-target flag at a call site. `SavedCommandStorage.kind` is the seam; an
      `isDesktop` branch in a serializer, an editor or the renderer is the same class of
      bug as a version-number comparison, for the same reason — the difference is a
      capability, so the check does not belong where the behaviour is.
      Verify: `grep -rnE 'isDesktop|isWails|__WAILS|import\.meta\.env\.\w*DESKTOP' src`
      — expect no matches outside the storage layer.
- [ ] What the web build cannot do is **stated in the UI, not discovered**. Linking is
      standalone-only and permanently so. The affordance is present and disabled with a
      reason and a route to the desktop build; it is never simply absent. Likewise
      `unavailable` storage renders as a state — a browser refusing site data still has
      a working generator — and a quota-exceeded save surfaces rather than silently
      doing nothing. See [`distribution.md`](distribution.md) § The split must be visible.
      [#45](https://github.com/kollektiv-mc/Kommands/issues/45), [#51](https://github.com/kollektiv-mc/Kommands/issues/51)
- [ ] Dependencies are reasonably current, with nothing unmaintained and nothing
      duplicated doing the same job.
      Verify: `pnpm outdated`, and `pnpm why <pkg>` for anything suspected of being
      vendored twice.
- [x] The lint and format toolchain tracks Konnekt's majors. Both products consume
      the same token source and the same conventions; letting the two formatters
      drift apart produces diff noise that looks like real change.

## 4. Performant

- [ ] Registry files load on demand rather than in the entry chunk — 1.21.1 is
      660 KB of registries and 260 KB of block states.
      Verify: `pnpm build`, then confirm neither lands in the entry chunk.
- [x] The command output panel recomputes only when a value it depends on changes,
      not on every keystroke anywhere in the tree. The **preview** is keyed on
      `previewInputsKey`, built from the declared `inputs` alone, so editing an argument
      a module never asked for leaves its props referentially identical and no
      32,768-point evaluation happens. Serialization depends on the whole tree by
      definition, so `CommandWorkbench` memoises `serializeWithReport` and
      `evaluateConstraints` on the value tree's identity, which the store replaces on
      an edit and on nothing else: a hover or an opened popover does not walk the
      command again.
- [x] Preview recomputation is debounced by the module, not by the canvas, and uses
      instanced geometry. A 64³ region is 262,144 candidate positions. `ShapePreview`
      debounces its _inputs_ rather than its output — debouncing the output would still
      evaluate on every keystroke and merely delay showing it, which is the expensive half
      done anyway — and draws one `<instancedMesh>` rather than a mesh per voxel.
- [x] The evaluated preview volume is **capped, and the cap is surfaced in the UI**
      rather than freezing the tab. 32 per axis by default, clamped at 64. The cap is
      reported through `PreviewStatus.cap` and drawn beside the panel title as
      `32³ samples`, because a preview that quietly shrinks the volume misrepresents the
      command being generated. The reporting channel exists for this: a module renders
      inside the canvas and has no DOM of its own to say it in.
- [x] Geometries and materials are disposed on unmount. A module that creates its own
      renderer produces a second WebGL context and leaks it. `ShapePreview` creates its
      geometry and material through JSX, so R3F owns and disposes both; the only imperative
      object is a scratch `Object3D` that never enters the scene. No module creates a
      renderer — `<PreviewStage>` owns the only one.
- [x] The WorldEdit expression evaluator compiles to a closure tree rather than
      walking the AST per voxel, and has been benchmarked before being wired to a
      canvas. `compile.ts` binds every operand at compile time; `evaluate` dispatches
      on nothing. A 64³ torus is 262,144 evaluations in ~56 ms, the heaviest fixture
      (a gyroid) ~196 ms, and `evaluate.test.ts` holds a 400 ms floor so the next
      change fails loudly rather than quietly costing 10×.
      Verify: `pnpm vitest bench src/worldedit/expression`.
- [x] What the CSG compiler emits is no more expensive to evaluate than an equivalent
      expression written by hand, and compiling is cheap enough to do on every edit.
      Both are benched, because they are different questions and the second one is the
      one that matters: compiling happens once per edit, evaluating happens 262,144
      times. A twenty-operation sculpt compiles in **~0.9 ms** and its output evaluates
      at 64³ in **~180 ms** — the same range as the gyroid above, which is a
      hand-written fixture of comparable depth. So the frame model and the sharing are
      not buying shorter text at the evaluator's expense. Length is ratcheted separately
      in `compile.test.ts`, since a compiler can also fail by emitting something
      enormous that happens to evaluate quickly.
      Verify: `pnpm vitest bench src/worldedit/csg`.
- [x] A compiled expression carries a **step budget** and stops with a diagnostic. The
      language has `while` and `for`, so a formula that does not terminate is a thing
      a user can type; without the guard it hangs the tab rather than the evaluation.
      This is the headless half of capping the evaluated volume.
- [x] There is an agreed production bundle budget, checked in CI. 130 KB gzip on the
      entry chunk, via `pnpm check-bundle`, run by `.github/workflows/ci.yml` on every
      push. Currently 123.1 KB: the editor route loads on demand (#107), and React 19.3
      added 8.4 KB, which is why the budget moved from 120 KB. The same script fails if the editor's own text
      reaches the entry chunk, which makes the route boundary a structural claim rather
      than a size one. Konnekt's equivalent is 165 KB. It was 550 KB
      before its scheduler/config/mods code split, and that gap used to be the
      point: this app's data was lazy and Konnekt's dependencies were not. Both
      lazy-load now, so what is left is a much narrower difference.
      Verify: `pnpm build && pnpm check-bundle`.

---

## Open backlog

The not-yet-closed follow-ups. Keep this section short and current; everything above
it should be stable between runs.

**P2: The aislop gate holds 97, not the suite's 100**

- `.aislop/config.yml` overrides the vendored base's `failBelow: 100` with the score
  the tree has, so a new finding still fails the build while the existing warnings
  are worked off. It was 93 with 24 warnings when the gate was adopted; the suite
  controls (#107) closed the three datalist findings in `SelectorEditor`,
  `RegistryPicker` and `TextComponentEditor`, the pinned output panel closed the
  two `setState` calls inside effects (`SaveCommandBar`, `CommandWorkbench`), and the
  dashboard redesign moved tile clicks onto real buttons. What is left, by rule: six
  `jsx-a11y` findings (`CommandOverlay`, `SettingsDialog`, `FontSettings`, and the
  drag handlers on `BrowserRow` and the `SavedBrowser` group headings), four `then`
  properties the expression parser and CSG compiler put on objects
  (`unicorn/no-thenable`), a `new Array` in `expression/functions.ts`, a component
  created during render (`PreviewStage`), a duplicate block in
  `useSavedCommandsStore`, a double cast in `schema/argument-types/index.ts`, a hidden
  fallback in `schema/paths.ts`, and four empty function bodies (`lib/flip.ts`,
  `expression/compile.ts`). Each is a judgement call: fix it, or give it a directive
  with a reason. Raise `failBelow` as they close; it ends at 100 and the override
  comes out.

**P3: The shape editor has no token for three of its colours**

- The prototype colours the z axis blue, and gives modifier and reference rows their
  own tint. No role token exists for any of them, so `shape-editor/scrub.ts` and the
  view's Axes draw z in `text-secondary`, the layer list shows modifiers and references
  in neutral tones, and the view draws a selected Reference's box and every modifier's
  guide in `text-secondary` and the to-scale Player in `text-muted`. The fix is role tokens in kollektiv's
  `design/tokens.json` (an axis set, the two layer kinds, and a figure), synced here
  and regenerated, never a literal here.

**P3 — The scrollbar cannot be verified in this repo's own tooling**

- `styles/index.css` now takes the `::-webkit-scrollbar` path for engines that have it
  and gates `scrollbar-width`/`scrollbar-color` behind
  `@supports not selector(::-webkit-scrollbar)`, because Chromium treats the two as an
  either/or and setting both was discarding the 4px. That fix is Konnekt's measured
  finding applied here, not something reproduced locally: headless Chromium reserves no
  gutter for any of the four combinations, so a container test cannot tell a working
  4px bar from a missing one. The engines that matter — WebKitGTK, WebView2, WKWebView
  — are the standalone build's, and nothing in CI runs them. That manual check is
  now possible rather than hypothetical: the release and snapshot workflows produce
  an installable build on two of those three engines, so the first artefact is the
  moment to look. A regression here stays invisible to `pnpm test` either way.

**P3: The editor's motion is measured in Chromium only**

- The tile and sheet motion (`useMotion`, `useSheetSize`) was profiled on the
  production build in headless Chromium with the CPU slowed fourfold, where a choice
  change drops under a tenth of its frames. The standalone build runs WebKitGTK,
  WebView2 and WKWebView, and a frame count measured in one engine says nothing about
  another. Look on the first release or snapshot artefact; nothing in CI renders
  those engines.

**P2: The dashboard's drag moves have no keyboard path**

- Reordering saved tiles and filing a browser row under a group are pointer drags
  only. Grouping has no other control yet, so a keyboard user can tag a command but
  cannot file it. A "Move to group" menu on the row, and arrow-key reordering on a
  focused tile, would close both.

**P3: The hover sentences have no keyboard path**

- Resting the pointer, or holding a finger, on a title or a piece of the command shows
  what it is. Neither takes focus, so a keyboard user without a screen reader cannot
  reach the sentence. A field's sentence is its accessible description already.

**P2: Dialogs, menus and lists are hand-written**

- `.claude/rules/widgets.md` asks for the platform's control or a headless library.
  `SettingsDialog`, `ConfirmDialog`, `TemplatesDialog`, `CommandOverlay` and the pickers in
  `ui/` other than `Combobox` predate it and handle their own keys and focus (`lib/useDialogFocus.ts`), with
  `inert` keeping what they cover out of reach. A native `<dialog>` draws in the top layer,
  over the popovers portalled to the root, so moving to it means moving both. The `ui/`
  widgets move to Base UI in [#214](https://github.com/kollektiv-mc/Kommands/issues/214).

**P2: Quiet text is below WCAG AA contrast**

- `--text-muted` measures 3.5:1 on the dark canvas and 3.1:1 on the light one, and the
  light theme's `--warning`, `--danger` and `--success` 2.8 to 3.3:1, where AA asks for
  4.5:1. The values are the suite's, so the fix is in kollektiv's `design/tokens.json`
  ([Kollektiv#78](https://github.com/kollektiv-mc/Kollektiv/issues/78)). Until then sentences and empty states use `text-secondary` (6.2:1), and
  muted is for labels, counts and dates.

**P2 — The version-comparison guard cannot see a named constant**

- Two layers cover version-number branching: the `no version-number comparisons`
  grep, and an ESLint rule that catches `.startsWith('1.21')`, `.includes(…)`,
  relational operators, an identifier not spelled `version`, and `semver` imports.
  Neither can catch `version === TARGET_VERSION`, because resolving the constant
  needs type information no selector or regex has. A type-aware lint rule
  (`typescript-eslint` with `projectService`) could, at the cost of a slower lint
  run. Worth revisiting once serializer code exists and the shape of the risk is
  concrete rather than hypothetical. Originally
  [#16](https://github.com/kollektiv-mc/Kommands/issues/16).

**P2 — `attribute_modifiers` hard-codes this version's wrapper**

- At 1.21.1 the component is `{modifiers:[…],show_in_tooltip?}`; from 1.21.5 it is a
  bare array. No trait describes that, and adding a fourth flag means editing the
  authoritative matrix in [`minecraft-versions.md`](minecraft-versions.md) — a
  decision worth making on its own rather than inside #7. Until then, adding 1.21.5
  is a serializer change rather than a data change, which is the one thing the version
  model exists to prevent. `enchantments` is not affected: its own change rides
  `enchantmentsShape`, which already exists.
  [#26](https://github.com/kollektiv-mc/Kommands/issues/26).

**P2 — One schema field is documented and read by nothing**

- `CommandDefinition.versions`: the catalogue merges without consulting it, because
  with one version a range check would be untestable code standing in for a decision
  nobody has had to make yet. It was one of four. `RepeatNode.max` is enforced in
  `addInstance`; `variadic` reaches the editor through `argumentOptions`, checked by
  invariant 6; and `ArgumentNode.default` now means the game's value for an omitted
  argument, written when a later argument forces its slot (see `command-schema.md`).
  [#30](https://github.com/kollektiv-mc/Kommands/issues/30).

**P2 — `^` associativity is pinned here and by nothing upstream**

- `^` is **left**-associative and binds looser than every prefix operator, so `2^3^2` is
  64 and `-2^2` is 4 — both the reverse of ordinary convention, and both wrong here until
  the grammar was read rather than assumed. The fix is safe because it is not a judgement
  call: `powerExpression`'s operands are typed `unaryExpression`, which cannot climb back
  to `powerExpression` except through parentheses, so the other readings are _underivable_
  rather than merely unselected. But upstream has no test pinning either — every `^` in
  `ExpressionTest`/`RealExpressionTest` has an atomic or parenthesised base, and the one
  negative exponent is written `^(-2)`. So this reimplementation is now stricter than its
  reference, and an upstream regression would not be caught by upstream. The trap is worth
  naming for anyone porting a formula from Python, Haskell or calculator notation, where
  both answers differ.

**P1 — `perlin`, `voronoi` and `ridgedmulti` are diagnosed rather than evaluated**

- The evaluator covers the language except its three noise functions, which come from
  `jlibnoise` (`worldedit-core/build.gradle.kts:38`) and have to be ported exactly — an
  approximation would draw a shape the command does not produce, which is worse than
  drawing nothing. Upstream has no tests for them either, so the port has to be checked
  against the Java by reading it rather than by running a corpus. Today they parse,
  compile, and report honestly that the preview cannot draw them, so the command still
  generates and copies. **Raised to P1 now that the preview exists**, which is the
  condition this entry named: the difference between right and nearly-right is visible on
  screen, and a formula built on noise is now the one case where the panel is empty while
  the command is fine. `shapeVoxels` tells that apart from a formula that is genuinely
  never true, so the panel does not claim something false about the command in the
  meantime. This outlives
  [#11](https://github.com/kollektiv-mc/Kommands/issues/11), which the evaluator
  otherwise closes.

**P2 — `gen:diff` can pin to a branch**

- Every path that feeds the build pins by mcmeta tag, and a test asserts it. `gen-diff`
  passes an unrecognised argv string straight through as a ref, and `fetchSummary`
  then caches it permanently, so one typo fetches a moving branch and freezes that
  snapshot. Nothing shipped is wrong — `gen:diff` only reports — but the guarantee has
  a hole, and the guard belongs in `fetchSummary`, which owns the cache.
  [#31](https://github.com/kollektiv-mc/Kommands/issues/31).

**P2 — The preview cannot draw the three origin modes**

- `-r`, `-o` and `-c` change what `x`, `y` and `z` mean — raw world coordinates, the
  placement position, the selection centre — and all three resolve against a selection in
  a world the browser has never seen. The preview declares them as `inputs` so it can say
  it is drawing the default −1..1 origin instead, which is honest but not the same as
  drawing them. Doing better needs a selection-region model, which does not exist and is
  not obviously worth inventing for three flags that do not change the _shape_, only
  where it lands.

**P2 — `lastOpenedAt` would move the shared file's mtime for a field Konnekt ignores**

- `SavedCommand.lastOpenedAt` records when a command was last opened, so the dashboard
  can show a Recent panel. On the `local` backend that is free. On the `file` backend it
  is not: [`persistence.md`](persistence.md) § What the reader's behaviour requires of
  the writer says a rewrite that changes nothing must not move the mtime, because
  Konnekt polls `os.Stat` and re-reads when it moves. Merely _opening_ a command would
  rewrite the file and cost Konnekt a full re-read, for a field it has no interest in.
  **The writer half is landed**, in the inverse of the shape first sketched here:
  rather than a canonical shared file with a sidecar for the noisy fields, the
  canonical `store.json` holds everything and the shared file is a projection of
  the fields Konnekt reads — see [`persistence.md`](persistence.md) § The shared
  file. Store-only churn projects to identical bytes and `shell/store`'s tests
  pin that the shared file's mtime holds still through it. The frontend now drives these
  writers — `src/storage/file.ts` behind `resolveStorage` — so opening a command
  on the standalone rewrites `store.json` and leaves `saved-commands.json`
  untouched, which is this entry satisfied. It closes with
  [#45](https://github.com/kollektiv-mc/Kommands/issues/45); what remains is
  only seeing it hold against a real Konnekt install rather than its test
  suite.

**P3 — The disabled link control states a reason but has nowhere to send anyone**

- The web build now shows the `link` control on every tile, disabled, with the reason in
  its accessible name and in the editor's More menu — which is the half of the
  distribution check that could be closed today. The other half is a _route to the
  desktop build_, and there is still no build to route to, though the reason has
  changed: [#44](https://github.com/kollektiv-mc/Kommands/issues/44)'s release and
  snapshot workflows now exist, but no release has been cut, so `/releases/latest`
  is a 404. A link to a download that does not exist would be a worse answer than
  the sentence, so the box above stays unticked and the control keeps its stated
  reason. This closes on the first published release, which is the change that
  makes the link resolve, not the one that added the workflow.

**P3 — A Choice inside a step is labelled "Action" whatever it picks**

- `choiceLabel` names a keyword-led Choice "Action" when nothing is authored, and
  `UiMetadata` has no key for a Choice, only for arguments and clauses. Inside an
  `/execute` step that reads badly: `store` shows two rows both called "Action" (result
  or success, then block, bossbar, entity, score or storage), and `if` calls its test
  kind "Action". The fix is a selector-keyed `ui.choices` beside `ui.arguments`,
  addressed the way `addressing.ts` addresses arguments, with the same invariant that
  every key names a node.

**P3 — The status line calls `/execute` with no `run` ready**

- `outputStatus` reads only the pieces the serializer wrote, so a command with no gap
  in it is "Ready to paste in chat". `/execute` needs a `run` or a last step that is a
  test (minecraft.wiki, /execute), and a chain of `as @a` alone is a command the game
  rejects. Saying so needs a rule about the chain, so it belongs in the definition's
  `constraints` rather than in the status line, which must not learn which command it
  is showing.

**P3 — The splash mark's size is off-scale and unenforced**

- The startup splash draws the mark rather than the product name since the launch
  animation replaced the wordmark flash, so `.splash-word` and its
  `clamp(48px, 9vw, 112px)` are gone. Its successor is `.splash-mark` in
  `src/styles/index.css`, sized `clamp(120px, 22vmin, 220px)` to match Konnekt's splash.
  That is a genuine one-off, since a launch mark is not a UI step and no scale should
  name its size, but it sits in `src/styles/`, which the `no literal hex or px in
components` grep does not cover, so nothing would catch it drifting. It is deliberate
  and documented in place; it is not enforced.
  The half of this item that was about `Dashboard.tsx` is **closed**: it used
  Tailwind's built-in `text-5xl`/`sm:text-6xl`/`text-4xl` for the empty-state hero,
  taking its values from Tailwind's default theme rather than the suite's. That hero is
  gone — the dashboard now shows its organizers whether or not anything is saved — and
  no file under `src/` reaches past `--text-xl` any more.
  `grep -rn "text-[2-9]xl" src` is the check, and it finds nothing.

---

When a backlog item closes, delete it here. If the write-up is worth keeping —
because the reasoning would otherwise have to be rediscovered — start a
`docs/health-log.md` and move it there, the way Konnekt splits
`agent_docs/HEALTH_LOG.md` out of its checklist. There is nothing to move yet.
