<script setup lang="ts">
import { motion } from 'motion-v'

/** A label rather than a number: a personal level is "Mon défi" or "Perso #3",
 * never "Défi #3" — that number belongs to the official catalogue. */
defineProps<{ label: string }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-6 backdrop-blur-sm">
      <motion.div
        :initial="{ opacity: 0, scale: 0.9, y: 12 }"
        :animate="{ opacity: 1, scale: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.92, y: 8 }"
        :transition="{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }"
        class="flex max-h-[85dvh] w-full max-w-sm flex-col items-center gap-4 overflow-y-auto rounded-3xl bg-white px-8 py-9 text-center shadow-2xl"
      >
        <motion.span
          class="text-5xl"
          :initial="{ scale: 0 }"
          :animate="{ scale: 1 }"
          :transition="{ duration: 0.5, delay: 0.1, ease: [0.34, 1.56, 0.64, 1] }"
        >
          🎉
        </motion.span>
        <h2 class="font-display text-2xl text-emerald-600">
          Félicitations !
        </h2>
        <p class="text-sm text-slate-500">
          {{ label }} résolu avec brio.
        </p>
        <div class="mt-2 flex gap-2">
          <button class="action-btn bg-slate-100 text-slate-700 hover:bg-slate-200" @click="emit('retry')">
            Réessayer
          </button>
          <NuxtLink to="/play" class="action-btn bg-brand-500 text-white hover:bg-brand-600">
            Niveaux
          </NuxtLink>
        </div>
      </motion.div>
    </div>
  </Teleport>
</template>
