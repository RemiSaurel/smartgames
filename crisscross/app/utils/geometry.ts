import type { BoltColor, FaceDir, Hole, Placement, Vec3 } from './types'

/** Bolt length in cells, by color. Red=short, yellow=medium, blue=long. */
export const BOLT_LENGTHS: Record<BoltColor, number> = {
  red: 1,
  yellow: 2,
  blue: 3,
}

/** How many bolts of each color the box contains. 4+4+5 = 13, and
 * 4*1 + 4*2 + 5*3 = 27 — exactly the cube's cell count. Every solution
 * therefore uses all 13 bolts and fills the cube perfectly, with no
 * overlaps and no gaps. */
export const BOLT_COUNTS: Record<BoltColor, number> = {
  red: 4,
  yellow: 4,
  blue: 5,
}

export const ALL_FACES: FaceDir[] = ['N', 'S', 'E', 'W', 'U', 'D']

/**
 * Die value per face, matching the physical cube: opposite faces sum to 7,
 * and the 1-2-3 corner turns the same way as the real toy (its arrangement
 * is a mirror of a Western die, so the exact assignment matters).
 */
export const FACE_VALUES: Record<FaceDir, number> = {
  N: 1,
  S: 6,
  E: 5,
  W: 2,
  U: 3,
  D: 4,
}

/**
 * Pip layout per die value, as (row, col) in a face-local 3×3 grid
 * (row 0 = top, col 0 = left), transcribed from the real cube: 2 and 3 are
 * straight middle lines (no corners, unlike a Western die's diagonals) and
 * 6 is two full rows. Orientations match the toy through each face's frame:
 * the 2's line points at the 1/6 faces, the 3's line and the 6's rows point
 * at the 2/5 faces (the 6's rows hug its 3/4 edges).
 */
const PIP_PATTERNS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[1, 1]],
  2: [[1, 0], [1, 2]],
  3: [[1, 0], [1, 1], [1, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [2, 0], [2, 2], [1, 1]],
  6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]],
}

/**
 * The cube is a 3×3×3 grid, axes x, y, z ∈ [0, 2]. Each face has a fixed
 * right-handed outward frame (right × up = normal); a hole at face-local
 * (row, col) with depth d (0 = surface) maps to one global cell below.
 * Holes whose cells overlap share a physical channel, so `canPlace` reduces
 * to a plain cell-occupancy check. Channel depth is our own convention (the
 * toy's internals aren't documented); the visible pips and face arrangement
 * are transcribed from the real cube, and each transcribed challenge is
 * verified empirically by the solver rather than assumed correct.
 */
const FACE_TO_CELL: Record<FaceDir, (row: number, col: number, depth: number) => Vec3> = {
  N: (r, c, d) => [c, 2 - r, 2 - d],
  S: (r, c, d) => [2 - c, 2 - r, d],
  E: (r, c, d) => [2 - d, 2 - r, 2 - c],
  W: (r, c, d) => [d, 2 - r, c],
  U: (r, c, d) => [2 - c, 2 - d, 2 - r],
  D: (r, c, d) => [c, d, 2 - r],
}

export function cellKey(v: Vec3): number {
  return v[0] * 9 + v[1] * 3 + v[2]
}

function buildHoles(): Hole[] {
  const holes: Hole[] = []
  for (const face of ALL_FACES) {
    const value = FACE_VALUES[face]
    const pattern = PIP_PATTERNS[value]
    if (!pattern) throw new Error(`No pip pattern for die value ${value}`)
    for (const [row, col] of pattern) {
      const toCell = FACE_TO_CELL[face]
      const cells: [Vec3, Vec3, Vec3] = [toCell(row, col, 0), toCell(row, col, 1), toCell(row, col, 2)]
      holes.push({
        id: `${face}-${row}-${col}`,
        face,
        row: row as 0 | 1 | 2,
        col: col as 0 | 1 | 2,
        cells,
      })
    }
  }
  return holes
}

/** All 21 holes of the cube, computed once. Order is fixed (by face, then pattern order). */
export const HOLES: readonly Hole[] = buildHoles()

export const HOLES_BY_ID: ReadonlyMap<string, Hole> = new Map(HOLES.map(h => [h.id, h]))

export function getHole(holeId: string): Hole {
  const hole = HOLES_BY_ID.get(holeId)
  if (!hole) throw new Error(`Unknown hole id: ${holeId}`)
  return hole
}

/**
 * Mutable puzzle state: which holes are occupied by which bolt, and which
 * of the 27 cells are currently filled. Kept intentionally simple (plain
 * arrays/maps) since the puzzle is tiny — no need for anything fancier.
 */
export class CubeState {
  private readonly cellOwner = new Int8Array(27).fill(-1) // -1 = empty, else index into `order`
  private readonly placements = new Map<string, BoltColor>()
  private readonly order: string[] = [] // hole ids in placement order, for undo

  clone(): CubeState {
    const copy = new CubeState()
    copy.cellOwner.set(this.cellOwner)
    for (const [id, color] of this.placements) copy.placements.set(id, color)
    copy.order.push(...this.order)
    return copy
  }

  get placementCount(): number {
    return this.placements.size
  }

  getColor(holeId: string): BoltColor | undefined {
    return this.placements.get(holeId)
  }

  isPlaced(holeId: string): boolean {
    return this.placements.has(holeId)
  }

  remainingCounts(): Record<BoltColor, number> {
    const counts = { ...BOLT_COUNTS }
    for (const color of this.placements.values()) counts[color]--
    return counts
  }

  /** Cells currently occupied, as a plain array of 27 booleans (index = cellKey). */
  occupiedCells(): boolean[] {
    return Array.from(this.cellOwner, v => v !== -1)
  }

  canPlace(holeId: string, color: BoltColor): boolean {
    if (this.placements.has(holeId)) return false
    if (this.remainingCounts()[color] <= 0) return false
    const hole = getHole(holeId)
    const length = BOLT_LENGTHS[color]
    for (let d = 0; d < length; d++) {
      if (this.cellOwner[cellKey(hole.cells[d])] !== -1) return false
    }
    return true
  }

  /** Returns the ids of already-placed bolts that block this hole/color combination. */
  blockingHoleIds(holeId: string, color: BoltColor): string[] {
    const hole = getHole(holeId)
    const length = BOLT_LENGTHS[color]
    const blockers = new Set<string>()
    for (let d = 0; d < length; d++) {
      const owner = this.cellOwner[cellKey(hole.cells[d])]
      if (owner !== -1) blockers.add(this.order[owner])
    }
    return [...blockers]
  }

  place(holeId: string, color: BoltColor): void {
    if (!this.canPlace(holeId, color)) {
      throw new Error(`Cannot place ${color} bolt at ${holeId}`)
    }
    const hole = getHole(holeId)
    const length = BOLT_LENGTHS[color]
    const slot = this.order.length
    this.order.push(holeId)
    this.placements.set(holeId, color)
    for (let d = 0; d < length; d++) {
      this.cellOwner[cellKey(hole.cells[d])] = slot
    }
  }

  remove(holeId: string): void {
    const color = this.placements.get(holeId)
    if (!color) return
    const hole = getHole(holeId)
    const length = BOLT_LENGTHS[color]
    for (let d = 0; d < length; d++) {
      this.cellOwner[cellKey(hole.cells[d])] = -1
    }
    this.placements.delete(holeId)
    // Rebuild `order`/slot indices lazily by full recompute — placements are
    // rare (interactive puzzle), so simplicity wins over micro-optimizing this.
    const remaining = [...this.order].filter(id => id !== holeId)
    this.order.length = 0
    this.cellOwner.fill(-1)
    for (const id of remaining) {
      const c = this.placements.get(id)!
      const h = getHole(id)
      const len = BOLT_LENGTHS[c]
      const slot = this.order.length
      this.order.push(id)
      for (let d = 0; d < len; d++) this.cellOwner[cellKey(h.cells[d])] = slot
    }
  }

  toPlacements(): Placement[] {
    return [...this.placements.entries()].map(([holeId, color]) => ({ holeId, color }))
  }

  /** All 13 bolts placed. Since total bolt volume exactly equals the cube's
   * 27 cells, this is equivalent to every cell being filled with no
   * overlaps — a full house is automatically a perfect, valid packing. */
  isSolved(): boolean {
    return this.placements.size === BOLT_COUNTS.red + BOLT_COUNTS.yellow + BOLT_COUNTS.blue
  }
}

export function applyPlacements(state: CubeState, placements: Placement[]): void {
  for (const { holeId, color } of placements) state.place(holeId, color)
}
