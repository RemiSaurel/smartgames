<script setup lang="ts">
import { ref } from 'vue'

const { fetch: refreshSession } = useUserSession()

const open = ref(false)
const password = ref('')
const error = ref<string | null>(null)
const pending = ref(false)

async function login() {
  error.value = null
  pending.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { password: password.value } })
    password.value = ''
    open.value = false
    await refreshSession()
  }
  catch (cause: any) {
    error.value = cause?.data?.message ?? 'Connexion impossible.'
  }
  finally {
    pending.value = false
  }
}
</script>

<template>
  <section class="mt-6 border-t border-slate-200 pt-3 text-xs">
    <button v-if="!open" class="text-slate-400 hover:text-slate-600 hover:underline" @click="open = true">
      Espace administrateur
    </button>

    <form v-else class="space-y-2" @submit.prevent="login">
      <label class="block text-slate-500">
        Mot de passe administrateur
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          class="w-full rounded border border-slate-300 bg-white p-1 text-sm"
        >
      </label>
      <div class="flex gap-2">
        <button
          type="submit"
          class="rounded bg-slate-700 px-3 py-1 text-white disabled:opacity-40"
          :disabled="pending || password.length === 0"
        >
          {{ pending ? 'Connexion…' : 'Se connecter' }}
        </button>
        <button type="button" class="text-slate-500 hover:underline" @click="open = false; error = null">
          Annuler
        </button>
      </div>
      <p v-if="error" class="text-red-600">
        {{ error }}
      </p>
    </form>
  </section>
</template>
