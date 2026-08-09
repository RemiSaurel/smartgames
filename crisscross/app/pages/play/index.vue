<script setup lang="ts">
import type { Challenge, ChallengeLevel } from '~/utils/types'
import { computed, onMounted, ref } from 'vue'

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

const challenges = ref<Challenge[]>([])
const loading = ref(true)

const grouped = computed(() => LEVEL_ORDER
  .map(level => ({ level, items: challenges.value.filter(c => c.level === level).sort((a, b) => a.id - b.id) }))
  .filter(group => group.items.length > 0))

onMounted(async () => {
  challenges.value = await $fetch<Challenge[]>('/api/editor/challenges')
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
      <p v-else-if="grouped.length === 0" class="text-slate-500">
        Aucun niveau enregistré pour l'instant.
        <NuxtLink to="/editor" class="text-brand-600 underline">
          Crée-en un dans le mode édition
        </NuxtLink>.
      </p>

      <section v-for="group in grouped" :key="group.level" class="mb-8">
        <h2 class="font-display mb-3 flex items-center gap-2 text-lg text-slate-700">
          <span class="h-3 w-3 rounded-full" :class="LEVEL_COLORS[group.level]" />
          {{ LEVEL_LABELS[group.level] }}
        </h2>
        <div class="grid grid-cols-4 gap-3 sm:grid-cols-6">
          <NuxtLink
            v-for="c in group.items"
            :key="c.id"
            :to="`/play/${c.id}`"
            class="flex aspect-square items-center justify-center rounded-xl bg-white text-lg font-bold text-slate-700 shadow-sm ring-1 ring-black/5 transition-[box-shadow,transform] duration-150 ease-out hover:shadow-md active:scale-[0.97]"
          >
            {{ c.id }}
          </NuxtLink>
        </div>
      </section>
    </div>
  </main>
</template>
