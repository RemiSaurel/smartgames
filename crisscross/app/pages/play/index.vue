<script setup lang="ts">
import type { ChallengeLevel, ChallengeSummary } from '~/utils/types'
import { computed, onMounted, ref } from 'vue'
import { useLocalChallenges } from '~/composables/useLocalChallenges'

definePageMeta({ layout: false })

const LEVEL_ORDER: ChallengeLevel[] = ['starter', 'junior', 'expert', 'master', 'wizard']
const LEVEL_LABELS: Record<ChallengeLevel, string> = {
  starter: 'Débutant',
  junior: 'Junior',
  expert: 'Expert',
  master: 'Maître',
  wizard: 'Sorcier',
}
const LEVEL_COLORS: Record<ChallengeLevel, string> = {
  starter: 'bg-emerald-500',
  junior: 'bg-sky-500',
  expert: 'bg-brand-500',
  master: 'bg-violet-500',
  wizard: 'bg-rose-500',
}

interface Tile {
  key: string
  to: string
  label: string
  level: ChallengeLevel
}

/** Groups tiles by difficulty, dropping empty tiers — shared by the official
 * and the personal section. */
function groupByLevel(tiles: Tile[]) {
  return LEVEL_ORDER
    .map(level => ({ level, items: tiles.filter(t => t.level === level) }))
    .filter(group => group.items.length > 0)
}

const official = ref<ChallengeSummary[]>([])
const loading = ref(true)

const officialGroups = computed(() => groupByLevel(
  [...official.value]
    .sort((a, b) => a.id - b.id)
    .map(c => ({ key: `o-${c.id}`, to: `/play/${c.id}`, label: String(c.id), level: c.level })),
))

const { challenges: localChallenges } = useLocalChallenges()
const localGroups = computed(() => groupByLevel(
  [...localChallenges.value]
    .sort((a, b) => a.id - b.id)
    .map(c => ({
      key: `l-${c.id}`,
      to: `/play/perso-${c.id}`,
      label: c.name?.trim() || `#${c.id}`,
      level: c.level,
    })),
))

onMounted(async () => {
  official.value = await $fetch<ChallengeSummary[]>('/api/challenges')
  loading.value = false
})
</script>

<template>
  <main class="min-h-screen bg-app-bg px-6 py-10 text-slate-800">
    <div class="mx-auto max-w-3xl">
      <div class="mb-8 flex items-center gap-4">
        <NuxtLink
          to="/"
          class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-black/5 hover:bg-slate-50"
        >
          ← Menu
        </NuxtLink>
        <h1 class="font-display text-3xl text-brand-700">
          Choisis un niveau
        </h1>
      </div>

      <p v-if="loading" class="text-slate-500">
        Chargement des niveaux…
      </p>

      <template v-else>
        <p v-if="officialGroups.length === 0" class="mb-8 text-slate-500">
          Aucun niveau officiel pour l'instant.
        </p>
        <section v-for="group in officialGroups" :key="group.level" class="mb-8">
          <h2 class="font-display mb-3 flex items-center gap-2 text-lg text-slate-700">
            <span class="h-3 w-3 rounded-full" :class="LEVEL_COLORS[group.level]" />
            {{ LEVEL_LABELS[group.level] }}
          </h2>
          <div class="grid grid-cols-4 gap-3 sm:grid-cols-6">
            <NuxtLink v-for="tile in group.items" :key="tile.key" :to="tile.to" class="level-tile">
              {{ tile.label }}
            </NuxtLink>
          </div>
        </section>
      </template>

      <!-- Only exists in the visitor's browser, so it must not be server-rendered. -->
      <ClientOnly>
        <section v-if="localGroups.length > 0" class="mt-12 border-t border-slate-200 pt-8">
          <h2 class="font-display mb-4 text-2xl text-brand-700">
            Mes niveaux
          </h2>
          <p class="mb-4 text-sm text-slate-500">
            Enregistrés dans ce navigateur uniquement.
            <NuxtLink to="/editor" class="text-brand-600 underline">
              En créer d'autres
            </NuxtLink>.
          </p>
          <div v-for="group in localGroups" :key="group.level" class="mb-6">
            <h3 class="font-display mb-3 flex items-center gap-2 text-lg text-slate-700">
              <span class="h-3 w-3 rounded-full" :class="LEVEL_COLORS[group.level]" />
              {{ LEVEL_LABELS[group.level] }}
            </h3>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <NuxtLink
                v-for="tile in group.items"
                :key="tile.key"
                :to="tile.to"
                class="level-tile level-tile--wide px-3 py-4 text-base"
              >
                {{ tile.label }}
              </NuxtLink>
            </div>
          </div>
        </section>

        <p v-else class="mt-12 border-t border-slate-200 pt-8 text-slate-500">
          Tu n'as pas encore créé de niveau.
          <NuxtLink to="/editor" class="text-brand-600 underline">
            Crée le tien dans l'éditeur
          </NuxtLink>.
        </p>
      </ClientOnly>
    </div>
  </main>
</template>

<style scoped>
.level-tile {
  display: flex;
  aspect-ratio: 1 / 1;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  background: white;
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--color-slate-700, #334155);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
  outline: 1px solid rgb(0 0 0 / 0.05);
  transition:
    box-shadow 0.15s ease-out,
    transform 0.15s ease-out;
}

/* Personal levels carry a free-form name, so they get a full-width row
   rather than the square number tile the official ones use. */
.level-tile--wide {
  aspect-ratio: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
  text-align: center;
}

.level-tile:hover {
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}

.level-tile:active {
  transform: scale(0.97);
}
</style>
