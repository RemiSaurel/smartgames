import { BOLT_COUNTS, CubeState, HOLES, applyPlacements } from './geometry'
import type { BoltColor, Placement } from './types'

const TOTAL_BOLTS = BOLT_COUNTS.red + BOLT_COUNTS.yellow + BOLT_COUNTS.blue
const COLOR_TRY_ORDER: BoltColor[] = ['red', 'yellow', 'blue']

export interface SolveOptions {
  /** Stop searching once this many solutions have been found (default 2 —
   * enough to prove "not unique" without enumerating everything). */
  limit?: number
}

/**
 * Finds solutions that fit all remaining bolts into the cube given some
 * bolts already screwed in (`given`, locked) and some holes forced empty
 * (`mustStayEmpty`). Returns up to `limit` full 13-bolt solutions.
 *
 * Backtracks hole-by-hole: each node decides one hole (a colour that fits,
 * or left empty). The hole decided next is always the most constrained one
 * (fewest placeable colours), which prunes dead branches early, and a hole
 * may only be left empty while enough undecided holes remain to place all
 * the bolts still owed.
 */
export function solve(
  given: Placement[],
  mustStayEmpty: string[],
  options: SolveOptions = {},
): Placement[][] {
  const limit = options.limit ?? 2
  const lockedIds = new Set([...given.map(p => p.holeId), ...mustStayEmpty])
  const freeHoles = HOLES.filter(h => !lockedIds.has(h.id)).map(h => h.id)

  const state = new CubeState()
  applyPlacements(state, given)

  const solutions: Placement[][] = []
  const decided = new Set<string>()

  function backtrack(): void {
    if (solutions.length >= limit) return

    const remainingNeeded = TOTAL_BOLTS - state.placementCount
    if (remainingNeeded === 0) {
      // All 13 bolts placed; every hole still undecided is simply left empty.
      solutions.push(state.toPlacements())
      return
    }
    const remainingSlots = freeHoles.length - decided.size
    if (remainingNeeded > remainingSlots) return // dead end: not enough holes left

    // Most-constrained hole first (fewest placeable colours).
    let holeId = ''
    let bestOptions = 4
    for (const id of freeHoles) {
      if (decided.has(id)) continue
      let n = 0
      for (const color of COLOR_TRY_ORDER) {
        if (state.canPlace(id, color)) n++
      }
      if (n < bestOptions) {
        bestOptions = n
        holeId = id
        if (n === 0) break
      }
    }

    decided.add(holeId)
    for (const color of COLOR_TRY_ORDER) {
      if (!state.canPlace(holeId, color)) continue
      state.place(holeId, color)
      backtrack()
      state.remove(holeId)
      if (solutions.length >= limit) {
        decided.delete(holeId)
        return
      }
    }
    // Leaving this hole empty is only viable if the undecided holes after it
    // can still fit everything still owed.
    if (remainingNeeded < remainingSlots) backtrack()
    decided.delete(holeId)
  }

  backtrack()
  return solutions
}

/** Convenience wrapper: true iff the given constraints admit exactly one solution. */
export function hasUniqueSolution(given: Placement[], mustStayEmpty: string[]): boolean {
  return solve(given, mustStayEmpty, { limit: 2 }).length === 1
}
