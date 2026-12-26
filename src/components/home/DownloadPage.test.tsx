import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createEvent, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRouter } from '../../test-router'
import { DownloadPage } from './DownloadPage'

const SNAPSHOT = 'https://github.com/kollektiv-mc/Kommands/releases'

// The scenes run under reduced motion here: jsdom animates nothing and observes nothing.
class Inert {
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', Inert)
  vi.stubGlobal('IntersectionObserver', Inert)
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
})

afterEach(() => vi.unstubAllGlobals())

test('Windows is the first download and points at the snapshot installer', async () => {
  await renderWithRouter(<DownloadPage />, '/download')
  const windows = screen.getByRole('link', { name: 'Windows' })
  expect(windows.getAttribute('href')).toBe(
    `${SNAPSHOT}/download/snapshot/kommands-windows-amd64-installer.exe`,
  )
  expect(windows.className).toContain('primary')
})

test('macOS points at the snapshot DMG', async () => {
  await renderWithRouter(<DownloadPage />, '/download')
  expect(screen.getByRole('link', { name: 'macOS' }).getAttribute('href')).toBe(
    `${SNAPSHOT}/download/snapshot/kommands-darwin-universal.dmg`,
  )
})

test('Linux opens in place into its two builds', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<DownloadPage />, '/download')
  const linux = screen.getByRole('button', { name: 'Linux' })
  expect(linux.getAttribute('aria-expanded')).toBe('false')
  const binary = screen.getByText('Linux binary').closest('a')
  expect(binary?.getAttribute('tabindex')).toBe('-1')
  await user.click(linux)
  expect(linux.getAttribute('aria-expanded')).toBe('true')
  expect(binary?.hasAttribute('tabindex')).toBe(false)
  expect(binary?.getAttribute('href')).toBe(`${SNAPSHOT}/download/snapshot/kommands-linux-amd64`)
})

test('a double click on Linux does not follow the build under it', async () => {
  await renderWithRouter(<DownloadPage />, '/download')
  const rpm = screen.getByText('Linux RPM').closest('a')
  if (!rpm) throw new Error('no RPM link')
  const second = createEvent.click(rpm, { detail: 2 })
  fireEvent(rpm, second)
  expect(second.defaultPrevented).toBe(true)
})

test('the header leads back to the dashboard', async () => {
  await renderWithRouter(<DownloadPage />, '/download')
  expect(screen.getByRole('link', { name: 'Open Dashboard' }).getAttribute('href')).toBe(
    '/dashboard',
  )
})

test('a tab per scene, and a tab switches to its scene', async () => {
  const user = userEvent.setup()
  await renderWithRouter(<DownloadPage />, '/download')
  const konnekt = screen.getByRole('button', { name: 'Konnekt' })
  const saved = screen.getByRole('button', { name: 'Saved commands' })
  expect(konnekt.getAttribute('aria-current')).toBe('true')
  await user.click(saved)
  expect(saved.getAttribute('aria-current')).toBe('true')
  expect(konnekt.getAttribute('aria-current')).toBe('false')
})
