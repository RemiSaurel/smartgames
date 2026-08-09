import type { BoltColor, Placement } from './types'
import { applyPlacements, CubeState } from './geometry'

export const COLOR_CYCLE_ORDER: BoltColor[] = ['red', 'yellow', 'blue']

/**
 * Cycles a hole through red → yellow → blue → empty, skipping any color
 * that has none left to place or that would physically overlap a bolt
 * already screwed into another hole's channel. Shared by the editor (free
 * placement) and the player (constrained by given/forbidden holes) so both
 * cycle bolts the exact same way.
 */
export function cycleHoleColor(placements: Record<string, BoltColor>, holeId: string): BoltColor | undefined {
  const current = placements[holeId]
  const others: Placement[] = Object.entries(placements)
    .filter(([id]) => id !== holeId)
    .map(([id, color]) => ({ holeId: id, color }))
  const state = new CubeState()
  applyPlacements(state, others)

  let nextIndex = current ? COLOR_CYCLE_ORDER.indexOf(current) + 1 : 0
  while (nextIndex < COLOR_CYCLE_ORDER.length && !state.canPlace(holeId, COLOR_CYCLE_ORDER[nextIndex])) nextIndex++
  return nextIndex < COLOR_CYCLE_ORDER.length ? COLOR_CYCLE_ORDER[nextIndex] : undefined
}
