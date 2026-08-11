<script setup lang="ts">
import type { ChallengeLevel } from '~/utils/types'
import { useInjectedChallengeBuilder } from '~/composables/useChallengeBuilder'
import { ALL_FACES, BOLT_COUNTS, FACE_VALUES } from '~/utils/geometry'

const LEVELS: ChallengeLevel[] = ['starter', 'junior', 'expert', 'master', 'wizard']
const LEVEL_LABELS: Record<ChallengeLevel, string> = {
  starter: 'Débutant',
  junior: 'Junior',
  expert: 'Expert',
  master: 'Maître',
  wizard: 'Sorcier',
}

// Destructured so the refs auto-unwrap in the template.
const {
  level,
  solveError,
  placedCount,
  remainingCounts,
  selectedFaces,
  status,
  clearAll,
  findSolution,
  toggleFace,
} = useInjectedChallengeBuilder()
</script>

<template>
  <div>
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
        Difficulté
      </h2>
      <select v-model="level" class="w-full rounded border border-slate-300 bg-white p-1">
        <option v-for="l in LEVELS" :key="l" :value="l">
          {{ LEVEL_LABELS[l] }}
        </option>
      </select>
    </section>

    <section class="mb-4">
      <h2 class="mb-1 font-semibold text-slate-500">
        Validation
      </h2>
      <p v-if="status === 'incomplete'" class="text-amber-600">
        Place les 13 boulons pour valider.
      </p>
      <p v-else-if="status === 'no-faces'" class="text-amber-600">
        Choisis 2 faces à révéler.
      </p>
      <p v-else-if="status === 'unique'" class="text-emerald-600">
        ✔ Solution unique — prêt à enregistrer.
      </p>
      <p v-else-if="status === 'none'" class="text-red-600">
        ✘ Aucune solution avec ces contraintes.
      </p>
      <p v-else class="text-red-600">
        ✘ Plusieurs solutions possibles — pas unique.
      </p>
    </section>
  </div>
</template>
