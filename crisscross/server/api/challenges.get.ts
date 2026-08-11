import type { ChallengeSummary } from '../../app/utils/types'

/** Public listing for the level picker: everything but `solution`, which is
 * dead weight here — the play page fetches the full challenge it needs. */
export default defineEventHandler(async (): Promise<ChallengeSummary[]> => {
  const challenges = await readChallenges()
  return challenges.map(({ solution, ...summary }) => summary)
})
