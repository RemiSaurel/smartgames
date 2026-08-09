import { describe, expect, it } from 'vitest'
import { CubeState, HOLES } from '../app/utils/geometry'
import { solve } from '../app/utils/solver'
import type { Placement } from '../app/utils/types'

describe('solver', () => {
  it('the empty cube (no constraints) has at least one valid full packing', () => {
    const solutions = solve([], [], { limit: 1 })
    expect(solutions.length).toBe(1)
    expect(solutions[0]).toHaveLength(13)
  })

  it('a found solution replays cleanly in a different placement order', () => {
    const [solution] = solve([], [], { limit: 1 })
    const shuffled = [...solution].reverse()
    const state = new CubeState()
    for (const { holeId, color } of shuffled) {
      expect(state.canPlace(holeId, color)).toBe(true)
      state.place(holeId, color)
    }
    expect(state.isSolved()).toBe(true)
  })

  it('respects given (locked) placements and mustStayEmpty holes', () => {
    // Pick a genuinely compatible pair from a real solution — not every
    // arbitrary hole combination is simultaneously satisfiable (e.g. two
    // holes whose channels share a cell), so derive them from a known-good
    // full packing instead of guessing.
    const [reference] = solve([], [], { limit: 1 })
    const placedHoleIds = new Set(reference.map(p => p.holeId))
    const given: Placement[] = [reference[0]]
    const mustStayEmpty = [HOLES.find(h => !placedHoleIds.has(h.id))!.id]
    const solutions = solve(given, mustStayEmpty, { limit: 2 })
    expect(solutions.length).toBeGreaterThan(0)
    for (const solution of solutions) {
      expect(solution).toContainEqual(given[0])
      expect(solution.some(p => p.holeId === mustStayEmpty[0])).toBe(false)
    }
  })

  it('reports more than one solution as not unique when under-constrained', () => {
    const solutions = solve([], [], { limit: 2 })
    expect(solutions.length).toBe(2) // the empty cube is nowhere near uniquely constrained
  })

  it('finds a completion when the given bolts are a real subset of a known solution', () => {
    // Regression test: a full solution's placements restricted to any subset
    // of holes must still be completable (by replaying the rest) — this
    // caught a bug where the search dropped a solution whenever all 13
    // bolts were placed before every free hole had been visited.
    const [reference] = solve([], [], { limit: 1 })
    for (const face of ['N', 'S', 'E', 'W', 'U', 'D']) {
      const shownIds = new Set(HOLES.filter(h => h.face === face).map(h => h.id))
      const given = reference.filter(p => shownIds.has(p.holeId))
      const mustStayEmpty = [...shownIds].filter(id => !reference.some(p => p.holeId === id))
      const solutions = solve(given, mustStayEmpty, { limit: 1 })
      expect(solutions.length).toBe(1)
    }
  })

  it('reports zero solutions for a contradictory setup', () => {
    // Lock every hole as "must stay empty" — nothing can be placed at all.
    const allHoleIds = HOLES.map(h => h.id)
    const solutions = solve([], allHoleIds, { limit: 1 })
    expect(solutions.length).toBe(0)
  })
})
