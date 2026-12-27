import { describe, expect, test } from 'vitest'
import { compileExpression, evaluateGrid } from './index'
import fixtures from './noise.fixtures.json'

/**
 * The noise functions, against what WorldEdit 7.3.8 itself returned.
 *
 * Upstream has no tests for these three, so there is no corpus to transcribe. The values
 * come from running its expression engine: scripts/noise-fixtures/NoiseFixtures.java.
 * They are 32-bit floats and compared exactly, because nearly right is another shape.
 */

function compiled(source: string) {
  const result = compileExpression(source)
  if (!result.ok) throw new Error(`${source} did not compile`)
  expect(result.diagnostics).toEqual([])
  return result.expression
}

describe('noise matches WorldEdit', () => {
  test.each(fixtures.cases)('$source', ({ source, values }) => {
    const expression = compiled(source)
    fixtures.points.forEach(([x, y, z], i) => {
      // null is where WorldEdit refused to evaluate.
      if (values[i] === null) expect(() => expression.evaluate(x!, y!, z!)).toThrow(/octaves/)
      else expect(expression.evaluate(x!, y!, z!)).toBe(values[i])
    })
  })
})

test('a grid reports a refused octave count instead of throwing', () => {
  const grid = evaluateGrid(compiled('perlin(1, x, y, z, 1, 0, 0.5) > 0'), 4)
  expect('failure' in grid && grid.failure).toContain('1 to 30 octaves')
})
