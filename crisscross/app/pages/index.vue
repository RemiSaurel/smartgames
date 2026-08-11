<script setup lang="ts">
definePageMeta({ layout: false })
</script>

<template>
  <main class="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-app-bg px-6">
    <div class="glow glow-red pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-bolt-red/20 blur-3xl" />
    <div class="glow glow-blue pointer-events-none absolute -right-28 top-1/3 h-96 w-96 rounded-full bg-bolt-blue/20 blur-3xl" />
    <div class="glow glow-yellow pointer-events-none absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-bolt-yellow/20 blur-3xl" />

    <div class="relative z-10 flex flex-col items-center gap-12 text-center">
      <div>
        <h1 class="font-display text-6xl font-bold tracking-tight text-slate-900 sm:text-7xl">
          Criss<span class="text-brand-500">Cross</span>
        </h1>
        <p class="mt-3 text-sm uppercase tracking-[0.3em] text-slate-400">
          Le casse-tête cube en 3D
        </p>
      </div>

      <nav class="flex w-full max-w-xs flex-col gap-4">
        <NuxtLink to="/play" class="menu-btn block bg-brand-500 text-white hover:bg-brand-600">
          Nouvelle partie
        </NuxtLink>
        <NuxtLink to="/editor" class="menu-btn block bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          Créer mes niveaux
        </NuxtLink>
      </nav>
    </div>
  </main>
</template>

<style scoped>
.menu-btn {
  font-family: var(--font-display);
  border-radius: 0.75rem;
  padding: 1rem 2rem;
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  box-shadow: 0 8px 20px rgba(39, 77, 233, 0.12);
  transition:
    transform 0.15s ease-out,
    box-shadow 0.15s ease-out,
    background-color 0.15s ease-out;
}

.menu-btn:hover {
  box-shadow: 0 12px 24px rgba(39, 77, 233, 0.18);
}

.menu-btn:active {
  transform: scale(0.97);
}

.glow {
  animation: float 9s ease-in-out infinite;
}

.glow-blue {
  animation-delay: -3s;
}

.glow-yellow {
  animation-delay: -6s;
}

@keyframes float {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(20px, -20px);
  }
}
</style>
