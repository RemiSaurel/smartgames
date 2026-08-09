<script setup lang="ts">
import type { BoltColor, Challenge, ChallengeLevel, FaceDir, Placement } from '~/utils/types'
import { computed, onMounted, reactive, ref } from 'vue'
import CubeScene from '~/components/game/CubeScene.client.vue'
import { cycleHoleColor } from '~/utils/colorCycle'
import { ALL_FACES, BOLT_COUNTS, FACE_VALUES, HOLES } from '~/utils/geometry'
import { solve } from '~/utils/solver'

definePageMeta({ layout: false })

const LEVELS: ChallengeLevel[] = ['starter', 'junior', 'expert', 'master', 'wizard']

const placements = reactive<Record<string, BoltColor>>({})
const selectedFaces = ref<FaceDir[]>([])
const level = ref<ChallengeLevel>('starter')
const challengeId = ref(1)

const savedChallenges = ref<Challenge[]>([])
const saving = ref(false)
const saveError = ref<string | null>(null)
const saveOk = ref(false)
const solveError = ref<string | null>(null)

const importInput = ref<HTMLInputElement | null>(null)
const importing = ref(false)
const importError = ref<string | null>(null)
const importSummary = ref<string | null>(null)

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
    selectedFaces.value = [selectedFaces.value[1], face]
  }
}

function onHoleClick(holeId: string) {
  const next = cycleHoleColor(placements, holeId)
  if (next) placements[holeId] = next
  else delete placements[holeId]
  saveOk.value = false
  solveError.value = null
}

function clearAll() {
  for (const key of Object.keys(placements)) delete placements[key]
  saveOk.value = false
  solveError.value = null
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
  solveError.value = null
  saveOk.value = false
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
    .map(id => ({ holeId: id, color: placements[id] })),
)
const derivedMustStayEmpty = computed<string[]>(() =>
  shownHoleIds.value.filter(id => !placements[id]),
)

const validation = computed(() => {
  if (placedCount.value !== 13) return { status: 'incomplete' as const }
  if (selectedFaces.value.length !== 2) return { status: 'no-faces' as const }
  const solutions = solve(derivedGiven.value, derivedMustStayEmpty.value, { limit: 2 })
  return { status: solutions.length === 1 ? 'unique' as const : solutions.length === 0 ? 'none' as const : 'multiple' as const }
})

async function loadSaved() {
  savedChallenges.value = await $fetch<Challenge[]>('/api/editor/challenges')
}

function loadForEditing(challenge: Challenge) {
  clearAll()
  for (const { holeId, color } of challenge.solution) placements[holeId] = color
  selectedFaces.value = [...challenge.shownFaces]
  level.value = challenge.level
  challengeId.value = challenge.id
  saveOk.value = false
}

async function saveChallenge() {
  saveError.value = null
  saveOk.value = false
  saving.value = true
  try {
    const challenge: Challenge = {
      id: challengeId.value,
      level: level.value,
      shownFaces: selectedFaces.value,
      given: derivedGiven.value,
      mustStayEmpty: derivedMustStayEmpty.value,
      solution: Object.entries(placements).map(([holeId, color]) => ({ holeId, color })),
    }
    savedChallenges.value = await $fetch<Challenge[]>('/api/editor/challenges', {
      method: 'POST',
      body: challenge,
    })
    saveOk.value = true
  }
  catch (error: any) {
    saveError.value = error?.data?.message ?? 'Échec de l\'enregistrement.'
  }
  finally {
    saving.value = false
  }
}

async function deleteSaved(id: number) {
  savedChallenges.value = await $fetch<Challenge[]>(`/api/editor/challenges/${id}`, { method: 'DELETE' })
}

/** Downloads all saved challenges as a single JSON file, in the same shape
 * as `data/challenges.json` — ready to re-import later or commit as-is. */
function exportChallenges() {
  const blob = new Blob([JSON.stringify(savedChallenges.value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `crisscross-niveaux-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

function triggerImport() {
  importError.value = null
  importSummary.value = null
  importInput.value?.click()
}

/** Reads a JSON file of challenges and upserts each one through the same
 * save endpoint used by the editor, so shape and solution-uniqueness are
 * validated exactly as if entered by hand. */
async function onImportFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importError.value = null
  importSummary.value = null
  importing.value = true
  try {
    const parsed = JSON.parse(await file.text())
    const entries = Array.isArray(parsed) ? parsed : [parsed]

    let imported = 0
    const errors: string[] = []
    for (const entry of entries) {
      try {
        savedChallenges.value = await $fetch<Challenge[]>('/api/editor/challenges', {
          method: 'POST',
          body: entry,
        })
        imported++
      }
      catch (error: any) {
        errors.push(`#${entry?.id ?? '?'} : ${error?.data?.message ?? 'échec'}`)
      }
    }
    importSummary.value = `${imported}/${entries.length} niveau(x) importé(s).`
    if (errors.length > 0) importError.value = errors.join(' — ')
  }
  catch {
    importError.value = 'Fichier JSON invalide.'
  }
  finally {
    importing.value = false
  }
}

onMounted(loadSaved)
</script>

<template>
  <div class="grid h-screen grid-cols-[1fr_360px] bg-app-bg text-slate-800">
    <div class="relative h-screen min-w-0">
      <CubeScene :placements="placements" @hole-click="onHoleClick" />
      <div class="pointer-events-none absolute left-4 top-4 rounded-lg bg-white/70 px-3 py-2 text-sm shadow-sm ring-1 ring-black/5">
        Clique un trou pour poser rouge → jaune → bleu → vide.
      </div>
    </div>

    <aside class="overflow-y-auto border-l border-slate-200 bg-app-panel p-4 text-sm">
      <div class="mb-4 flex items-center gap-3">
        <NuxtLink
          to="/"
          class="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-200"
        >
          ← Menu
        </NuxtLink>
        <h1 class="font-display text-lg text-slate-900">
          Éditeur de niveaux
        </h1>
      </div>

      <section class="mb-4 space-y-1">
        <h2 class="font-semibold text-slate-500">
          Boulons restants
        </h2>
        <p>🔴 rouge : {{ remainingCounts.red }}/{{ BOLT_COUNTS.red }}</p>
        <p>🟡 jaune : {{ remainingCounts.yellow }}/{{ BOLT_COUNTS.yellow }}</p>
        <p>🔵 bleu : {{ remainingCounts.blue }}/{{ BOLT_COUNTS.blue }}</p>
        <p class="pt-1 font-semibold">
          Total placé : {{ placedCount }} / 13
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button class="rounded bg-slate-200 px-3 py-1 hover:bg-slate-300" @click="clearAll">
            Tout effacer
          </button>
          <button
            class="rounded bg-brand-600 px-3 py-1 text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="placedCount === 13"
            @click="findSolution"
          >
            Trouver une solution possible
          </button>
        </div>
        <p v-if="solveError" class="text-red-600">
          {{ solveError }}
        </p>
      </section>

      <section class="mb-4">
        <h2 class="mb-1 font-semibold text-slate-500">
          Faces à révéler (choisir 2)
        </h2>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="face in ALL_FACES"
            :key="face"
            class="rounded border px-2 py-1"
            :class="selectedFaces.includes(face) ? 'bg-brand-500 border-brand-500 text-white' : 'border-slate-300 hover:bg-slate-100'"
            @click="toggleFace(face)"
          >
            {{ FACE_VALUES[face] }} trou{{ FACE_VALUES[face] > 1 ? 's' : '' }}
          </button>
        </div>
      </section>

      <section class="mb-4 space-y-2">
        <h2 class="font-semibold text-slate-500">
          Identité du défi
        </h2>
        <label class="block">
          Niveau
          <select v-model="level" class="w-full rounded border border-slate-300 bg-white p-1">
            <option v-for="l in LEVELS" :key="l" :value="l">
              {{ l }}
            </option>
          </select>
        </label>
        <label class="block">
          Numéro
          <input v-model.number="challengeId" type="number" min="1" class="w-full rounded border border-slate-300 bg-white p-1">
        </label>
      </section>

      <section class="mb-4 space-y-2">
        <h2 class="font-semibold text-slate-500">
          Validation
        </h2>
        <p v-if="validation.status === 'incomplete'" class="text-amber-600">
          Place les 13 boulons pour valider.
        </p>
        <p v-else-if="validation.status === 'no-faces'" class="text-amber-600">
          Choisis 2 faces à révéler.
        </p>
        <p v-else-if="validation.status === 'unique'" class="text-emerald-600">
          ✔ Solution unique — prêt à enregistrer.
        </p>
        <p v-else-if="validation.status === 'none'" class="text-red-600">
          ✘ Aucune solution avec ces contraintes.
        </p>
        <p v-else class="text-red-600">
          ✘ Plusieurs solutions possibles — pas unique.
        </p>
        <button
          class="rounded bg-emerald-600 px-3 py-1 text-white disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="validation.status !== 'unique' || saving"
          @click="saveChallenge"
        >
          {{ saving ? 'Enregistrement…' : 'Enregistrer le défi' }}
        </button>
        <p v-if="saveOk" class="text-emerald-600">
          Enregistré !
        </p>
        <p v-if="saveError" class="text-red-600">
          {{ saveError }}
        </p>
      </section>

      <section>
        <h2 class="mb-1 font-semibold text-slate-500">
          Défis enregistrés ({{ savedChallenges.length }})
        </h2>
        <div class="mb-2 flex flex-wrap gap-2">
          <button
            class="rounded bg-slate-200 px-3 py-1 hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="savedChallenges.length === 0"
            @click="exportChallenges"
          >
            ⬇️ Exporter (.json)
          </button>
          <button
            class="rounded bg-slate-200 px-3 py-1 hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="importing"
            @click="triggerImport"
          >
            {{ importing ? 'Import…' : '⬆️ Importer (.json)' }}
          </button>
          <input
            ref="importInput"
            type="file"
            accept="application/json,.json"
            class="hidden"
            @change="onImportFileChange"
          >
        </div>
        <p v-if="importSummary" class="mb-2 text-emerald-600">
          {{ importSummary }}
        </p>
        <p v-if="importError" class="mb-2 text-red-600">
          {{ importError }}
        </p>
        <ul class="space-y-1">
          <li v-for="c in savedChallenges" :key="c.id" class="flex items-center justify-between rounded bg-slate-100 px-2 py-1">
            <span>#{{ c.id }} — {{ c.level }}</span>
            <span class="space-x-2">
              <button class="text-brand-600 hover:underline" @click="loadForEditing(c)">
                Charger
              </button>
              <button class="text-red-600 hover:underline" @click="deleteSaved(c.id)">
                Suppr.
              </button>
            </span>
          </li>
        </ul>
      </section>
    </aside>
  </div>
</template>
