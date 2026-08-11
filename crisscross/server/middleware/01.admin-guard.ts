/**
 * Fail-closed guard over the whole write surface: everything under
 * /api/admin/ requires an admin session, so a new admin endpoint cannot ship
 * unauthenticated by omission. Login lives at /api/auth/login — outside this
 * prefix — so no exception list is needed, and none should ever be added.
 * (nuxt-auth-utils' own /api/_auth/session is outside the prefix too.)
 *
 * `event.path` rather than `getRequestURL()`: this runs on every request,
 * including page renders, and there is no reason to allocate a URL each time.
 * Query strings come after the path, so prefix matching stays safe.
 */
export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/admin/')) return
  await requireUserSession(event)
})
