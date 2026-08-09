<script setup lang="ts">
import type { BoltColor, Challenge } from '~/utils/types'
import { AnimatePresence, motion } from 'motion-v'
import { computed, onMounted, reactive, ref } from 'vue'
import CubeScene from '~/components/game/CubeScene.client.vue'
import { BOLT_LABEL_FR } from '~/utils/boltColors'
import { cycleHoleColor } from '~/utils/colorCycle'
import { BOLT_COUNTS } from '~/utils/geometry'

definePageMeta({ layout: false })

const TOTAL_BOLTS = BOLT_COUNTS.red + BOLT_COUNTS.yellow + BOLT_COUNTS.blue
const POP_TRANSITION = { duration: 0.2, ease: [0.23, 1, 0.32, 1] as const }

const route = useRoute()
const challengeId = computed(() => Number(route.params.id))

const loading = ref(true)
const challenge = ref<Challenge | null>(null)
const notFound = ref(false)

interface Action {
  holeId: string
  previousColor: BoltColor | undefined
  wasHinted: boolean
}

const placements = reactive<Record<string, BoltColor>>({})
const hintedHoleIds = reactive(new Set<string>())
const history = reactive<Action[]>([])
const eraseMode = ref(false)
const gaveUp = ref(false)
const confirmingGiveUp = ref(false)

/** Holes whose bolt is locked in (given, or already revealed by a hint). */
const lockedHoleIds = computed(() => {
  const given = challenge.value?.given.map(p => p.holeId) ?? []
  return new Set([...given, ...hintedHoleIds])
})
/** Holes that must stay empty (shown as white circles on the challenge card). */
const forbiddenHoleIds = computed(() => new Set(challenge.value?.mustStayEmpty ?? []))

const placedCount = computed(() => Object.keys(placements).length)
const remainingCounts = computed(() => {
  const counts = { ...BOLT_COUNTS }
  for (const color of Object.values(placements)) counts[color]--
  return counts
})

const won = computed(() =>
  !!challenge.value
  && placedCount.value === TOTAL_BOLTS
  && challenge.value.solution.every(p => placements[p.holeId] === p.color),
)
const finished = computed(() => won.value || gaveUp.value)
const hintAvailable = computed(() =>
  !finished.value && !!challenge.value?.solution.some(p => placements[p.holeId] !== p.color),
)
const canUndo = computed(() => !finished.value && history.length > 0)

function resetPlacements(c: Challenge) {
  for (const key of Object.keys(placements)) delete placements[key]
  for (const { holeId, color } of c.given) placements[holeId] = color
  hintedHoleIds.clear()
  history.length = 0
  eraseMode.value = false
  gaveUp.value = false
  confirmingGiveUp.value = false
}

/** Applies a placement change and records it so it can be undone later. */
function setPlacement(holeId: string, color: BoltColor | undefined) {
  history.push({ holeId, previousColor: placements[holeId], wasHinted: hintedHoleIds.has(holeId) })
  if (color) placements[holeId] = color
  else delete placements[holeId]
}

onMounted(async () => {
  const all = await $fetch<Challenge[]>('/api/editor/challenges')
  const found = all.find(c => c.id === challengeId.value) ?? null
  challenge.value = found
  notFound.value = !found
  if (found) resetPlacements(found)
  loading.value = false
})

function onHoleClick(holeId: string) {
  if (finished.value) return
  if (lockedHoleIds.value.has(holeId)) return

  if (eraseMode.value) {
    if (placements[holeId] === undefined) return
    setPlacement(holeId, undefined)
    return
  }
  setPlacement(holeId, cycleHoleColor(placements, holeId))
}

function toggleEraseMode() {
  eraseMode.value = !eraseMode.value
}

/** Adds the next correct bolt from the solution — the simplest possible
 * hint. It never touches holes that must stay empty, only reveals where
 * the next bolt goes. */
function nextHint() {
  if (!challenge.value || finished.value) return
  const next = challenge.value.solution.find(p => placements[p.holeId] !== p.color)
  if (!next) return
  setPlacement(next.holeId, next.color)
  hintedHoleIds.add(next.holeId)
}

/** Reverts the last placement, click or hint alike — restoring the hole's
 * previous bolt (or emptiness) and its previous locked-by-hint status. */
function undo() {
  const action = history.pop()
  if (!action) return
  if (action.previousColor) placements[action.holeId] = action.previousColor
  else delete placements[action.holeId]
  if (action.wasHinted) hintedHoleIds.add(action.holeId)
  else hintedHoleIds.delete(action.holeId)
}

function requestGiveUp() {
  if (finished.value) return
  confirmingGiveUp.value = true
}

function confirmGiveUp() {
  if (!challenge.value) return
  for (const key of Object.keys(placements)) delete placements[key]
  for (const { holeId, color } of challenge.value.solution) placements[holeId] = color
  gaveUp.value = true
  confirmingGiveUp.value = false
}

function retry() {
  if (challenge.value) resetPlacements(challenge.value)
}
</script>

<template>
  <main class="relative h-screen overflow-hidden bg-app-bg text-slate-800">
    <div v-if="loading" class="flex h-full items-center justify-center text-slate-500">
      Chargement du défi…
    </div>

    <div v-else-if="notFound" class="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 class="font-display text-2xl text-brand-700">
        Défi introuvable
      </h1>
      <p class="max-w-sm text-slate-500">
        Le défi #{{ challengeId }} n'existe pas.
      </p>
      <NuxtLink to="/play" class="action-btn bg-brand-500 text-white hover:bg-brand-600">
        ← Retour aux niveaux
      </NuxtLink>
    </div>

    <template v-else-if="challenge">
      <CubeScene
        :placements="placements"
        :locked-hole-ids="[...lockedHoleIds]"
        :forbidden-hole-ids="[...forbiddenHoleIds]"
        :interactive="!finished"
        @hole-click="onHoleClick"
      />

      <div class="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
        <NuxtLink
          to="/play"
          class="action-btn pointer-events-auto bg-white text-slate-600 ring-1 ring-black/5 hover:bg-slate-50"
        >
          ← Niveaux
        </NuxtLink>
        <div class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-black/5">
          Défi #{{ challenge.id }}
        </div>
      </div>

      <div class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-4">
        <AnimatePresence>
          <motion.div
            v-if="finished"
            key="finished"
            :initial="{ opacity: 0, scale: 0.95, y: 8 }"
            :animate="{ opacity: 1, scale: 1, y: 0 }"
            :exit="{ opacity: 0, scale: 0.97 }"
            :transition="POP_TRANSITION"
            class="pointer-events-auto flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-4 text-center shadow-lg ring-1 ring-black/5"
          >
            <p v-if="gaveUp" class="font-display text-lg text-brand-700">
              Voici la solution
            </p>
            <p v-else class="font-display text-lg text-emerald-600">
              Bravo, défi résolu ! 🎉
            </p>
            <div class="flex gap-2">
              <button class="action-btn bg-slate-100 text-slate-700 hover:bg-slate-200" @click="retry">
                Réessayer
              </button>
              <NuxtLink to="/play" class="action-btn bg-brand-500 text-white hover:bg-brand-600">
                Niveaux
              </NuxtLink>
            </div>
          </motion.div>

          <motion.div
            v-else-if="confirmingGiveUp"
            key="confirm"
            :initial="{ opacity: 0, scale: 0.95, y: 8 }"
            :animate="{ opacity: 1, scale: 1, y: 0 }"
            :exit="{ opacity: 0, scale: 0.97 }"
            :transition="POP_TRANSITION"
            class="pointer-events-auto flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5"
          >
            <p class="text-sm text-slate-600">
              Révéler la solution ?
            </p>
            <button class="action-btn bg-rose-500 text-white hover:bg-rose-600" @click="confirmGiveUp">
              Oui
            </button>
            <button class="action-btn bg-slate-100 text-slate-700 hover:bg-slate-200" @click="confirmingGiveUp = false">
              Annuler
            </button>
          </motion.div>

          <motion.div
            v-else
            key="hud"
            :initial="{ opacity: 0, y: 8 }"
            :animate="{ opacity: 1, y: 0 }"
            :exit="{ opacity: 0 }"
            :transition="POP_TRANSITION"
            class="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5"
          >
            <div class="flex items-center gap-2 text-sm font-semibold">
              <span class="flex items-center gap-1" :title="BOLT_LABEL_FR.red">
                <span class="h-2.5 w-2.5 rounded-full bg-bolt-red" />
                {{ remainingCounts.red }}
              </span>
              <span class="flex items-center gap-1" :title="BOLT_LABEL_FR.yellow">
                <span class="h-2.5 w-2.5 rounded-full bg-bolt-yellow" />
                {{ remainingCounts.yellow }}
              </span>
              <span class="flex items-center gap-1" :title="BOLT_LABEL_FR.blue">
                <span class="h-2.5 w-2.5 rounded-full bg-bolt-blue" />
                {{ remainingCounts.blue }}
              </span>
              <span class="text-slate-400">
                · {{ placedCount }}/{{ TOTAL_BOLTS }}
              </span>
            </div>

            <div class="h-6 w-px bg-slate-200" />

            <button
              class="action-btn bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="!canUndo"
              @click="undo"
            >
              ↩️ Retour
            </button>
            <button
              class="action-btn"
              :class="eraseMode ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
              @click="toggleEraseMode"
            >
              🧽 Gomme
            </button>

            <div class="h-6 w-px bg-slate-200" />

            <button
              class="action-btn bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="!hintAvailable"
              @click="nextHint"
            >
              💡 Indice
            </button>
            <button class="action-btn bg-slate-100 text-slate-700 hover:bg-slate-200" @click="requestGiveUp">
              Abandonner
            </button>
          </motion.div>
        </AnimatePresence>
      </div>
    </template>
  </main>
</template>

<style scoped>
.action-btn {
  border-radius: 9999px;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  transition: background-color 150ms ease, box-shadow 150ms ease, transform 150ms ease-out;
}

.action-btn:active {
  transform: scale(0.97);
}
</style>
