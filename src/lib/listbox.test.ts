import { describe, expect, test } from 'vitest'
import { filterOptions, groupOptions, stepIndex, typeaheadIndex, type ListOption } from './listbox'

const options: ListOption[] = [
  { value: 'minecraft:stone', label: 'minecraft:stone' },
  { value: 'minecraft:netherite_sword', label: 'minecraft:netherite_sword' },
  { value: 'sharpness', label: 'Sharpness' },
  { value: 'smite', label: 'Smite' },
]

describe('filterOptions', () => {
  test('matches anywhere in the label or value, ignoring case', () => {
    expect(filterOptions(options, 'SWORD').map((o) => o.value)).toEqual([
      'minecraft:netherite_sword',
    ])
  })

  test('an empty query keeps everything, as a copy', () => {
    const all = filterOptions(options, '  ')
    expect(all).toEqual(options)
    expect(all).not.toBe(options)
  })
})

describe('groupOptions', () => {
  const nested = (...ids: string[]) =>
    groupOptions(ids.map((id) => ({ value: `minecraft:${id}`, label: `minecraft:${id}` })))

  test('nests by the first two parts, and leaves a group of one bare', () => {
    expect(nested('ambient.cave', 'block.anvil.land', 'block.anvil.use.a', 'ui.click')).toEqual([
      {
        label: 'ambient.cave',
        option: expect.objectContaining({ value: 'minecraft:ambient.cave' }),
      },
      {
        key: 'block',
        label: 'block',
        children: [
          {
            key: 'block.anvil',
            label: 'anvil',
            children: [
              expect.objectContaining({ label: 'land' }),
              expect.objectContaining({ label: 'use.a' }),
            ],
          },
        ],
      },
      expect.objectContaining({ label: 'ui.click' }),
    ])
  })

  test('an id that is also a group keeps its last part', () => {
    expect(nested('weather.rain', 'weather.rain.above')).toMatchObject([
      { children: [{ children: [{ label: 'rain' }, { label: 'above' }] }] },
    ])
  })
})

describe('typeaheadIndex', () => {
  test('finds the next label starting with the buffer, wrapping', () => {
    expect(typeaheadIndex(options, 's', 0)).toBe(2)
    expect(typeaheadIndex(options, 's', 3)).toBe(3)
    expect(typeaheadIndex(options, 'sm', 0)).toBe(3)
  })

  test('answers -1 for no match or no buffer', () => {
    expect(typeaheadIndex(options, 'x')).toBe(-1)
    expect(typeaheadIndex(options, ' ')).toBe(-1)
    expect(typeaheadIndex([], 's')).toBe(-1)
  })
})

describe('stepIndex', () => {
  test('wraps at both ends', () => {
    expect(stepIndex(3, 1, 4)).toBe(0)
    expect(stepIndex(0, -1, 4)).toBe(3)
  })

  test('enters from nothing at the end it is moving toward', () => {
    expect(stepIndex(-1, 1, 4)).toBe(0)
    expect(stepIndex(-1, -1, 4)).toBe(3)
  })

  test('has nowhere to go in an empty list', () => {
    expect(stepIndex(0, 1, 0)).toBe(-1)
  })
})
