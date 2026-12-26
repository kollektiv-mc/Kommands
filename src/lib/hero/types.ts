import type { Field, Vec3 } from './voxels'

/** A chip a tile grows: a component, a tag, a selector filter. */
export interface HeroChip {
  name: string
  value: string
  /** Drawn with a dropdown chevron. */
  dropdown?: boolean
}

/** The command's own word, typed and never a tile: `/give`, `/effect give`. */
export interface HeroLiteral {
  kind: 'literal'
  text: string
}

/** An argument: typed, then moved into the tile that edits it. */
export interface HeroArg {
  kind: 'arg'
  /** The tile's label. Absent on `/execute`, whose steps carry their keyword instead. */
  label?: string
  /** What the control shows, and the head of what is typed. */
  value: string
  /** Typed after `value`, and shown on the tile as chips instead. */
  raw?: string
  dropdown?: boolean
  stepper?: boolean
  /** A colour swatch in the control: a fixed colour, or the shape's block colour. */
  swatch?: string | 'block'
  chips?: readonly HeroChip[]
  /** The add button under the chips, e.g. `Add component`. */
  add?: string
  /** `/execute`: the step's keyword, typed before `value`. */
  keyword?: string
  /** Not typed with the rest: it slots in above `run` once the steps are laid out. */
  late?: boolean
  /** Typed onto the value afterwards, on its step. */
  append?: string
}

export type HeroPart = HeroLiteral | HeroArg

/** A number a gizmo drag moves, or text that folds to an ellipsis. */
export type ExprPiece = string | { param: string } | { fold: string }

export type ShapeState = Record<string, number>

/** Which gizmo a drag holds: the vertical one (`top`) or the horizontal one (`side`). */
export type Handle = 'top' | 'side'

/** A `//generate` structure the hero builds and drags. */
export interface HeroShape {
  block: string
  /** The block's colour in the preview, `#rrggbb`. */
  colour: string
  /** Blocks along each axis of the selection. */
  n: number
  yaw: number
  init: ShapeState
  field: (s: ShapeState) => Field
  expr: (s: ShapeState) => readonly ExprPiece[]
  /** Where each gizmo sits, in selection space. */
  handles: Partial<Record<Handle, (s: ShapeState) => Vec3>>
  /** Each drag: the parameter, the value it ends on, and the gizmo that moves it. */
  drags: readonly (readonly [string, number, Handle])[]
  /** Draw a ring at the top gizmo's height, of radius `R`. */
  ring?: boolean
  /**
   * A second object, added and then switched to cut. `state.obj` is 0 before it is
   * added, 1 once added and 2 once cut.
   */
  object?: {
    name: 'Sphere' | 'Cylinder' | 'Box'
    base: (s: ShapeState) => Field
    field: (s: ShapeState) => Field
  }
}

/** One command of the hero's loop. */
export interface HeroCommand {
  /** Its tiles share rows, stand one under another as steps, or have a 3D view beside them. */
  layout: 'tiles' | 'steps' | 'shape'
  parts: readonly HeroPart[]
}

/** One command of the loop and its variations; the loop never plays it twice in a row. */
export type HeroSlot = readonly HeroCommand[]
