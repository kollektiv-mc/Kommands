import type { SerializeContext } from '../data/versions/types'
import type { ComponentType } from 'react'

/**
 * The command definition schema. Authoritative spec: docs/command-schema.md.
 *
 * A command is data. The renderer walks this tree and never learns which command it
 * is rendering — if one appears to need custom component logic, the schema is missing
 * something, and the fix is to extend the schema rather than special-case the command.
 */

// ── Argument types ──────────────────────────────────────────────────────────

/**
 * A key into the argument-type registry.
 *
 * Deliberately a plain string rather than a closed union: the registry is extended by
 * registration, and a closed union here would mean every new type edits this file.
 * `isArgumentTypeKey` at the registry boundary is what turns an unknown key into an
 * error.
 */
export type ArgumentTypeKey = string

export interface Diagnostic {
  /** Always a warning. Validation never blocks output — the user decides. */
  severity: 'warning'
  message: string
}

export interface EditorProps<T = unknown> {
  value: T
  onChange: (next: T) => void
  /**
   * The id the argument's `<label htmlFor>` points at, for an editor that is one
   * control. The editor puts it on that control. Absent when an editor is rendered
   * outside the form, as a test fixture or inside another editor.
   *
   * Labelled by id rather than by wrapping. A wrapping label labels only its first
   * labelable descendant, which for a stepper is the step-down button, and a click on
   * anything inside it that is not a control clicks that control too.
   */
  id?: string
  /** The id of the argument's help and warnings, for `aria-describedby`. */
  describedBy?: string
  options: Readonly<Record<string, unknown>>
  /** Warnings for this argument. Rendered alongside the editor, never instead of it. */
  diagnostics: readonly Diagnostic[]
  /**
   * Traits and registries for the target version.
   *
   * An editor that offers game values — an item picker, an enchantment list — must
   * read them from here rather than hold a list of its own, for the same reason a
   * serializer must: the values are versioned, and a component that knew them would
   * be wrong for every version but one. It is the same object the serializer is
   * handed, so it carries no version id to compare against either.
   */
  ctx: SerializeContext
}

export type ArgumentOptions = Readonly<Record<string, unknown>>

export interface ArgumentType<T = unknown> {
  key: ArgumentTypeKey
  editor: ComponentType<EditorProps<T>>
  /** Turns a value into command text. Reads traits from ctx; never a version number. */
  serialize: (value: T, ctx: SerializeContext) => string
  /** Returns warnings. Never throws, never blocks. Reads registries from ctx. */
  validate: (value: T, options: ArgumentOptions, ctx: SerializeContext) => Diagnostic[]
  defaultValue: (options: ArgumentOptions) => T
  /**
   * How the argument's label reaches the editor. `'control'`, the default, is an
   * editor that is one field: the label points at it by `id`. `'group'` is an editor
   * of several fields (an item and its components, a text component): the renderer
   * wraps it in a group the label names, and each field inside names itself.
   */
  labelling?: 'control' | 'group'
  /**
   * The rows of the editor grid this argument's tile takes (`lib/tileLayout.ts`): 2,
   * the default, is a label and one line of control. An editor of several lines says
   * how many it needs, so the layout is decided from the definition rather than by
   * measuring a form that is still rendering.
   */
  tile?: number
  /**
   * The editor needs the sheet's full width, as a message does: its tile takes a band
   * across every column, below them.
   */
  wideTile?: boolean
}

/**
 * An ArgumentType with its value parameter erased.
 *
 * The registry has to hold types over different value shapes in one map, and the
 * value tree really is `unknown` at runtime, so erasure is honest rather than a
 * workaround. TypeScript has no existential type to express "some T", which is why
 * this is a separate interface rather than `ArgumentType<unknown>` — the latter is
 * not a supertype, because `serialize` takes its value contravariantly.
 *
 * The safety given up is recovered by construction: a value for a key is only ever
 * produced by the editor and consumed by the serializer of the *same* entry, which
 * `defineArgumentType` pairs at the definition site. Consumers see `unknown` and need
 * no casts of their own.
 */
export interface ErasedArgumentType {
  key: ArgumentTypeKey
  editor: ComponentType<{
    value: unknown
    onChange: (next: unknown) => void
    id?: string
    describedBy?: string
    options: ArgumentOptions
    diagnostics: readonly Diagnostic[]
    ctx: SerializeContext
  }>
  serialize: (value: unknown, ctx: SerializeContext) => string
  validate: (value: unknown, options: ArgumentOptions, ctx: SerializeContext) => Diagnostic[]
  defaultValue: (options: ArgumentOptions) => unknown
  labelling?: 'control' | 'group'
  tile?: number
  wideTile?: boolean
}

// ── Nodes ───────────────────────────────────────────────────────────────────

/** A fixed token: the command name, or a subcommand keyword. */
export interface LiteralNode {
  kind: 'literal'
  token: string
}

/** A user-supplied value. */
export interface ArgumentNode {
  kind: 'argument'
  /**
   * How a rule addresses this argument. **Not** unique within a definition.
   *
   * It used to say it was, and derived skeletons never honoured that: they carry
   * Brigadier's own names, and Brigadier addresses nodes by position, so 33 of the 78
   * have a duplicate — `/execute` has 36 arguments called `scale`. What is guaranteed
   * instead is narrower and checked: a name a constraint or a preview *addresses*
   * resolves to exactly one node, by invariant 7. See `addressing.ts` for the selector
   * that disambiguates the rest.
   */
  name: string
  type: ArgumentTypeKey
  /** Passed to the editor and the validator, e.g. { min: 1 }. */
  typeOptions?: Readonly<Record<string, unknown>>
  /** Derived from Brigadier `executable` flags. */
  optional?: boolean
  /** Consumes all remaining tokens, joined with spaces. */
  variadic?: boolean
  /**
   * What the game assumes when this optional argument is left out, in the argument
   * type's own value shape.
   *
   * Written only when a later part of the same sequence is set and the argument is
   * not, because Brigadier reads arguments by position: leaving this one out would
   * shift the later value into its slot. Anywhere else an untouched optional argument
   * contributes nothing, exactly as before, and its editor shows this value as the
   * one in force.
   *
   * Never derived. Brigadier's tree carries no defaults, so every one comes from
   * `src/data/authored/defaults/` and names a value the game documents. An argument
   * without one is written as its `<name>` placeholder when a later part forces it,
   * which is a visible gap rather than a guess.
   */
  default?: unknown
}

/** Ordered children. All non-optional children must be satisfied. */
export interface SequenceNode {
  kind: 'sequence'
  nodes: Node[]
}

/** Exactly one child applies — the /execute subcommand alternatives. */
export interface ChoiceNode {
  kind: 'choice'
  nodes: Node[]
  /**
   * Whether *no* branch is also legal.
   *
   * Brigadier marks a node `executable` when the command may end there, and the
   * continuation is often literal-led — `/particle … <count>` is a whole command, and
   * `force|normal` is a tail the user may skip. `optional` on ArgumentNode cannot say
   * that, because the thing being skipped is a keyword rather than a value. Without
   * it a Choice has no empty state and falls back to its first branch, so every
   * `/difficulty` emitted `/difficulty easy` and every `/particle` ended in `force`.
   */
  optional?: boolean
}

/** Child may appear multiple times. This is how Brigadier `redirect` is represented. */
export interface RepeatNode {
  kind: 'repeat'
  node: Node
  min?: number
  max?: number
}

export interface Flag {
  /** Referenced by constraints as '-h'. */
  name: string
  /** 'h'. */
  char: string
  label: string
}

/** Boolean switches. WorldEdit only; serialised as one combined token (-hro). */
export interface FlagSetNode {
  kind: 'flagset'
  flags: Flag[]
}

/** Any command in the same dialect and version. The renderer offers a picker. */
export const REF_ANY = '@any'

/**
 * Embeds another command definition. This is /execute … run <command>.
 *
 * A Ref carries no `optional` of its own. Every Ref vanilla has is introduced by a
 * keyword — `run` — and dropping the command while keeping the keyword emits
 * `/execute … run`, which is worse than either alternative. What is optional is the
 * whole clause, keyword included, and that is a Choice with `optional` set. A Ref
 * reached but left unchosen is therefore always required, and serialises as a
 * `<command>` placeholder the way a required argument does.
 */
export interface RefNode {
  kind: 'ref'
  definitionId: string | typeof REF_ANY
}

export type Node =
  LiteralNode | ArgumentNode | SequenceNode | ChoiceNode | RepeatNode | FlagSetNode | RefNode

// ── Constraints ─────────────────────────────────────────────────────────────

export interface Constraint {
  kind: 'mutex' | 'requires' | 'range'
  /** Argument or flag selectors — see `addressing.ts`. Checked by invariant 7. */
  targets: string[]
  /** Shown to the user when violated. Constraints warn; they never block. */
  message: string
}

// ── Definitions ─────────────────────────────────────────────────────────────

export interface VersionRange {
  min: string
  max?: string
}

export interface PreviewBinding {
  module: string
  /**
   * Argument or flag selectors the module observes — see `addressing.ts`.
   *
   * Validated against the definition by invariant 7, which is what
   * `docs/adding-a-preview.md` means by "a typo fails the build rather than rendering
   * an empty canvas".
   */
  inputs: string[]
}

export interface UiMetadata {
  /** What the command does, in one sentence. The tooltip on its name. */
  summary?: string
  /**
   * Every column of the editor at twice the standard width, for a command whose tiles
   * need the room at any column count: `//generate`'s pattern rows and expression
   * beside its preview. Without it only a single column is widened, and only when it
   * holds a rich editor (`planColumns`). Presentation, so outside the fingerprint.
   */
  width?: 'wide'
  /**
   * Per-argument presentation. Derivation cannot produce these.
   *
   * Keyed by a selector, as a constraint target is (`src/schema/addressing.ts`): a
   * bare name where it names one argument, the keywords above it where it does not
   * (`result/block/byte/scale`). The first match wins, so the specific ones come first. A
   * bare name was once the only form, and it could not tell apart the 36 arguments
   * `/execute` calls `scale`.
   */
  arguments?: Record<string, { label?: string; help?: string; group?: string }>
  /**
   * Per-clause presentation, keyed by the branch's leading literal.
   *
   * `arguments` above cannot carry this: a clause is a Choice *branch*, not an
   * argument, so it has no argument name to key on. The chain editor derives a name
   * from that leading literal when nothing is authored here, which is enough to label
   * a node and too thin to explain one - `align` and `anchored` are the command's own
   * words, not a description of what they do.
   *
   * Keyed by the literal rather than by branch index because an index is a statement
   * about the definition's current shape. Skeletons are derived from mcmeta and
   * regenerated, so a branch added upstream would silently repoint every entry after
   * it; the token moves with its branch.
   *
   * `group` is the heading the clause sits under in the chain's add menu ("Change
   * who or where"), so thirteen clauses read as three kinds of step.
   *
   * Presentation, so it is outside the structural fingerprint by design and adding
   * entries here never invalidates a saved command. See `fingerprint.ts`.
   */
  clauses?: Record<string, { label?: string; help?: string; group?: string }>
  /**
   * What each keyword does, in one sentence, for the tooltip on it in the command line.
   *
   * Keyed by a selector as `arguments` is, with the keyword as the name: `block`, or
   * `from/block` where another `block` means something else. A clause's `help` above
   * already covers its leading keyword.
   */
  keywords?: Record<string, string>
}

export interface CommandDefinition {
  /** Stable unique key: '<dialect>:<name>'. Used for routing and Ref nodes. */
  id: string
  /** Display name, e.g. '/give'. */
  label: string
  dialect: 'vanilla' | 'worldedit'
  /** 'derived' files are overwritten by pnpm gen:commands. Never hand-edit them. */
  provenance: 'derived' | 'authored'
  versions: VersionRange
  aliases?: string[]
  root: Node
  /** Cross-argument rules the tree shape cannot express. */
  constraints?: Constraint[]
  preview?: PreviewBinding
  /** Presentation metadata. Always authored. */
  ui?: UiMetadata
}
