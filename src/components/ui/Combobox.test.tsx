import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Combobox } from './Combobox'

const toOptions = (ids: string[]) => ids.map((id) => ({ value: id, label: id }))
const ITEMS = ['stone', 'netherite_sword', 'diamond_sword', 'torch'].map((id) => `minecraft:${id}`)

function Harness({
  items = ITEMS,
  onChange = () => {},
}: {
  items?: string[]
  onChange?: (v: string) => void
}) {
  const [value, setValue] = useState('')
  return (
    <Combobox
      aria-label="Item"
      value={value}
      options={toOptions(items)}
      onChange={(v) => {
        setValue(v)
        onChange(v)
      }}
    />
  )
}

const input = () => screen.getByRole('combobox', { name: 'Item' })

describe('Combobox', () => {
  test('every keystroke reaches onChange, suggestions or not', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.type(input(), 'custom:thing')
    expect(onChange).toHaveBeenLastCalledWith('custom:thing')
    expect(screen.getByText('Nothing matches. What you typed is used as it is.')).toBeDefined()
  })

  test('typing narrows the list, and the arrows and Enter pick from it', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.type(input(), 'sword')
    const list = screen.getByRole('listbox')
    expect(within(list).getAllByRole('option')).toHaveLength(2)
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('minecraft:diamond_sword')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  test('does not open on focus alone', () => {
    render(<Harness />)
    input().focus()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  test('a long list is capped, and the footer says by how much', async () => {
    const user = userEvent.setup()
    render(<Harness items={Array.from({ length: 60 }, (_, i) => `minecraft:item_${i}`)} />)
    await user.click(screen.getByRole('button', { name: 'Item: show suggestions' }))
    // Base UI opens from the button on the next frame.
    expect(within(await screen.findByRole('listbox')).getAllByRole('option')).toHaveLength(50)
    expect(screen.getByText(/Showing 50 of 60. Keep typing to narrow it./)).toBeDefined()
  })

  test('Escape closes the list and nothing above it', async () => {
    const outer = vi.fn()
    const user = userEvent.setup()
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && outer()}>
        <Harness />
      </div>,
    )
    await user.type(input(), 's')
    fireEvent.keyDown(input(), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(outer).not.toHaveBeenCalled()
  })

  test('a long list of dotted ids opens as nested groups', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Harness
        items={[
          'ambient.cave',
          'ambient.nether.loop',
          'ambient.nether.mood',
          ...Array.from({ length: 50 }, (_, i) => `block.stone.step_${i}`),
        ]}
        onChange={onChange}
      />,
    )
    await user.click(input())
    const names = () => screen.getAllByRole('option').map((o) => o.getAttribute('aria-label'))
    expect(names()).toEqual(['ambient, closed group', 'block, closed group'])
    await user.keyboard('{ArrowDown}{Enter}')
    expect(names()).toEqual([
      'ambient, open group',
      'ambient.cave',
      'nether, closed group',
      'block, closed group',
    ])
    expect(onChange).not.toHaveBeenCalled()

    await user.click(screen.getByRole('option', { name: 'nether, closed group' }))
    await user.click(screen.getByRole('option', { name: 'ambient.nether.mood' }))
    expect(onChange).toHaveBeenLastCalledWith('ambient.nether.mood')
    expect(screen.queryByRole('listbox')).toBeNull()

    await user.click(input())
    expect(names()).toContain('ambient.nether.mood')
  })

  test('Escape on a closed list leaves the text alone', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(input(), 'stone{Escape}{Escape}')
    expect((input() as HTMLInputElement).value).toBe('stone')
  })
})
