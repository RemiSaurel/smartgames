import type { Challenge } from './types'

/**
 * Downloads challenges as a plain `Challenge[]` JSON file — the same shape as
 * `data/challenges.json`. Kept deliberately unwrapped (no version envelope)
 * so a visitor's export is directly importable into the official catalogue.
 */
export function downloadChallenges(challenges: Challenge[], filenamePrefix: string): void {
  const blob = new Blob([JSON.stringify(challenges, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

/** Reads a picked JSON file into a list of candidate entries. Accepts a bare
 * array, a single object, or `{ challenges: [...] }`. Throws on invalid JSON. */
export async function readChallengeFile(file: File): Promise<unknown[]> {
  const parsed = JSON.parse(await file.text())
  if (Array.isArray(parsed)) return parsed
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.challenges)) return parsed.challenges
  return [parsed]
}
