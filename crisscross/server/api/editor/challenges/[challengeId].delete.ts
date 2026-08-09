export default defineEventHandler(async (event) => {
  const challengeId = getRouterParam(event, 'challengeId')
  const id = Number(challengeId)

  if (!challengeId || Number.isNaN(id)) {
    throw createError({ statusCode: 400, message: 'challengeId numérique requis.' })
  }

  return deleteChallenge(id)
})
