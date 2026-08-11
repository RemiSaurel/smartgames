import type { InjectionKey } from 'vue'
import type { BoltColor, Challenge, ChallengeLevel, FaceDir, Placement } from '~/utils/types'
import { computed, reactive, ref } from 'vue'
import { cycleHoleColor } from '~/utils/colorCycle'
import { BOLT_COUNTS, HOLES } from '~/utils/geometry'
import { solve } from '~/utils/solver'

export type BuilderStatus = 'incomplete' | 'no-faces' | 'unique' | 'none' | 'multiple'

/**
 * All the cube-editing state for one editor page: which bolts are screwed
 * where, which two faces the challenge card reveals, and whether that adds up
 * to a uniquely solvable challenge.
 *
 * A plain factory rather than a shared singleton — the state belongs to the
 * page and must never leak across requests during SSR. The page creates it
 * once and provides it under `ChallengeBuilderKey`; the side panels inject it
 * instead of threading a dozen props through.
 */
export function useChallengeBuilder() {
  const placements = reactive<Record<string, BoltColor>>({})
  const selectedFaces = ref<FaceDir[]>([])
  const level = ref<ChallengeLevel>('starter')
  const solveError = ref<string | null>(null)
  /** Set on every edit so panels can drop their "saved!" confirmation. */
  const revision = ref(0)

  function touch() {
    revision.value++
    solveError.value = null
  }

  const placedCount = computed(() => Object.keys(placements).length)

  const remainingCounts = computed(() => {
    const counts = { ...BOLT_COUNTS }
    for (const color of Object.values(placements)) counts[color]--
    return counts
  })

  function toggleFace(face: FaceDir) {
    const idx = selectedFaces.value.indexOf(face)
    if (idx !== -1) {
      selectedFaces.value = selectedFaces.value.filter(f => f !== face)
    }
    else if (selectedFaces.value.length < 2) {
      selectedFaces.value = [...selectedFaces.value, face]
    }
    else {
      // Replace the oldest pick so there are always at most 2 selected.
      selectedFaces.value = [selectedFaces.value[1]!, face]
    }
    touch()
  }

  function onHoleClick(holeId: string) {
    const next = cycleHoleColor(placements, holeId)
    if (next) placements[holeId] = next
    else delete placements[holeId]
    touch()
  }

  function clearAll() {
    for (const key of Object.keys(placements)) delete placements[key]
    touch()
  }

  /** Keeps the bolts already placed and lets the solver fill every remaining
   * hole with one physically valid packing (respecting channel overlaps and
   * the 4/4/5 bolt counts) — sparing the user from placing all 13 by hand. */
  function findSolution() {
    const given: Placement[] = Object.entries(placements).map(([holeId, color]) => ({ holeId, color }))
    const [solution] = solve(given, [], { limit: 1 })
    if (!solution) {
      solveError.value = 'Aucune solution possible avec ces boulons déjà posés.'
      return
    }
    touch()
    for (const key of Object.keys(placements)) delete placements[key]
    for (const { holeId, color } of solution) placements[holeId] = color
  }

  const shownHoleIds = computed(() => {
    if (selectedFaces.value.length !== 2) return []
    return HOLES.filter(h => selectedFaces.value.includes(h.face)).map(h => h.id)
  })

  const derivedGiven = computed<Placement[]>(() =>
    shownHoleIds.value
      .filter(id => placements[id])
      .map(id => ({ holeId: id, color: placements[id]! })),
  )

  const derivedMustStayEmpty = computed<string[]>(() =>
    shownHoleIds.value.filter(id => !placements[id]),
  )

  const status = computed<BuilderStatus>(() => {
    if (placedCount.value !== 13) return 'incomplete'
    if (selectedFaces.value.length !== 2) return 'no-faces'
    const solutions = solve(derivedGiven.value, derivedMustStayEmpty.value, { limit: 2 })
    return solutions.length === 1 ? 'unique' : solutions.length === 0 ? 'none' : 'multiple'
  })

  const canSave = computed(() => status.value === 'unique')

  /** Loads an existing challenge back onto the cube for editing. */
  function loadFrom(challenge: Challenge) {
    for (const key of Object.keys(placements)) delete placements[key]
    for (const { holeId, color } of challenge.solution) placements[holeId] = color
    selectedFaces.value = [...challenge.shownFaces]
    level.value = challenge.level
    touch()
  }

  /** The challenge currently drawn on the cube, or null when it isn't
   * uniquely solvable. Both sinks — the browser's own library and the
   * official catalogue — consume exactly this. */
  function toChallenge(id: number): Challenge | null {
    if (!canSave.value) return null
    return {
      id,
      level: level.value,
      shownFaces: [...selectedFaces.value],
      given: derivedGiven.value,
      mustStayEmpty: derivedMustStayEmpty.value,
      solution: Object.entries(placements).map(([holeId, color]) => ({ holeId, color })),
    }
  }

  return {
    placements,
    selectedFaces,
    level,
    solveError,
    revision,
    placedCount,
    remainingCounts,
    derivedGiven,
    derivedMustStayEmpty,
    status,
    canSave,
    toggleFace,
    onHoleClick,
    clearAll,
    findSolution,
    loadFrom,
    toChallenge,
  }
}

export type ChallengeBuilder = ReturnType<typeof useChallengeBuilder>

export const ChallengeBuilderKey: InjectionKey<ChallengeBuilder> = Symbol('challengeBuilder')

/** Injects the builder provided by the editor page. Throws rather than
 * returning undefined: a panel outside the editor is a programming error. */
export function useInjectedChallengeBuilder(): ChallengeBuilder {
  const builder = inject(ChallengeBuilderKey)
  if (!builder) throw new Error('useInjectedChallengeBuilder() must be used inside the editor page.')
  return builder
}
