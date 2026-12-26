import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { CommandNav } from './CommandNav'
import { usePinnedGeneratorsStore } from '../stores/usePinnedGeneratorsStore'
import { renderWithRouter } from '../test-router'
import type { CommandIndex, CommandIndexEntry } from '../data/loadGenerated'
import { useVersionStore } from '../stores/useVersionStore'

const EVERY = ['1.21.1', '1.21.4']

function entry(
  label: string,
  dialect: CommandIndexEntry['dialect'],
  aliases?: string[],
  versions = EVERY,
): CommandIndexEntry {
  return { label, dialect, versions, ...(aliases ? { aliases } : {}) }
}

const CATALOGUE: CommandIndex = {
  'vanilla:give': entry('/give', 'vanilla'),
  'vanilla:teleport': entry('/teleport', 'vanilla', ['tp']),
  'worldedit:generate': entry('//generate', 'worldedit', ['//gen']),
}

beforeEach(() => {
  window.localStorage.clear()
  useVersionStore.setState({ active: useVersionStore.getInitialState().active })
  usePinnedGeneratorsStore.setState({ pinned: [], hydrated: false })
})

test('every command in the catalogue is a link, grouped by dialect', async () => {
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  // Percent-encoded, because a command id carries a colon and that is what a URL does
  // with one. The router decodes it back into the `commandId` param, so the route sees
  // `vanilla:give` — this asserts the encoded half so a change to either is visible.
  expect(screen.getByRole('link', { name: '/give' }).getAttribute('href')).toBe('/c/vanilla%3Agive')
  // Grouped rather than mixed, because the distinction has teeth: `embeddableIn`
  // filters by it, since /execute hands its tail to the vanilla dispatcher and a
  // WorldEdit command offered there reads fine and cannot run.
  const worldedit = screen.getByRole('heading', { name: 'WorldEdit' }).closest('section')!
  expect(within(worldedit).getByRole('link', { name: '//generate' })).toBeDefined()
  expect(within(worldedit).queryByRole('link', { name: '/give' })).toBeNull()
})

test('WorldEdit is drawn above vanilla', async () => {
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  const headings = screen.getAllByRole('heading').map((h) => h.textContent)
  expect(headings.map((text) => text?.replace(/\d+$/, ''))).toEqual(['WorldEdit', 'Vanilla'])
})

test('the count comes from the catalogue, not from a hand-authored list', async () => {
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  // The page this replaced advertised eight tiles while eighty definitions were
  // already routable. Reading the catalogue is what stops that drifting again.
  const headings = screen.getAllByRole('heading').map((h) => h.textContent)
  expect(headings).toEqual(['WorldEdit1', 'Vanilla2'])
})

test('filtering matches aliases, not only labels', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  await user.type(screen.getByRole('searchbox'), 'tp')

  // Someone looking for the teleport command types `tp`. A filter reading labels alone
  // would tell them it does not exist.
  expect(screen.getByRole('link', { name: '/teleport' })).toBeDefined()
  expect(screen.queryByRole('link', { name: '/give' })).toBeNull()
})

test('a filter matching nothing says so rather than showing an empty list', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  await user.type(screen.getByRole('searchbox'), 'zzz')
  expect(screen.getByText('Nothing matches zzz')).toBeDefined()
})

test('the command on screen is marked as the current page', async () => {
  await renderWithRouter(<CommandNav commands={CATALOGUE} activeId="vanilla:give" />)

  // aria-current rather than colour alone: the accent says which row is active to
  // anyone who can see it, and this says the same thing to anyone who cannot.
  expect(screen.getByRole('link', { name: '/give' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: '/teleport' }).getAttribute('aria-current')).toBeNull()
})

test('a generator is pinned from here, with its label taken along', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)

  await user.click(screen.getByRole('button', { name: 'Pin /give' }))

  // The label travels with the id, and this is the only place it can be snapshotted
  // from the authoritative copy: the dashboard never loads the catalogue, because
  // resolving one label there would pull 560 KB of command skeletons onto the app's
  // first screen (routes/index.tsx says so).
  expect(usePinnedGeneratorsStore.getState().pinned).toEqual([
    { id: 'vanilla:give', label: '/give' },
  ])
  // And the control now reads as on, rather than only looking different.
  const pinned = screen.getByRole('button', { name: 'Unpin /give' })
  expect(pinned.getAttribute('aria-pressed')).toBe('true')
  // And looks it: the glyph fills, lit on itself so the button's tone cannot win.
  const glyph = pinned.querySelector('svg')
  expect(glyph?.getAttribute('fill')).toBe('currentColor')
  expect(glyph?.classList.contains('text-text-primary')).toBe(true)
})

test('pinning a generator does not disturb which command is open', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<CommandNav commands={CATALOGUE} activeId="vanilla:teleport" />)

  await user.click(screen.getByRole('button', { name: 'Pin /give' }))

  // The pin sits on the row beside the link rather than inside it, so pressing it is
  // not a navigation. A pin that opened the command it pinned would make the control
  // unusable for its actual purpose — shortlisting without leaving where you are.
  expect(screen.getByRole('link', { name: '/teleport' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: '/give' }).getAttribute('aria-current')).toBeNull()
})

test('/ jumps to the filter, except while something that takes text has focus', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<CommandNav commands={CATALOGUE} />)
  const search = screen.getByRole('searchbox')

  await user.keyboard('/')
  expect(document.activeElement).toBe(search)

  const other = document.createElement('input')
  document.body.append(other)
  other.focus()
  await user.keyboard('/')
  expect(document.activeElement).toBe(other)
  expect(other.value).toBe('/')
  other.remove()
})

test('a command the active version lacks is listed greyed, with the versions that have it', async () => {
  useVersionStore.getState().choose('1.21.1')
  await renderWithRouter(
    <CommandNav
      commands={{
        ...CATALOGUE,
        'vanilla:rotate': entry('/rotate', 'vanilla', undefined, ['1.21.4']),
      }}
    />,
  )

  const row = screen.getByRole('link', { name: '/rotate' }).closest('li')!
  expect(within(row).getByText('≥ 1.21.4')).toBeDefined()
  expect(
    within(screen.getByRole('link', { name: '/give' }).closest('li')!).queryByText(/≥/),
  ).toBeNull()
})
