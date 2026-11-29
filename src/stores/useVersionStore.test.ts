import { beforeEach, expect, test } from 'vitest'
import { DEFAULT_VERSION_ID } from '../data/versions'
import { useVersionStore } from './useVersionStore'

beforeEach(() => {
  window.localStorage.clear()
  useVersionStore.setState({ active: useVersionStore.getInitialState().active })
})

test('choose switches the version and remembers it', () => {
  useVersionStore.getState().choose('1.21.4')
  expect(useVersionStore.getState().active.id).toBe('1.21.4')
  expect(window.localStorage.getItem('kommands.version')).toBe('1.21.4')
})

test('choose ignores a version this build does not know', () => {
  useVersionStore.getState().choose('1.8.9')
  expect(useVersionStore.getState().active.id).toBe(DEFAULT_VERSION_ID)
  expect(window.localStorage.getItem('kommands.version')).toBeNull()
})
