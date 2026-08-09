import { describe, expect, it } from 'vitest'
import { BOLT_COUNTS, CubeState, HOLES, cellKey } from '../app/utils/geometry'

describe('cube geometry', () => {
  it('has exactly 21 holes (1+2+3+4+5+6 pips across 6 faces)', () => {
    expect(HOLES.length).toBe(21)
  })

  it('every hole id is unique', () => {
    const ids = new Set(HOLES.map(h => h.id))
    expect(ids.size).toBe(HOLES.length)
  })

  it('every one of the 27 cells is reachable by at least one hole channel', () => {
    const reached = new Set<number>()
    for (const hole of HOLES) {
      for (const cell of hole.cells) reached.add(cellKey(cell))
    }
    expect(reached.size).toBe(27)
  })

  it('bolt volume exactly fills the cube (13 bolts, 27 cells)', () => {
    const totalBolts = BOLT_COUNTS.red + BOLT_COUNTS.yellow + BOLT_COUNTS.blue
    expect(totalBolts).toBe(13)
    const totalLength = BOLT_COUNTS.red * 1 + BOLT_COUNTS.yellow * 2 + BOLT_COUNTS.blue * 3
    expect(totalLength).toBe(27)
  })
})

describe('CubeState', () => {
  it('places and removes a bolt, freeing its cells', () => {
    const state = new CubeState()
    const hole = HOLES[0]
    expect(state.canPlace(hole.id, 'blue')).toBe(true)
    state.place(hole.id, 'blue')
    expect(state.isPlaced(hole.id)).toBe(true)
    expect(state.remainingCounts().blue).toBe(BOLT_COUNTS.blue - 1)
    state.remove(hole.id)
    expect(state.isPlaced(hole.id)).toBe(false)
    expect(state.remainingCounts().blue).toBe(BOLT_COUNTS.blue)
  })

  it('refuses to place a second bolt in the same hole', () => {
    const state = new CubeState()
    const hole = HOLES[0]
    state.place(hole.id, 'red')
    expect(state.canPlace(hole.id, 'yellow')).toBe(false)
  })

  it('refuses to exceed the stock of a colour', () => {
    const state = new CubeState()
    const reds = HOLES.slice(0, BOLT_COUNTS.red)
    for (const h of reds) state.place(h.id, 'red')
    expect(state.remainingCounts().red).toBe(0)
    const another = HOLES.find(h => !state.isPlaced(h.id))!
    expect(state.canPlace(another.id, 'red')).toBe(false)
  })

  it('blocks a bolt whose channel overlaps an already-placed one, and reports the blocker', () => {
    // Find two distinct holes that share at least one cell somewhere along
    // their 3-deep channel — e.g. opposite ends of the same line — and note
    // how deep into `b`'s own channel that shared cell sits, so we place a
    // `b` bolt long enough to actually reach the conflict.
    let found: { a: string, b: string, bDepth: number } | undefined
    outer: for (const a of HOLES) {
      for (const b of HOLES) {
        if (a.id === b.id) continue
        const aCellKeys = new Set(a.cells.map(cellKey))
        const bDepth = b.cells.findIndex(c => aCellKeys.has(cellKey(c)))
        if (bDepth !== -1) {
          found = { a: a.id, b: b.id, bDepth }
          break outer
        }
      }
    }
    expect(found).toBeDefined()
    const state = new CubeState()
    state.place(found!.a, 'blue') // length 3, claims all of its channel's cells
    const color = found!.bDepth === 0 ? 'red' : found!.bDepth === 1 ? 'yellow' : 'blue'
    expect(state.canPlace(found!.b, color)).toBe(false)
    expect(state.blockingHoleIds(found!.b, color)).toContain(found!.a)
  })

  it('isSolved only once all 13 bolts are placed', () => {
    const state = new CubeState()
    expect(state.isSolved()).toBe(false)
  })
})
