export type ChallengeSource = 'official' | 'local'

export interface ChallengeRef {
  source: ChallengeSource
  id: number
}

const LOCAL_PREFIX = 'perso-'

/**
 * Resolves a /play/:id route param to a catalogue plus a numeric id. The two
 * catalogues number themselves independently — official ids are the numbers
 * printed on the physical puzzle, local ones are per-browser — so the source
 * lives in the route rather than in the stored challenge. That keeps an
 * exported file publishable as-is into the official catalogue.
 */
export function parseChallengeRef(raw: string | string[] | undefined): ChallengeRef | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return null

  const isLocal = value.startsWith(LOCAL_PREFIX)
  const rawId = isLocal ? value.slice(LOCAL_PREFIX.length) : value
  // `Number` accepts '1e3', ' 1 ' and '0x1'; the route segment must be plain digits.
  if (!/^\d+$/.test(rawId)) return null

  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id <= 0) return null

  return { source: isLocal ? 'local' : 'official', id }
}

export function challengeRoute(ref: ChallengeRef): string {
  return ref.source === 'local' ? `/play/${LOCAL_PREFIX}${ref.id}` : `/play/${ref.id}`
}

/** Official challenges go by their number; local ones by the label their
 * author gave them, so a personal level never announces itself as "Défi #3"
 * next to an official #3. */
export function challengeLabel(ref: ChallengeRef, name?: string): string {
  if (ref.source === 'official') return `Défi #${ref.id}`
  return name?.trim() || `Perso #${ref.id}`
}
