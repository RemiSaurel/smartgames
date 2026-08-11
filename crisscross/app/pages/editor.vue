<script setup lang="ts">
import type { Challenge } from '~/utils/types'
import { provide, ref } from 'vue'
import AdminCataloguePanel from '~/components/editor/AdminCataloguePanel.vue'
import AdminLoginPanel from '~/components/editor/AdminLoginPanel.vue'
import BuilderPanel from '~/components/editor/BuilderPanel.vue'
import LocalLibraryPanel from '~/components/editor/LocalLibraryPanel.vue'
import CubeScene from '~/components/game/CubeScene.client.vue'
import { ChallengeBuilderKey, useChallengeBuilder } from '~/composables/useChallengeBuilder'

definePageMeta({ layout: false })

const { loggedIn } = useUserSession()

// One builder for the whole page; the panels inject it rather than receiving
// a dozen props each.
const builder = useChallengeBuilder()
provide(ChallengeBuilderKey, builder)

const cataloguePanel = ref<InstanceType<typeof AdminCataloguePanel> | null>(null)

/** Forwards a "publish this one" request from the local library to the admin
 * panel, which owns the catalogue state. */
function publishToCatalogue(challenge: Challenge) {
  cataloguePanel.value?.publish(challenge)
}
</script>

<template>
  <div class="grid h-screen grid-cols-[1fr_360px] bg-app-bg text-slate-800">
    <div class="relative h-screen min-w-0">
      <CubeScene :placements="builder.placements" @hole-click="builder.onHoleClick" />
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

      <BuilderPanel />

      <!-- Everything below reads localStorage or the session, neither of which
           exists during SSR — rendering it on the server would only produce a
           hydration mismatch. -->
      <ClientOnly>
        <LocalLibraryPanel :can-publish="loggedIn" @publish="publishToCatalogue" />
        <AdminCataloguePanel v-if="loggedIn" ref="cataloguePanel" />
        <AdminLoginPanel v-else />
      </ClientOnly>
    </aside>
  </div>
</template>
