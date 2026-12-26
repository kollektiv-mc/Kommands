import { describe, expect, test } from 'vitest'
import type { Node, UiMetadata } from './types'
import {
  argumentPresentation,
  branchLabel,
  chainTail,
  choiceControl,
  choiceLabel,
  keywordHelp,
} from './presentation'

const lit = (token: string): Node => ({ kind: 'literal', token })
const arg = (name: string, optional = false): Node => ({
  kind: 'argument',
  name,
  type: 'integer',
  optional,
})
const seq = (...nodes: Node[]): Node => ({ kind: 'sequence', nodes })

describe('argumentPresentation', () => {
  const ui: UiMetadata = {
    arguments: {
      'block/scale': { label: 'Block scale' },
      'entity/scale': { label: 'Entity scale' },
      targets: { label: 'Recipients' },
    },
  }
  const scale = arg('scale') as Extract<Node, { kind: 'argument' }>

  test('a bare name is found directly', () => {
    const targets = arg('targets') as Extract<Node, { kind: 'argument' }>
    expect(argumentPresentation(ui, targets, ['give'])?.label).toBe('Recipients')
  })

  test('a selector tells two same-named arguments apart by the keywords above them', () => {
    expect(argumentPresentation(ui, scale, ['store', 'result', 'block'])?.label).toBe('Block scale')
    expect(argumentPresentation(ui, scale, ['store', 'result', 'entity'])?.label).toBe(
      'Entity scale',
    )
    expect(argumentPresentation(ui, scale, ['store', 'result', 'storage'])).toBeUndefined()
  })
})

describe('keywordHelp', () => {
  const ui: UiMetadata = {
    summary: 'The command.',
    clauses: { as: { help: 'The clause.' } },
    keywords: { 'from/block': 'The source.', block: 'The target.', loot: 'The keyword.' },
  }

  test('the keywords above one tell it apart from the same word elsewhere', () => {
    expect(keywordHelp(ui, 'block', ['item', 'from'])).toBe('The source.')
    expect(keywordHelp(ui, 'block', ['item', 'replace'])).toBe('The target.')
  })

  test('a command is explained by its summary, even where a keyword shares its name', () => {
    expect(keywordHelp(ui, 'loot', [])).toBe('The command.')
    expect(keywordHelp(ui, 'loot', ['loot', 'give'])).toBe('The keyword.')
  })

  test('a clause is explained by its own help', () => {
    expect(keywordHelp(ui, 'as', ['execute'])).toBe('The clause.')
  })
})

describe('branchLabel', () => {
  test('a keyword-led branch is called by its keyword', () => {
    expect(branchLabel(seq(lit('give'), arg('targets')), 1)).toBe('give')
    expect(branchLabel(lit('force'), 0)).toBe('force')
  })

  test('an argument-led branch is called by the argument, not by its position', () => {
    expect(branchLabel(seq(arg('seconds', true), arg('amplifier', true)), 1)).toBe('seconds')
    expect(branchLabel(arg('location'), 1)).toBe('location')
  })

  test('an authored label names an argument-led branch', () => {
    const ui: UiMetadata = { arguments: { seconds: { label: 'Duration' } } }
    expect(branchLabel(seq(arg('seconds', true)), 1, ui)).toBe('duration')
  })
})

describe('choiceLabel', () => {
  const choice = (optional: boolean, ...nodes: Node[]) =>
    ({ kind: 'choice', optional, nodes }) as Extract<Node, { kind: 'choice' }>

  test('names a row by what kind of choice it is', () => {
    expect(choiceLabel(choice(false, seq(lit('clear')), seq(lit('give'))), false)).toBe('Action')
    expect(choiceLabel(choice(false, arg('destination'), seq(lit('x'))), false)).toBe('Form')
    expect(choiceLabel(choice(true, lit('force'), lit('normal')), false)).toBe('Continue with')
    expect(choiceLabel(choice(false, lit('as')), true)).toBe('Clause')
  })

  test('a choice between commands is called Command', () => {
    const between = choice(false, seq(lit('//replace'), arg('mask')), seq(lit('/brush')))
    expect(choiceLabel(between, false)).toBe('Command')
  })
})

describe('choiceControl', () => {
  test('options that fit across a tile sit side by side', () => {
    expect(choiceControl(['clear', 'give'])).toBe('segmented')
    expect(choiceControl(['x', 'y', 'z'])).toBe('segmented')
  })

  test('up to five that do not fit stack, more are a list', () => {
    expect(choiceControl(['none', 'infinite', 'seconds'])).toBe('stack')
    expect(choiceControl(['clear', 'a_rather_long_label'])).toBe('stack')
    expect(choiceControl(['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot'])).toBe('listbox')
  })
})

describe('chainTail', () => {
  const repeat: Node = { kind: 'repeat', node: lit('as') }
  const run = (optional: boolean, branches = 1): Node => ({
    kind: 'choice',
    optional,
    nodes: Array.from({ length: branches }, (): Node => ({
      kind: 'sequence',
      nodes: [lit('run')],
    })),
  })

  test("finds a Repeat followed by an optional one-branch Choice: /execute's shape", () => {
    expect(chainTail([lit('execute'), repeat, run(true)])).toBe(1)
  })

  test('a required Choice, or one of several branches, is not an ending', () => {
    expect(chainTail([repeat, run(false)])).toBe(-1)
    expect(chainTail([repeat, run(true, 2)])).toBe(-1)
    expect(chainTail([repeat])).toBe(-1)
  })
})
