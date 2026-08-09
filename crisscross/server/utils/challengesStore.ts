import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { Challenge } from '../../app/utils/types'
import { DEFAULT_CHALLENGES } from './defaultChallenges'

const DATA_PATH = fileURLToPath(new URL('../../data/challenges.json', import.meta.url))

async function readStoredChallenges(): Promise<Challenge[]> {
  try {
    const raw = await readFile(DATA_PATH, 'utf-8')
    return JSON.parse(raw) as Challenge[]
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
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
  await writeFile(DATA_PATH, `${JSON.stringify(sorted, null, 2)}\n`, 'utf-8')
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
