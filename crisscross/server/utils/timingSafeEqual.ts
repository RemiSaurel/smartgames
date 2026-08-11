/**
 * Constant-time string comparison. Hashing both sides first makes the byte
 * comparison independent of the inputs' lengths, and relies only on Web
 * Crypto so it behaves identically on Cloudflare Workers and in Node dev —
 * unlike `crypto.subtle.timingSafeEqual`, which is a Cloudflare extension.
 */
export async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ])

  const bytesA = new Uint8Array(hashA)
  const bytesB = new Uint8Array(hashB)
  let diff = 0
  for (let i = 0; i < bytesA.length; i++) diff |= bytesA[i]! ^ bytesB[i]!
  return diff === 0
}
