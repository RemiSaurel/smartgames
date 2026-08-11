/** Removes an official challenge for good — the bundled defaults only come
 * back if the store has never been written to.
 * Guarded by `server/middleware/01.admin-guard.ts`. */
export default defineEventHandler(async (event) => {
  const challengeId = getRouterParam(event, 'challengeId')
  const id = Number(challengeId)

  if (!challengeId || Number.isNaN(id)) {
    throw createError({ statusCode: 400, message: 'challengeId numérique requis.' })
  }

  return deleteChallenge(id)
})
