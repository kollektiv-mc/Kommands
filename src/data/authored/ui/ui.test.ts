import { expect, test } from 'vitest'
import { loadCatalogue } from '../../catalogue'
import { VERSIONS } from '../../versions'
import { ROOT, STATIC, walk } from '../../../schema/paths'
import { selectorNames } from '../../../schema/addressing'
import { argumentPresentation, keywordHelp } from '../../../schema/presentation'

const catalogues = await Promise.all(VERSIONS.map(loadCatalogue))

interface Part {
  id: string
  kind: 'keywords' | 'arguments'
  name: string
  literals: readonly string[]
  help?: string
}

/** The keywords and arguments of every command in every version, each with what explains it. */
const parts = catalogues.flatMap((catalogue) =>
  Object.values(catalogue).flatMap(({ id, root, ui }) => {
    const found: Part[] = []
    walk(root, ROOT, STATIC, (node, _path, literals) => {
      if (node.kind === 'literal') {
        const help = keywordHelp(ui, node.token, literals)
        found.push({ id, kind: 'keywords', name: node.token, literals, help })
      } else if (node.kind === 'argument') {
        const help = argumentPresentation(ui, node, literals)?.help
        found.push({ id, kind: 'arguments', name: node.name, literals, help })
      }
    })
    return found
  }),
)

test('every part of every command is explained in one sentence', () => {
  const bad = parts
    .filter(({ help }) => help === undefined || !/^[A-Z][^.]*\.$/.test(help))
    .map(({ id, name, literals, help }) => `${id} ${[...literals, name].join('/')}: ${help}`)
  expect([...new Set(bad)]).toEqual([])
})

test('every authored selector is the first match of some part', () => {
  const definitions = catalogues.flatMap((catalogue) => Object.values(catalogue))
  const unused = definitions.flatMap(({ id, ui }) =>
    (['arguments', 'keywords'] as const).flatMap((kind) => {
      const selectors = Object.keys(ui?.[kind] ?? {})
      const used = parts
        .filter((part) => part.id === id && part.kind === kind)
        .map((part) => selectors.find((s) => selectorNames(s, part.name, part.literals)))
      return selectors.filter((s) => !used.includes(s)).map((s) => `${id} ${kind} ${s}`)
    }),
  )
  expect([...new Set(unused)]).toEqual([])
})
