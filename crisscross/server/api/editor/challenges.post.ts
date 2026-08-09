import { solve } from '../../../app/utils/solver'
import type { Challenge } from '../../../app/utils/types'

function isValidChallenge(body: unknown): body is Challenge {
  if (!body || typeof body !== 'object') return false
  const c = body as Partial<Challenge>
  return (
    typeof c.id === 'number'
    && typeof c.level === 'string'
    && Array.isArray(c.shownFaces)
    && Array.isArray(c.given)
    && Array.isArray(c.mustStayEmpty)
    && Array.isArray(c.solution)
  )
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  if (!isValidChallenge(body)) {
    throw createError({ statusCode: 400, message: 'Corps de requête invalide : Challenge attendu.' })
  }

  const solutions = solve(body.given, body.mustStayEmpty, { limit: 2 })
  if (solutions.length !== 1) {
    throw createError({
      statusCode: 422,
      message: solutions.length === 0
        ? 'Aucune solution possible avec ce placement donné/vide — le défi ne peut pas être enregistré.'
        : 'Ce placement donné/vide admet plusieurs solutions — le défi ne peut pas être enregistré.',
    })
  }

  const challenges = await upsertChallenge({ ...body, solution: solutions[0] })
  setResponseStatus(event, 201)
  return challenges
})
