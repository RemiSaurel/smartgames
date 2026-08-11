import type { Challenge } from '../../app/utils/types'
import { DEFAULT_CHALLENGES } from './defaultChallenges'

const STORAGE_KEY = 'challenges.json'

/** The bundled challenges are a fallback for an empty store, not an
 * invariant: once the store has been written to — including to an empty
 * array — it is authoritative, so an admin deletion actually sticks.
 * The store materialises on the first write, since every mutator reads
 * through here first. */
export async function readChallenges(): Promise<Challenge[]> {
  const stored = await useStorage('challenges').getItem<Challenge[]>(STORAGE_KEY)
  // Copied, never the DEFAULT_CHALLENGES array itself: `upsertChallenge`
  // mutates what it gets back, and module state outlives a request on Workers.
  return stored ?? [...DEFAULT_CHALLENGES]
}

export async function writeChallenges(challenges: Challenge[]): Promise<void> {
  const sorted = [...challenges].sort((a, b) => a.id - b.id)
  await useStorage('challenges').setItem(STORAGE_KEY, sorted)
}

export async function upsertChallenge(challenge: Challenge): Promise<Challenge[]> {
  const challenges = await readChallenges()
  const index = challenges.findIndex(c => c.id === challenge.id)
  if (index === -1) challenges.push(challenge)
  else challenges[index] = challenge
  await writeChallenges(challenges)
  return challenges
}

export async function deleteChallenge(id: number): Promise<Challenge[]> {
  const challenges = (await readChallenges()).filter(c => c.id !== id)
  await writeChallenges(challenges)
  return challenges
}
