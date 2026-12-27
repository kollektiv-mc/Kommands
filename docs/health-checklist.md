# Health checklist

What the codebase has to satisfy, under four pillars: **Clean, Correct,
Scalable / future-proof, Performant**. It is the target, not a snapshot: when the
code falls short, untick the item and record the gap in
[`health-backlog.md`](health-backlog.md) or an issue, never reword the item to
match the code. An unticked item may also describe code that does not exist yet.

After a change, read the pillars it touches. Before a roadmap phase closes, or
roughly monthly, go through all four.

Everything a machine can check is declared in
[`.claude/suite.json`](../.claude/suite.json) and run by
`python3 .claude/suite-check.py` or `/suite-kit:health`. Items marked **(gate)**
are held there, by a test or by lint, and need no reading by hand. **A skip is
never a pass.** When an invariant matches something legitimate, encode it in that
entry's `exclude` or `grep`: a decision made in a session is invisible to CI.

[`health-verify.md`](health-verify.md) has the command and the known traps for an
item, under the same bold name. An item here is at most five lines: the rule and,
where it prevents a wrong fix, the reason. A number a command prints is not copied
into any of these files.

---

## 1. Clean

- [x] **Lint, types and formatting** pass with zero warnings over the whole tree,
      docs and config included. **(gate)**
- [x] **No `any`.** Use `unknown` and narrow. An exception carries a comment naming
      the upstream type that is wrong.
- [x] **No literal hex or px** in components, routes and previews. **(gate)**
- [x] **No inline `style={{}}`** except for computed values, each with a documented
      `eslint-disable-next-line`. **(gate)**
- [ ] **Motion tokens.** A duration or easing reuses a `--duration-*` or `--ease-*`
      token unless the motion is one of a kind and says so where it sits. A new value
      is added in kollektiv, never here.
- [x] **Generated output is never hand-edited.** Change the input and regenerate, per
      [`generated-data.md`](../.claude/rules/generated-data.md). **(gate)**
- [x] **No build artifacts** are committed. `src/data/generated/`,
      `tokens.source.json` and `src/styles/tokens.css` are committed on purpose.
- [ ] **Docs match the tree,** and each fact lives in one file.
- [ ] **No dead code** after a refactor: no unused export, no orphaned file.
- [x] **Coverage floors are ratchets:** raised as coverage rises, never lowered to
      make a build pass. **(gate)**

## 2. Correct

Kommands emits text, so its failure mode is a command that looks right and silently
does nothing in game. This pillar replaces Konnekt's _Stable_.

- [x] **Canonical fixtures** in [`minecraft-versions.md`](minecraft-versions.md)
      generate byte-exact, asserted against the derived skeletons. A serializer change
      that breaks one is wrong, not the fixture. **(gate)**
- [x] **Primary sources.** Every fixture was checked against
      [minecraft.wiki](https://minecraft.wiki) or the pinned mcmeta data, never against
      training data or a tutorial. Use `/suite-kit:mc-syntax`.
- [x] **No game value** as a literal outside `src/data/`. **(gate)**
- [x] **No serializer branches on a version number,** in any form. **(gate, with one
      shape uncovered: see the backlog)**
- [x] **Version definitions declare every trait** explicitly: no inheritance, defaults
      or partials. A missing trait is a type error.
- [ ] **Registries are pinned by mcmeta tag,** never by branch, and never merged across
      versions: entries are removed as well as added.
- [x] **Validation warns, never blocks.** Output always renders. A validator that
      throws, or a diagnostic that gates the output panel, is the failure.
- [x] **The renderer never branches on command id.** If a command seems to need it, the
      schema is missing something: extend the schema.
- [x] **A `Ref` never resolves to its own definition** without passing through a
      `Repeat`, or rendering does not terminate.
- [x] **Silent wrong answers are tested:** each serializer, the trait branches, the
      deriver's parser mapping, the WorldEdit evaluator, the CSG compiler and the layer
      stack, each against something independent of the implementation. **(gate)**

## 3. Scalable / future-proof

- [x] **Adding a vanilla command touches only data,** presentation metadata and a test:
      never the renderer, never a page. This is the design's load-bearing claim, so if it
      starts to need code, surface that rather than absorb it.
- [x] **A persisted format never breaks a reader it cannot see.** Every format carries a
      version marker, and a reader skips an entry it does not understand rather than
      reject the file. Konnekt reads the shared file on its own release cycle. **(gate)**
- [x] **A moved structural fingerprint** for a shipped version ships with a migration or
      an explicitly accepted loss. A `fingerprints.json` diff means saved commands built
      on that definition are invalid: read it, never regenerate past it. **(gate)**
- [ ] **Every argument type declares a versioned value shape:** what it stores, not what
      it emits. See [`persistence.md`](persistence.md) § Value shapes.
- [x] **A saved command's `id` is stable and never reused.** A changed id breaks every
      Konnekt link to it; a recycled one turns a deleted command into a replacement for a
      working button. **(gate)**
- [x] **A saved command round-trips** to byte-identical command text. The link half lands
      with [#43](https://github.com/kollektiv-mc/Kommands/issues/43). **(gate)**
- [x] **The shared file is written atomically,** and a rewrite that changes nothing does
      not move its mtime, which Konnekt polls. **(gate)**
- [ ] **Adding a Minecraft version touches only version data** and generated files, never
      serializer control flow.
- [x] **Routes are assembled from definitions,** not written per command.
- [x] **Three.js and every preview are lazy** and stay out of the entry chunk. **(gate)**
- [x] **Previews receive parsed argument values, never the command string.** See
      [`previews.md`](../.claude/rules/previews.md).
- [x] **Preview `inputs` are validated at build time,** names and types both. A retyped
      argument still resolves by name, so neither check implies the other. **(gate)**
- [x] **The web and desktop difference lives behind a capability,**
      `SavedCommandStorage.kind`, never a build-target flag at a call site.
- [ ] **What the web build cannot do is stated in the UI.** The control is present and
      disabled, with a reason and a route to the desktop build. Unavailable storage and a
      failed save show as states. See [`distribution.md`](distribution.md) § The split must
      be visible.
- [ ] **Dependencies are current,** maintained, and not two for one job.
- [x] **The lint and format toolchain tracks Konnekt's majors,** or the diffs between the
      two are noise.

## 4. Performant

- [x] **Registries load on demand,** not in the entry chunk.
- [x] **Output and preview recompute only when a value they depend on changes,** not on
      every keystroke: the preview is keyed on its declared `inputs`, the output on the
      value tree's identity.
- [x] **Preview work is debounced by the module,** on its inputs rather than its output,
      and drawn with instanced geometry. A 64³ region is 262,144 positions.
- [x] **The preview volume is capped, and the cap is surfaced in the UI.** Quietly
      shrinking it misrepresents the command.
- [x] **Geometries and materials are disposed on unmount,** and no module creates a
      renderer.
- [x] **The expression evaluator compiles to a closure tree rather than walking the AST**
      per voxel, and a 64³ torus stays inside the test's budget. **(gate)**
- [x] **The CSG compiler's output evaluates as fast as a formula written by hand,** and
      compiling is cheap enough for every edit.
- [x] **A compiled expression has a step budget** and stops with a diagnostic: the
      language has `while`, and a formula that never ends must not hang the tab.
- [x] **The entry chunk stays inside its budget** and holds neither the renderer nor the
      editor. **(gate)**

---

## Open backlog

In [`health-backlog.md`](health-backlog.md).
