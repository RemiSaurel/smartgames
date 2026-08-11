/** The full official catalogue, solutions included — backs the admin export
 * button. Guarded by `server/middleware/01.admin-guard.ts`. */
export default defineEventHandler(async () => {
  return readChallenges()
})
