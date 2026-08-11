import type { Challenge, LocalChallenge } from '~/utils/types'
import { useLocalStorage } from '@vueuse/core'
import { normalizeChallenge } from '~/utils/challengeValidation'

const STORAGE_KEY = 'crisscross:my-challenges'

export interface ImportReport {
  imported: number
  errors: string[]
}

/**
 * The visitor's own challenges, kept in their browser. No account, no server:
 * a class can create levels on shared machines without anyone being able to
 * touch the official catalogue. Export/import is how a level travels from
 * here to the official catalogue.
 */
export function useLocalChallenges() {
  const challenges = useLocalStorage<LocalChallenge[]>(STORAGE_KEY, [], {
    // Defers the storage read to onMounted: without it the server renders an
    // empty list and the client renders a full one, and Vue reports a
    // hydration mismatch.
    initOnMounted: true,
    // A hand-edited or truncated entry must not take the whole page down.
    onError: () => {},
  })

  function nextId(): number {
    return challenges.value.reduce((max, c) => Math.max(max, c.id), 0) + 1
  }

  /** Saves a challenge under `id` when given (overwrite), otherwise as a new
   * entry. Returns what was stored. */
  function save(challenge: Challenge, options: { id?: number, name?: string } = {}): LocalChallenge {
    const now = Date.now()
    const id = options.id ?? nextId()
    const existing = challenges.value.find(c => c.id === id)

    const entry: LocalChallenge = {
      ...challenge,
      id,
      name: options.name?.trim() || existing?.name,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }

    challenges.value = existing
      ? challenges.value.map(c => (c.id === id ? entry : c))
      : [...challenges.value, entry]

    return entry
  }

  function rename(id: number, name: string): void {
    challenges.value = challenges.value.map(c =>
      c.id === id ? { ...c, name: name.trim() || undefined, updatedAt: Date.now() } : c,
    )
  }

  function remove(id: number): void {
    challenges.value = challenges.value.filter(c => c.id !== id)
  }

  /**
   * Imports parsed JSON entries. Every entry goes through `normalizeChallenge`,
   * so its solution is recomputed rather than trusted — exactly what the admin
   * POST handler does server-side. Ids are kept when free and renumbered on
   * collision, so importing never silently overwrites an existing level.
   */
  function importMany(entries: unknown[]): ImportReport {
    const errors: string[] = []
    let imported = 0

    for (const entry of entries) {
      const check = normalizeChallenge(entry)
      if (!check.ok) {
        const id = (entry as Partial<Challenge> | null)?.id ?? '?'
        errors.push(`#${id} : ${check.message}`)
        continue
      }
      const taken = challenges.value.some(c => c.id === check.challenge.id)
      save(check.challenge, {
        id: taken ? nextId() : check.challenge.id,
        name: (entry as Partial<LocalChallenge>)?.name,
      })
      imported++
    }

    return { imported, errors }
  }

  return { challenges, nextId, save, rename, remove, importMany }
}
