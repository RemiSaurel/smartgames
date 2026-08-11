import { timingSafeEqualString } from '../../utils/timingSafeEqual'

/** Delay applied to every rejected attempt. Workers bill CPU time, not wall
 * time, so this costs nothing and removes the point of hammering the route. */
const FAILURE_DELAY_MS = 600

export default defineEventHandler(async (event) => {
  // The event must be passed: on Workers, environment overrides are applied
  // per request, so a bare `useRuntimeConfig()` reads the build-time defaults.
  const { adminPassword } = useRuntimeConfig(event)

  // Fail closed. Without this, an unconfigured deployment would accept the
  // empty password, which is the worst possible default.
  if (!adminPassword || adminPassword.length < 12) {
    throw createError({ statusCode: 500, message: 'Authentification non configurée sur ce serveur.' })
  }

  const body = await readBody<{ password?: unknown }>(event)
  const submitted = typeof body?.password === 'string' ? body.password : ''

  if (!(await timingSafeEqualString(submitted, adminPassword))) {
    await new Promise(resolve => setTimeout(resolve, FAILURE_DELAY_MS))
    throw createError({ statusCode: 401, message: 'Mot de passe incorrect.' })
  }

  await setUserSession(event, { user: { role: 'admin' } })
  return { ok: true }
})
