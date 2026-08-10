import type { Challenge } from '../../app/utils/types'
import { DEFAULT_CHALLENGES } from './defaultChallenges'

const STORAGE_KEY = 'challenges.json'

async function readStoredChallenges(): Promise<Challenge[]> {
  const stored = await useStorage('challenges').getItem<Challenge[]>(STORAGE_KEY)
  return stored ?? []
}

/** Always includes the 3 default challenges, re-adding any that were
 * deleted or are missing from the data file — they must stay available
 * out of the box regardless of edits made in the editor. */
export async function readChallenges(): Promise<Challenge[]> {
  const stored = await readStoredChallenges()
  const missingDefaults = DEFAULT_CHALLENGES.filter(d => !stored.some(c => c.id === d.id))
  if (missingDefaults.length === 0) return stored
  return [...stored, ...missingDefaults].sort((a, b) => a.id - b.id)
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
