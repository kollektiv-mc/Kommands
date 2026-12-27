<!--
<<<<<<< before updating
Title rules, because a merged pull request title becomes public release-notes
copy: imperative mood, sentence case, no trailing period, one line, no em
dashes. Say what changed, not which files moved. The type, not the title,
decides which section it lands in; .github/changelog.json says which paths
never reach what ships.

One pull request can carry several changes: list each in the Changelog
section below. Split only when a part is risky on its own, has to be
revertable on its own, or ships at a different time.
=======
The title and every Changelog line become release-notes copy: imperative,
sentence case, no trailing period, one line, no em dashes. Say what changed,
not which files moved. One pull request can carry several changes; split only
when a part is risky on its own, has to be revertable on its own, or ships at
a different time.

The first three sections are what someone reads before merging: about ten
lines in all. Delete one that has nothing to say.
>>>>>>> after updating
-->

## What changed

<!-- What is different now, and the problem it solves. -->

## Left or needs a decision

## Failed or not checked

<!-- Includes any check or lint rule you suppressed. -->

<details>
<summary>Changelog, checks and sources</summary>

## Changelog

<!--
One line per change, as public release-notes copy with the same rules as the
title. The type is feature, fix, chore, docs or skip, chosen by the test at
the bottom. chore and docs are counted in the notes, not listed.

- feature: Add a block palette to the editor
- fix: Keep the cursor on the line after a paste

Leave the section empty for a single change and the notes use the title and
the type: label instead (the pr-labelled status warns that it did).
-->

## How it was verified

<!-- What you actually ran, and what it said. Name the gates: pnpm typecheck /
lint / test / format:check, go vet / go test over shell/, /suite-kit:health, or
a manual check in the running app. -->

## Assumptions, sources and follow-ups

---

<<<<<<< before updating
<!--
Which type, for each Changelog line or, without a section, for the type: label.
Ask these in order and stop at the first yes:

  1. Can a user of Kommands tell the difference? If nothing they can see, run or
     click changed, it is type:chore - or type:docs when the change is
     documentation and nothing else. Refactors, tests, CI, tooling and
     dependency bumps stop here, however large the diff.
  2. Was Kommands already meant to do this, and not doing it? Then it is
     type:bug, even when the repair adds new files or new UI.
  3. Otherwise it is type:feature: the app can now do something it never
     offered.

The full ladder is kollektiv's docs/conventions.md, "Which type: label".
-->

- [ ] A Changelog line per change, or a `type:` label (`type:feature`, `type:bug`, `type:docs`, `type:chore`) for a single change. Typed by the test above rather than by the verb.
- [ ] Labelled with an `area:` from kollektiv's `design/labels.json`. The `pr-labelled` status stays pending until the area and one of the two above are there.
- [ ] Generated files were regenerated rather than hand-edited (`src/data/generated/`, `src/styles/tokens.css`, lockfiles). A `fingerprints.json` diff was read, not regenerated past.
=======
- [ ] A Changelog line per change, or a `type:feature`, `type:bug`, `type:docs` or `type:chore` label for a single change, typed by the test in CONTRIBUTING.md rather than by the verb.
- [ ] Labelled with an `area:`. `pr-labelled` stays pending until it has that and one of the two above.
- [ ] Generated files and lockfiles were regenerated, not hand-edited.

</details>
>>>>>>> after updating
