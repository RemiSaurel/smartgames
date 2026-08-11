/**
 * Core domain types for the CrissCross cube puzzle.
 *
 * The cube is a 3×3×3 grid of 27 unit cells. Each of its 6 faces carries a
 * dice-pip hole pattern (1 to 6 holes). A hole is the entry point of a
 * straight 3-cell-deep channel running along that face's inward normal.
 * A bolt screwed into a hole occupies `length` cells starting at depth 0
 * (the surface) going inward.
 */

export type FaceDir = 'N' | 'S' | 'E' | 'W' | 'U' | 'D'

export type BoltColor = 'red' | 'yellow' | 'blue'

/** A cell coordinate in the 3×3×3 grid, each axis in [0, 2]. */
export type Vec3 = readonly [number, number, number]

export interface Hole {
  /** Stable id, e.g. "N-0-2" (face, row, col). */
  id: string
  face: FaceDir
  /** Row within the face-local 3×3 grid (0 = top). */
  row: 0 | 1 | 2
  /** Column within the face-local 3×3 grid (0 = left). */
  col: 0 | 1 | 2
  /** The 3 cells this hole's channel occupies, ordered from the surface (depth 0) inward. */
  cells: readonly [Vec3, Vec3, Vec3]
}

export interface Placement {
  holeId: string
  color: BoltColor
}

export type ChallengeLevel = 'starter' | 'junior' | 'expert' | 'master' | 'wizard'

export interface Challenge {
  id: number
  level: ChallengeLevel
  /** Faces fully shown (given + must-stay-empty) on the challenge card. */
  shownFaces: FaceDir[]
  /** Bolts pre-screwed in and locked for this challenge. */
  given: Placement[]
  /** Holes that must remain empty in the solution (white circles on the card). */
  mustStayEmpty: string[]
  /** The unique solution: all 13 bolts, computed by the solver at authoring time. */
  solution: Placement[]
}

/** A challenge without its solution — what the level picker needs, and all
 * the public listing endpoint sends. */
export type ChallengeSummary = Omit<Challenge, 'solution'>

/**
 * A challenge saved in the visitor's own browser. Local and official
 * challenges number themselves independently, so a local one carries a
 * free-form label rather than relying on its id to identify it.
 */
export interface LocalChallenge extends Challenge {
  name?: string
  createdAt: number
  updatedAt: number
}
