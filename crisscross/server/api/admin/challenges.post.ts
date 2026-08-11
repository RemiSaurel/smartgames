import { normalizeChallenge } from '../../../app/utils/challengeValidation'

/** Creates or overwrites an official challenge. The stored object is the one
 * `normalizeChallenge` rebuilds — never the raw body — so the solution is
 * always the solver's, whatever the client sent.
 * Guarded by `server/middleware/01.admin-guard.ts`. */
export default defineEventHandler(async (event) => {
  const check = normalizeChallenge(await readBody(event))

  if (!check.ok) {
    throw createError({
      statusCode: check.reason === 'shape' ? 400 : 422,
      message: check.message,
    })
  }

  const challenges = await upsertChallenge(check.challenge)
  setResponseStatus(event, 201)
  return challenges
})
