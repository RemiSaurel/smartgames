<script setup lang="ts">
import type { LocalChallenge } from '~/utils/types'
import { computed, ref, watch } from 'vue'
import { useInjectedChallengeBuilder } from '~/composables/useChallengeBuilder'
import { useLocalChallenges } from '~/composables/useLocalChallenges'
import { downloadChallenges, readChallengeFile } from '~/utils/challengeFile'

const emit = defineEmits<{ publish: [challenge: LocalChallenge] }>()

const props = defineProps<{ canPublish: boolean }>()

const builder = useInjectedChallengeBuilder()
const { challenges, save, remove, rename, importMany, nextId } = useLocalChallenges()

const name = ref('')
/** Set while editing an existing entry, so saving overwrites it instead of
 * piling up near-identical copies. */
const editingId = ref<number | null>(null)
const savedId = ref<number | null>(null)

const importInput = ref<HTMLInputElement | null>(null)
const importError = ref<string | null>(null)
const importSummary = ref<string | null>(null)

const sorted = computed(() => [...challenges.value].sort((a, b) => a.id - b.id))

// Any edit on the cube invalidates the "saved!" confirmation.
watch(builder.revision, () => {
  savedId.value = null
})

function saveLocally() {
  const id = editingId.value ?? nextId()
  const challenge = builder.toChallenge(id)
  if (!challenge) return
  const entry = save(challenge, { id, name: name.value })
  editingId.value = entry.id
  savedId.value = entry.id
}

function loadForEditing(challenge: LocalChallenge) {
  builder.loadFrom(challenge)
  editingId.value = challenge.id
  name.value = challenge.name ?? ''
  savedId.value = null
}

function startNew() {
  builder.clearAll()
  builder.selectedFaces.value = []
  editingId.value = null
  name.value = ''
  savedId.value = null
}

function removeLocally(challenge: LocalChallenge) {
  const label = challenge.name?.trim() || `#${challenge.id}`
  // eslint-disable-next-line no-alert
  if (!confirm(`Supprimer « ${label} » de tes niveaux ? C'est définitif.`)) return
  remove(challenge.id)
  if (editingId.value === challenge.id) startNew()
}

function renameLocally(challenge: LocalChallenge) {
  // eslint-disable-next-line no-alert
  const next = prompt('Nouveau nom :', challenge.name ?? '')
  if (next === null) return
  rename(challenge.id, next)
  if (editingId.value === challenge.id) name.value = next
}

function exportLocal() {
  downloadChallenges(sorted.value, 'mes-niveaux-crisscross')
}

function triggerImport() {
  importError.value = null
  importSummary.value = null
  importInput.value?.click()
}

async function onImportFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importError.value = null
  importSummary.value = null
  try {
    const entries = await readChallengeFile(file)
    const { imported, errors } = importMany(entries)
    importSummary.value = `${imported}/${entries.length} niveau(x) importé(s).`
    if (errors.length > 0) importError.value = errors.join(' — ')
  }
  catch {
    importError.value = 'Fichier JSON invalide.'
  }
}
</script>

<template>
  <section>
    <h2 class="mb-2 font-semibold text-slate-500">
      Mes niveaux ({{ sorted.length }})
    </h2>

    <div class="mb-3 space-y-2 rounded-lg bg-white p-3 ring-1 ring-black/5">
      <label class="block">
        Nom <span class="text-slate-400">(facultatif)</span>
        <input
          v-model="name"
          type="text"
          maxlength="40"
          placeholder="Mon premier défi"
          class="w-full rounded border border-slate-300 bg-white p-1"
        >
      </label>
      <p v-if="editingId !== null" class="text-xs text-slate-500">
        Tu modifies un niveau déjà enregistré.
        <button class="text-brand-600 underline" @click="startNew">
          Créer un nouveau à la place
        </button>
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          class="rounded bg-emerald-600 px-3 py-1 text-white disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="!builder.canSave.value"
          @click="saveLocally"
        >
          {{ editingId === null ? 'Enregistrer dans mes niveaux' : 'Mettre à jour' }}
        </button>
      </div>
      <p v-if="savedId !== null" class="text-emerald-600">
        Enregistré dans ton navigateur.
        <NuxtLink :to="`/play/perso-${savedId}`" class="underline">
          Jouer maintenant
        </NuxtLink>
      </p>
      <p v-else-if="!builder.canSave.value" class="text-xs text-slate-500">
        Le défi doit avoir une solution unique pour être enregistré.
      </p>
    </div>

    <div class="mb-2 flex flex-wrap gap-2">
      <button
        class="rounded bg-slate-200 px-3 py-1 hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="sorted.length === 0"
        @click="exportLocal"
      >
        ⬇️ Exporter mes niveaux
      </button>
      <button class="rounded bg-slate-200 px-3 py-1 hover:bg-slate-300" @click="triggerImport">
        ⬆️ Importer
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

    <p v-if="sorted.length === 0" class="text-slate-500">
      Aucun niveau enregistré dans ce navigateur pour l'instant.
    </p>
    <ul v-else class="space-y-1">
      <li
        v-for="c in sorted"
        :key="c.id"
        class="rounded bg-slate-100 px-2 py-1"
        :class="editingId === c.id ? 'ring-1 ring-brand-400' : ''"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="truncate">{{ c.name?.trim() || `Perso #${c.id}` }}</span>
          <span class="shrink-0 space-x-2">
            <button class="text-brand-600 hover:underline" @click="loadForEditing(c)">
              Charger
            </button>
            <button class="text-slate-600 hover:underline" @click="renameLocally(c)">
              Renommer
            </button>
            <button class="text-red-600 hover:underline" @click="removeLocally(c)">
              Suppr.
            </button>
          </span>
        </div>
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <NuxtLink :to="`/play/perso-${c.id}`" class="hover:underline">
            Jouer
          </NuxtLink>
          <button v-if="props.canPublish" class="text-brand-600 hover:underline" @click="emit('publish', c)">
            Publier dans le catalogue
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>
