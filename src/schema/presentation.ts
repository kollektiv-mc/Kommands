import { selectorNames } from './addressing'
import type { Node, UiMetadata } from './types'

/**
 * How the form names and draws the parts of a definition. Pure, so the rules are
 * tested directly rather than through rendered markup, and shared by everything that
 * has to agree on them.
 *
 * Nothing here knows which command it is looking at. It reads the node's shape and the
 * authored metadata it is handed, the same as the renderer.
 */

type ArgumentNode = Extract<Node, { kind: 'argument' }>
type ChoiceNode = Extract<Node, { kind: 'choice' }>

/**
 * The authored presentation of an argument, found by selector.
 *
 * `ui.arguments` used to be read by the bare Brigadier name, which cannot tell apart the
 * 36 arguments `/execute` calls `scale`. A key is now a selector, exactly as a constraint
 * target is (`result/block/byte/scale`), and a bare name remains the common case. The
 * first key that names this node wins, so a more specific entry is written first.
 */
export function argumentPresentation(
  ui: UiMetadata | undefined,
  node: ArgumentNode,
  literals: readonly string[],
): { label?: string; help?: string } | undefined {
  const entries = ui?.arguments
  if (!entries) return undefined
  for (const [selector, entry] of Object.entries(entries)) {
    if (selectorNames(selector, node.name, literals)) return entry
  }
  return undefined
}

/**
 * What a keyword does, found the same way as an argument's presentation. The first
 * keyword of a command, with none above it, is the command's own name.
 */
export function keywordHelp(
  ui: UiMetadata | undefined,
  token: string,
  literals: readonly string[],
): string | undefined {
  if (literals.length === 0 && ui?.summary) return ui.summary
  for (const [selector, help] of Object.entries(ui?.keywords ?? {})) {
    if (selectorNames(selector, token, literals)) return help
  }
  return ui?.clauses?.[token]?.help
}

/**
 * What a branch of a Choice is called in its picker.
 *
 * A keyword-led branch is called by its keyword, which is the command's own word for
 * it. A branch that starts with an argument used to be "option 2", which named nothing;
 * it is now called by that argument's label, so `/effect give`'s duration reads
 * `infinite` or `seconds`.
 */
export function branchLabel(
  node: Node,
  index: number,
  ui?: UiMetadata,
  literals: readonly string[] = [],
): string {
  if (node.kind === 'literal') return node.token
  const first = node.kind === 'sequence' ? node.nodes[0] : node
  if (first?.kind === 'literal') return first.token
  if (first?.kind === 'argument') {
    return argumentPresentation(ui, first, literals)?.label?.toLowerCase() ?? first.name
  }
  return `option ${index + 1}`
}

/** What each `choiceLabel` stands for, in one sentence. */
export const CHOICE_HELP = {
  Clause: 'What this step does.',
  'Continue with': 'An optional part that can follow here.',
  Form: 'Which way of writing the command to use.',
  Command: 'Which command to write.',
  Action: 'What the command does.',
} as const

export const FLAGS_HELP = 'Switches that change how the command works.'

export const REF_HELP = 'The command to run.'

/** What the label of a Choice's row says, when nothing authored says otherwise. */
export function choiceLabel(node: ChoiceNode, inClause: boolean): keyof typeof CHOICE_HELP {
  if (inClause) return 'Clause'
  if (node.optional) return 'Continue with'
  const leads = node.nodes.map((n) =>
    n.kind === 'literal' ? n : n.kind === 'sequence' ? n.nodes[0] : undefined,
  )
  if (!leads.every((lead) => lead?.kind === 'literal')) return 'Form'
  // A keyword that starts with a slash is a command's own name (`//replace`, `/brush`),
  // so a Choice between them is a choice of command rather than of what one does.
  const commands = leads.every((lead) => lead?.kind === 'literal' && lead.token.startsWith('/'))
  return commands ? 'Command' : 'Action'
}

/** What an optional Choice with nothing selected is called among its branches. */
export const NO_BRANCH_LABEL = 'none'

export type ChoiceControl = 'segmented' | 'stack' | 'listbox'

/**
 * Whether a Choice's branches fit side by side as a segmented control, one above
 * another, or need a list.
 *
 * Visible when they are few and short, because then every option is one click away,
 * and a change of mind is another click rather than reopening a list. Measured against
 * one editor tile: what does not fit across it stacks, and `/execute`'s thirteen
 * clauses, or `on`'s eight relations, go in a list.
 */
export function choiceControl(labels: readonly string[]): ChoiceControl {
  // Every segment is as wide as the longest, so a row fits when count times the widest
  // label does: about 34 characters' worth across one editor tile, padding included.
  const widest = Math.max(0, ...labels.map((label) => label.length))
  if (labels.length * (widest + 4) <= 34) return 'segmented'
  // Up to five go one above another, every option still visible and one click away.
  if (labels.length <= 5 && widest <= 24) return 'stack'
  return 'listbox'
}

/** The rows of the editor grid a Choice's control takes (`lib/tileLayout.ts`). */
export function choiceRows(control: ChoiceControl, count: number): number {
  return control === 'stack' ? Math.ceil((count * 24 + 40) / 42) : 2
}

/**
 * Which control a closed set of values gets (`EnumEditor`). Decided once per type, at
 * registration, because the row labels the two differently: a listbox is one control
 * its label points at, a segmented control is a group of radios its label names.
 * Counted with the Default segment, so an optional argument never tips a set over
 * into the other control.
 */
export const enumControl = (values: readonly string[]) => choiceControl(['Default', ...values])

/**
 * Where a chain's last step is: the index of a Repeat whose next sibling is an
 * optional Choice of one branch, or -1. That is `/execute`'s shape, `(clause)* [run
 * <command>]`, and it is found by shape rather than by command id so the renderer
 * still never branches on which command it is drawing. The Choice is then drawn as
 * the chain's final step instead of as a row after it, where it sat outside the chain
 * it ends.
 */
export function chainTail(nodes: readonly Node[]): number {
  return nodes.findIndex((node, i) => {
    const next = nodes[i + 1]
    return (
      node.kind === 'repeat' &&
      next?.kind === 'choice' &&
      next.optional === true &&
      next.nodes.length === 1
    )
  })
}
