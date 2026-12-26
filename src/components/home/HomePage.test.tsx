import { afterEach, expect, test } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithRouter } from '../../test-router'
import { COMMANDS, SITE } from '../../data/home/site'
import { HomePage } from './HomePage'

afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
})

test('the home page names itself for a screen reader and leads to the app', async () => {
  await renderWithRouter(<HomePage />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    'Kommands, a Minecraft command generator',
  )
  expect(screen.getByRole('link', { name: 'Open Dashboard' }).getAttribute('href')).toBe(
    '/dashboard',
  )
  const downloads = screen.getAllByRole('link', { name: /^Download/ })
  expect(downloads.map((a) => a.getAttribute('href'))).toEqual(['/download', '/download'])
  const github = screen.getAllByRole('link', { name: 'GitHub' })
  expect(github.map((a) => a.getAttribute('href'))).toEqual([SITE.repository, SITE.repository])
})

test('the hero is hidden from assistive technology', async () => {
  const { container } = await renderWithRouter(<HomePage />)
  expect(container.querySelector('.hero')?.getAttribute('aria-hidden')).toBe('true')
})

test('every command links to its editor', async () => {
  const { container } = await renderWithRouter(<HomePage />)
  const links = [...container.querySelectorAll('.site-commands a')]
  expect(links).toHaveLength(COMMANDS.length)
  expect(screen.getByRole('link', { name: '/give' }).getAttribute('href')).toBe('/c/vanilla%3Agive')
})
