import type { BoltColor, Challenge, ChallengeLevel, FaceDir, Placement } from './types'
import { ALL_FACES, HOLES_BY_ID } from './geometry'
import { solve } from './solver'

export const CHALLENGE_LEVELS: ChallengeLevel[] = ['starter', 'junior', 'expert', 'master', 'wizard']

const BOLT_COLORS: BoltColor[] = ['red', 'yellow', 'blue']

export type ChallengeRejection = 'shape' | 'impossible' | 'none' | 'multiple'

export type ChallengeCheck =
  | { ok: true, challenge: Challenge }
  | { ok: false, reason: ChallengeRejection, message: string }

function reject(reason: ChallengeRejection, message: string): ChallengeCheck {
  return { ok: false, reason, message }
}

function isKnownHoleId(value: unknown): value is string {
  return typeof value === 'string' && HOLES_BY_ID.has(value)
}

function parsePlacements(value: unknown): Placement[] | null {
  if (!Array.isArray(value)) return null
  const seen = new Set<string>()
  const placements: Placement[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') return null
    const { holeId, color } = entry as Partial<Placement>
    if (!isKnownHoleId(holeId)) return null
    if (!BOLT_COLORS.includes(color as BoltColor)) return null
    if (seen.has(holeId)) return null
    seen.add(holeId)
    placements.push({ holeId, color: color as BoltColor })
  }
  return placements
}

/**
 * Single source of truth for "is this a valid challenge": checks the shape,
 * recomputes `solution` from given/mustStayEmpty and rejects anything that
 * isn't uniquely solvable.
 *
 * Used by the editor's save gate, the localStorage import path and the admin
 * POST handler alike — the client-side check and the server-side check must
 * not be able to drift apart. Any `solution` on the input is ignored: it is
 * always derived here, so a hand-edited import file cannot smuggle a wrong one in.
 */
export function normalizeChallenge(input: unknown): ChallengeCheck {
  if (!input || typeof input !== 'object') {
    return reject('shape', 'Défi invalide : objet attendu.')
  }
  const c = input as Partial<Challenge>

  if (typeof c.id !== 'number' || !Number.isInteger(c.id) || c.id <= 0) {
    return reject('shape', 'Défi invalide : « id » doit être un entier positif.')
  }
  if (!CHALLENGE_LEVELS.includes(c.level as ChallengeLevel)) {
    return reject('shape', `Défi invalide : « level » doit être parmi ${CHALLENGE_LEVELS.join(', ')}.`)
  }
  if (
    !Array.isArray(c.shownFaces)
    || c.shownFaces.length !== 2
    || c.shownFaces.some(f => !ALL_FACES.includes(f as FaceDir))
    || c.shownFaces[0] === c.shownFaces[1]
  ) {
    return reject('shape', 'Défi invalide : « shownFaces » doit contenir 2 faces distinctes.')
  }

  const given = parsePlacements(c.given)
  if (!given) {
    return reject('shape', 'Défi invalide : « given » doit lister des boulons (trou connu + couleur) sans doublon.')
  }
  if (!Array.isArray(c.mustStayEmpty) || c.mustStayEmpty.some(id => !isKnownHoleId(id))) {
    return reject('shape', 'Défi invalide : « mustStayEmpty » doit lister des identifiants de trous connus.')
  }
  const mustStayEmpty = [...new Set(c.mustStayEmpty as string[])]
  const givenIds = new Set(given.map(p => p.holeId))
  if (mustStayEmpty.some(id => givenIds.has(id))) {
    return reject('shape', 'Défi invalide : un trou ne peut pas être à la fois donné et laissé vide.')
  }

  // `solve` places the given bolts eagerly and throws on a physically
  // impossible start (two bolts sharing a cell, more bolts than the box holds).
  let solutions: Placement[][]
  try {
    solutions = solve(given, mustStayEmpty, { limit: 2 })
  }
  catch {
    return reject('impossible', 'Défi invalide : les boulons donnés ne tiennent pas ensemble dans le cube.')
  }

  if (solutions.length === 0) {
    return reject('none', 'Aucune solution possible avec ce placement donné/vide — le défi ne peut pas être enregistré.')
  }
  if (solutions.length > 1) {
    return reject('multiple', 'Ce placement donné/vide admet plusieurs solutions — le défi ne peut pas être enregistré.')
  }

  return {
    ok: true,
    challenge: {
      id: c.id,
      level: c.level as ChallengeLevel,
      shownFaces: [...c.shownFaces] as FaceDir[],
      given,
      mustStayEmpty,
      solution: solutions[0]!,
    },
  }
}
