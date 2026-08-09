import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { Challenge } from '../../app/utils/types'

const DATA_PATH = fileURLToPath(new URL('../../data/challenges.json', import.meta.url))

export async function readChallenges(): Promise<Challenge[]> {
  try {
    const raw = await readFile(DATA_PATH, 'utf-8')
    return JSON.parse(raw) as Challenge[]
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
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
