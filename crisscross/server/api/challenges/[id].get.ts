import type { Challenge } from '../../../app/utils/types'

/** Public detail route: the full challenge, solution included — the play page
 * needs it client-side for the win check, the hints and the give-up reveal. */
export default defineEventHandler(async (event): Promise<Challenge> => {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Identifiant de défi invalide.' })
  }

  const challenge = (await readChallenges()).find(c => c.id === id)
  if (!challenge) {
    throw createError({ statusCode: 404, message: `Défi #${id} introuvable.` })
  }

  return challenge
})
