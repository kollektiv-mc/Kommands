import { expect, test } from 'vitest'
import {
  canResume,
  changeNote,
  cleanTag,
  contentChange,
  createSaved,
  nextInstanceIdFor,
  renameSaved,
  resumability,
  reviseSaved,
  setGroup,
  setLinked,
  setPinned,
  setTags,
  structureState,
  touchOpened,
  type SaveClock,
  type SavedCommandDraft,
} from './saved'
import { fingerprintOf } from './fingerprint'
import { EXECUTE } from './fixtures'
import type { CommandValue } from './serialize'
import { EMPTY_VALUE } from './serialize'
import type { VersionDefinition } from '../data/versions/types'
import { v1_21_1 } from '../data/versions/1.21.1'
import { findVersion } from '../data/versions'

/** A clock that counts, so ids and timestamps are readable in a failure message. */
function fixedClock(): SaveClock {
  let tick = 0
  return {
    now: () => `2026-01-01T00:00:0${tick++}.000Z`,
    uuid: () => `uuid-${tick}`,
  }
}

const DRAFT: SavedCommandDraft = {
  name: 'Starter kit',
  definitionId: 'vanilla:give',
  version: v1_21_1.id,
  value: EMPTY_VALUE,
  preview: '/give @p stone',
  fingerprint: 'fp-give',
}

test('a new saved command gets an id and revision 1', () => {
  const saved = createSaved(DRAFT, fixedClock())

  expect(saved.id).toBe('uuid-1')
  expect(saved.revision).toBe(1)
  expect(saved.createdAt).toBe(saved.updatedAt)
})

test('revising keeps the id and bumps the revision', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const next = reviseSaved(
    saved,
    {
      value: EMPTY_VALUE,
      preview: '/give @p diamond',
      fingerprint: 'fp-give',
      version: DRAFT.version,
    },
    clock,
  )

  // The id is what a linked Konnekt preset points at. If revising minted a new one,
  // every link would break silently and the only symptom would be edits that stop
  // propagating — which is the failure this assertion exists to catch.
  expect(next.id).toBe(saved.id)
  expect(next.revision).toBe(2)
  expect(next.createdAt).toBe(saved.createdAt)
  expect(next.updatedAt).not.toBe(saved.updatedAt)
})

test('re-saving an untouched command changes nothing at all', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const next = reviseSaved(
    saved,
    {
      value: EMPTY_VALUE,
      preview: DRAFT.preview,
      fingerprint: DRAFT.fingerprint,
      version: DRAFT.version,
    },
    clock,
  )

  // The identity is the contract, not an optimisation: it is how the store knows to
  // skip the write entirely, which is what keeps a no-op save from touching the file
  // Konnekt watches. `persistence.md` § Testing obligations asks for exactly this.
  expect(next).toBe(saved)
  expect(next.revision).toBe(1)
  expect(next.updatedAt).toBe(saved.updatedAt)
})

test('a tree rebuilt in a different key order is not a change', () => {
  // The realistic no-op. A saved tree read back out of storage and re-serialized by
  // the workbench is equal but not identical, and its keys are in the file's order
  // rather than the editor's. A stringify comparison would call this a content change
  // and bump the revision for having opened the command.
  const clock = fixedClock()
  const value: CommandValue = {
    args: { 'root.0': 'a', 'root.1': 'b' },
    flags: {},
    choices: {},
    repeats: {},
    refs: {},
  }
  const saved = createSaved({ ...DRAFT, value }, clock)
  const rebuilt: CommandValue = {
    refs: {},
    repeats: {},
    choices: {},
    flags: {},
    args: { 'root.1': 'b', 'root.0': 'a' },
  }

  expect(reviseSaved(saved, { ...DRAFT, value: rebuilt }, clock)).toBe(saved)
})

test('a tree edit that emits the same text is stored without a revision', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const value: CommandValue = { ...EMPTY_VALUE, flags: { 'root.2': false } }
  const next = reviseSaved(
    saved,
    { value, preview: DRAFT.preview, fingerprint: DRAFT.fingerprint, version: DRAFT.version },
    clock,
  )

  // `revision` answers one question — has what this command runs changed — so a tree
  // that moved to a state serializing identically is worth keeping (it is what an edit
  // resumes from) and is not worth telling a linked consumer about.
  expect(next).not.toBe(saved)
  expect(next.value).toBe(value)
  expect(next.revision).toBe(1)
  expect(next.updatedAt).not.toBe(saved.updatedAt)
})

test('contentChange names which of the three cases a save is', () => {
  const saved = createSaved(DRAFT, fixedClock())
  const same = {
    value: EMPTY_VALUE,
    preview: DRAFT.preview,
    fingerprint: DRAFT.fingerprint,
    version: DRAFT.version,
  }

  expect(contentChange(saved, same)).toBe('none')
  expect(contentChange(saved, { ...same, preview: '/give @p diamond' })).toBe('emitted')
  // A definition reshaped without changing what it emits: the record has to record the
  // new shape, and a consumer running the text has nothing to re-read.
  expect(contentChange(saved, { ...same, fingerprint: 'fp-give-v2' })).toBe('stored')
  // Saved again from another version: the record moves to it, the text does not.
  expect(contentChange(saved, { ...same, version: '1.21.4' })).toBe('stored')
})

test('changeNote counts the fields that differ', () => {
  const saved = createSaved(
    { ...DRAFT, value: { ...EMPTY_VALUE, args: { item: 'a' } } },
    fixedClock(),
  )
  const same = {
    value: saved.value,
    preview: DRAFT.preview,
    fingerprint: DRAFT.fingerprint,
    version: DRAFT.version,
  }

  expect(changeNote(saved, same)).toBe('Saved')
  expect(
    changeNote(saved, {
      ...same,
      value: { ...EMPTY_VALUE, args: { item: 'b' }, flags: { hollow: true } },
    }),
  ).toBe('2 unsaved changes')
  // No field moved, and saving would still move the record to the other version.
  expect(changeNote(saved, { ...same, version: '1.21.4' })).toBe('1 unsaved change')
})

test('a save from another version moves the record to that version', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const next = reviseSaved(saved, { ...DRAFT, version: '1.21.4' }, clock)
  expect(next.version).toBe('1.21.4')
  expect(next.revision).toBe(saved.revision)
})

test('renaming moves updatedAt but not the revision', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const next = renameSaved(saved, 'Kit v2', clock)

  expect(next.name).toBe('Kit v2')
  expect(next.id).toBe(saved.id)
  // Deliberate asymmetry, not an oversight. `revision` means "what this command emits
  // has changed", and a rename emits byte-identical text. Bumping it here would tell
  // every linked consumer to re-read a command that did not change.
  expect(next.revision).toBe(saved.revision)
  expect(next.updatedAt).not.toBe(saved.updatedAt)
})

test('the preview is a cache of the tree, not a second source of truth', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const next = reviseSaved(
    saved,
    {
      value: EMPTY_VALUE,
      preview: '/give @p diamond',
      fingerprint: 'fp-give',
      version: DRAFT.version,
    },
    clock,
  )

  // Both fields move together in one call, so there is no API through which the cache
  // can be updated without the tree it projects — which is the only way it could go
  // stale within a session.
  expect(next.preview).toBe('/give @p diamond')
  expect(next.value).toBe(EMPTY_VALUE)
})

test('resumability compares traits, never version numbers', () => {
  const saved = createSaved(DRAFT, fixedClock())
  expect(resumability(saved, v1_21_1, findVersion)).toBe('ready')

  // A different *number* with identical traits still resumes. That is the whole claim
  // of the trait model: what a tree emits depends on how a version writes things, not
  // on where its number sorts. A comparison of version strings would answer this wrong.
  const twin: VersionDefinition = { ...v1_21_1, id: '1.21.3', mcmetaTag: '1.21.3-summary' }
  expect(resumability({ ...saved, version: twin.id }, v1_21_1, () => twin)).toBe('ready')

  // A version that writes enchantments differently does not, even though every other
  // trait matches — the tree survives, but what it emits does not.
  const flattened: VersionDefinition = {
    ...v1_21_1,
    id: '1.21.5',
    traits: { ...v1_21_1.traits, enchantmentsShape: 'flat' },
  }
  expect(resumability({ ...saved, version: flattened.id }, v1_21_1, () => flattened)).toBe(
    'retraited',
  )
})

test('a version this build has never heard of is reported as such', () => {
  const saved = createSaved({ ...DRAFT, version: '1.99.9' }, fixedClock())
  // Not "retraited", which would claim to know how that version writes things, and not
  // "ready", which would claim the tree is safe to open. There are no traits to
  // compare, so the honest answer is a third one.
  expect(resumability(saved, v1_21_1, findVersion)).toBe('unknown-version')
})

test('a restored tree resumes the instance counter above its highest id', () => {
  const value: CommandValue = {
    ...EMPTY_VALUE,
    repeats: { '/1': ['i0', 'i3', 'i1'], '/1/#i3/2': ['i7'] },
  }

  // 8, not 3 and not 0. The counter is global to the tree rather than per-Repeat, so
  // the deepest nested id counts; starting anywhere below it hands the next clause an
  // id another clause already holds, and two instances on one path is the failure the
  // generated-id model exists to prevent.
  expect(nextInstanceIdFor(value)).toBe(8)
})

test('seeded instance ids do not move the counter', () => {
  // `seed:n` is a separate id space, carrying its prefix precisely so it cannot
  // collide with a generated `iN`. Counting them would start the counter above ids
  // that were never drawn from it.
  expect(nextInstanceIdFor({ ...EMPTY_VALUE, repeats: { '/1': ['seed:0', 'seed:9'] } })).toBe(0)
  expect(nextInstanceIdFor(EMPTY_VALUE)).toBe(0)
})

test('opening a command moves neither its revision nor its updatedAt', () => {
  const clock = fixedClock()
  const saved = createSaved(DRAFT, clock)
  const opened = touchOpened(saved, clock)

  expect(opened.lastOpenedAt).toBeDefined()
  expect(opened.revision).toBe(saved.revision)
  // The one that matters. The store orders the Saved panel by `updatedAt`, so if
  // opening moved it, Saved would be ordered by recency of opening — which is the
  // Recent panel's job, and the two would show the same list in the same order.
  expect(opened.updatedAt).toBe(saved.updatedAt)
})

test('pinning changes nothing but the pin', () => {
  const saved = createSaved(DRAFT, fixedClock())
  const pinned = setPinned(saved, true)

  expect(pinned.pinned).toBe(true)
  expect(pinned.revision).toBe(saved.revision)
  // Filing, not editing. Moving `updatedAt` would jump the command to the top of Saved
  // as a side effect of a one-click action nobody asked to reorder anything with.
  expect(pinned.updatedAt).toBe(saved.updatedAt)
  expect(setPinned(pinned, false).pinned).toBe(false)
})

test('linking changes nothing but the link', () => {
  const saved = createSaved(DRAFT, fixedClock())
  const linked = setLinked(saved, true)

  expect(linked.linked).toBe(true)
  // What Konnekt runs has not changed, so there is nothing for it to re-read — the
  // projection adding the command to the shared file is the whole notification.
  expect(linked.revision).toBe(saved.revision)
  expect(linked.updatedAt).toBe(saved.updatedAt)
  expect(setLinked(linked, false).linked).toBe(false)
  // A record that predates the flag was never in Konnekt.
  expect(saved.linked).toBeUndefined()
})

test('grouping and tagging change nothing but the filing', () => {
  const saved = createSaved(DRAFT, fixedClock())
  const filed = setTags(setGroup(saved, 'Kits'), ['pvp', 'event', 'pvp', ''])

  expect(filed.group).toBe('Kits')
  expect(filed.tags).toEqual(['pvp', 'event'])
  expect(filed.revision).toBe(saved.revision)
  expect(filed.updatedAt).toBe(saved.updatedAt)
  // Cleared fields leave no key behind, so an untagged record looks like a new one.
  const cleared = setTags(setGroup(filed, undefined), [])
  expect('group' in cleared).toBe(false)
  expect('tags' in cleared).toBe(false)
})

test('a typed tag is stored in one form', () => {
  expect(cleanTag('  #PvP Arena ')).toBe('pvp-arena')
  expect(cleanTag('##')).toBe('')
  expect(cleanTag('a'.repeat(30))).toHaveLength(20)
})

test('structure state separates the four ways a tree can fail to fit', () => {
  const clock = fixedClock()
  const matching = createSaved({ ...DRAFT, fingerprint: fingerprintOf(EXECUTE) }, clock)

  expect(structureState(matching, EXECUTE)).toBe('verified')
  expect(canResume(structureState(matching, EXECUTE))).toBe(true)

  // The definition is gone from this build entirely.
  expect(structureState(matching, undefined)).toBe('unknown-command')

  // Saved before fingerprints existed. Never verifiable, however unchanged the
  // definition happens to be — which is why it is its own answer rather than a match.
  const { fingerprint: _none, ...legacy } = matching
  expect(structureState(legacy, EXECUTE)).toBe('unverified')
  expect(canResume(structureState(legacy, EXECUTE))).toBe(false)

  // The shape moved under it.
  expect(structureState({ ...matching, fingerprint: 'something-else' }, EXECUTE)).toBe('stale')
  expect(canResume('stale')).toBe(false)
})

test('an id is never reused after a delete', () => {
  // The rule health-checklist.md states in its own words: a recycled id turns a deleted
  // command into a silent replacement for a working button on someone's dashboard.
  // Asserted against the real id source rather than a counting stub, because a counter
  // is exactly the implementation that would violate it.
  const minted = new Set<string>()
  for (let i = 0; i < 50; i += 1) minted.add(createSaved(DRAFT).id)
  expect(minted.size).toBe(50)
})
