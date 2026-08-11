<script setup lang="ts">
import type { Challenge } from '~/utils/types'
import { computed, onMounted, ref, watch } from 'vue'
import { useInjectedChallengeBuilder } from '~/composables/useChallengeBuilder'
import { useLocalChallenges } from '~/composables/useLocalChallenges'
import { downloadChallenges, readChallengeFile } from '~/utils/challengeFile'

const builder = useInjectedChallengeBuilder()
const { save: saveLocally } = useLocalChallenges()
const { clear: clearSession } = useUserSession()

const catalogue = ref<Challenge[]>([])
const challengeId = ref(1)
const saving = ref(false)
const saveError = ref<string | null>(null)
const saveOk = ref(false)

const importInput = ref<HTMLInputElement | null>(null)
const importing = ref(false)
const importError = ref<string | null>(null)
const importSummary = ref<string | null>(null)

const sorted = computed(() => [...catalogue.value].sort((a, b) => a.id - b.id))
const idIsTaken = computed(() => catalogue.value.some(c => c.id === challengeId.value))

watch(builder.revision, () => {
  saveOk.value = false
})

async function loadCatalogue() {
  catalogue.value = await $fetch<Challenge[]>('/api/admin/challenges')
}

/** Sends one challenge to the official catalogue and refreshes the list from
 * the response, which is the whole catalogue. */
async function publish(challenge: Challenge) {
  saveError.value = null
  saveOk.value = false
  saving.value = true
  try {
    catalogue.value = await $fetch<Challenge[]>('/api/admin/challenges', { method: 'POST', body: challenge })
    saveOk.value = true
  }
  catch (cause: any) {
    saveError.value = cause?.data?.message ?? 'Échec de l\'enregistrement.'
  }
  finally {
    saving.value = false
  }
}

function publishFromBuilder() {
  const challenge = builder.toChallenge(challengeId.value)
  if (!challenge) return
  if (idIsTaken.value && !confirm(`Le défi #${challengeId.value} existe déjà. L'écraser ?`)) return
  publish(challenge)
}

/** Exposed to the page so it can forward a "publish this local level" request. */
defineExpose({ publish, loadCatalogue })

function loadForEditing(challenge: Challenge) {
  builder.loadFrom(challenge)
  challengeId.value = challenge.id
  saveOk.value = false
}

function copyToMyLevels(challenge: Challenge) {
  const { id, ...rest } = challenge
  saveLocally({ ...rest, id: 0 }, { name: `Copie du défi #${id}` })
}

async function removeFromCatalogue(challenge: Challenge) {
  // eslint-disable-next-line no-alert
  if (!confirm(`Supprimer le défi #${challenge.id} du catalogue officiel ? Tous les joueurs le perdront.`)) return
  catalogue.value = await $fetch<Challenge[]>(`/api/admin/challenges/${challenge.id}`, { method: 'DELETE' })
}

function exportCatalogue() {
  downloadChallenges(sorted.value, 'catalogue-crisscross')
}

function triggerImport() {
  importError.value = null
  importSummary.value = null
  importInput.value?.click()
}

/** Imports each entry through the admin endpoint, so shape and
 * solution-uniqueness are validated exactly as if entered by hand. */
async function onImportFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importError.value = null
  importSummary.value = null
  importing.value = true
  try {
    const entries = await readChallengeFile(file)
    const errors: string[] = []
    let imported = 0

    for (const entry of entries) {
      try {
        catalogue.value = await $fetch<Challenge[]>('/api/admin/challenges', { method: 'POST', body: entry })
        imported++
      }
      catch (cause: any) {
        errors.push(`#${(entry as Partial<Challenge>)?.id ?? '?'} : ${cause?.data?.message ?? 'échec'}`)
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

async function logout() {
  await clearSession()
}

onMounted(loadCatalogue)
</script>

<template>
  <section class="mt-6 rounded-lg bg-slate-800 p-3 text-slate-100">
    <div class="mb-3 flex items-center justify-between">
      <h2 class="font-semibold">
        Catalogue officiel ({{ sorted.length }})
      </h2>
      <button class="text-xs text-slate-400 hover:text-white hover:underline" @click="logout">
        Se déconnecter
      </button>
    </div>

    <div class="mb-3 space-y-2 rounded bg-slate-700/50 p-2">
      <label class="block text-sm">
        Numéro du défi
        <input
          v-model.number="challengeId"
          type="number"
          min="1"
          class="w-full rounded border border-slate-500 bg-slate-900 p-1"
        >
      </label>
      <p v-if="idIsTaken" class="text-xs text-amber-300">
        Le défi #{{ challengeId }} existe déjà — publier l'écrasera.
      </p>
      <button
        class="w-full rounded bg-emerald-600 px-3 py-1 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="!builder.canSave.value || saving"
        @click="publishFromBuilder"
      >
        {{ saving ? 'Publication…' : 'Publier dans le catalogue' }}
      </button>
      <p v-if="saveOk" class="text-sm text-emerald-300">
        Publié !
      </p>
      <p v-if="saveError" class="text-sm text-red-300">
        {{ saveError }}
      </p>
    </div>

    <div class="mb-2 flex flex-wrap gap-2 text-sm">
      <button
        class="rounded bg-slate-600 px-3 py-1 hover:bg-slate-500 disabled:opacity-40"
        :disabled="sorted.length === 0"
        @click="exportCatalogue"
      >
        ⬇️ Exporter
      </button>
      <button
        class="rounded bg-slate-600 px-3 py-1 hover:bg-slate-500 disabled:opacity-40"
        :disabled="importing"
        @click="triggerImport"
      >
        {{ importing ? 'Import…' : '⬆️ Importer' }}
      </button>
      <input
        ref="importInput"
        type="file"
        accept="application/json,.json"
        class="hidden"
        @change="onImportFileChange"
      >
    </div>
    <p v-if="importSummary" class="mb-2 text-sm text-emerald-300">
      {{ importSummary }}
    </p>
    <p v-if="importError" class="mb-2 text-sm text-red-300">
      {{ importError }}
    </p>

    <p v-if="sorted.length === 0" class="text-sm text-slate-400">
      Le catalogue officiel est vide.
    </p>
    <ul v-else class="space-y-1 text-sm">
      <li v-for="c in sorted" :key="c.id" class="rounded bg-slate-700/50 px-2 py-1">
        <div class="flex items-center justify-between gap-2">
          <span>#{{ c.id }} — {{ c.level }}</span>
          <span class="shrink-0 space-x-2">
            <button class="text-brand-300 hover:underline" @click="loadForEditing(c)">
              Charger
            </button>
            <button class="text-red-300 hover:underline" @click="removeFromCatalogue(c)">
              Suppr.
            </button>
          </span>
        </div>
        <button class="text-xs text-slate-400 hover:underline" @click="copyToMyLevels(c)">
          Copier vers mes niveaux
        </button>
      </li>
    </ul>
  </section>
</template>
