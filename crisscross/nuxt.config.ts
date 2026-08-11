import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

// `nuxt dev` runs with NODE_ENV=development, `nuxt build` with production —
// keeps the Cloudflare preset (and its wrangler.json generation) out of dev.
const isProd = process.env.NODE_ENV === 'production'
const dataDir = fileURLToPath(new URL('./data', import.meta.url))

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@vueuse/nuxt', 'motion-v/nuxt', '@tresjs/nuxt', 'nuxt-auth-utils'],

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    // Declared so Nitro maps NUXT_ADMIN_PASSWORD onto it — an undeclared key
    // is never populated from the environment, which fails silently.
    adminPassword: '',
    session: {
      name: 'crisscross-session',
      maxAge: 60 * 60 * 24 * 30,
      cookie: { sameSite: 'lax' },
      // `session.password` is declared by nuxt-auth-utils itself and comes
      // from NUXT_SESSION_PASSWORD — do not redeclare it here.
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  nitro: isProd
    ? {
        preset: 'cloudflare-module',
        cloudflare: {
          deployConfig: true,
          wrangler: {
            name: 'crisscross',
            account_id: 'db54280ff6215ce8bc87c283d47ec027',
            compatibility_flags: ['nodejs_compat'],
            routes: [
              { pattern: 'crisscross.remisaurel.dev', custom_domain: true },
            ],
            kv_namespaces: [
              { binding: 'CHALLENGES_KV', id: '5c1d96dfc12e430ab3977718b3273808' },
            ],
            observability: {
              logs: {
                enabled: true,
                head_sampling_rate: 1,
                invocation_logs: true,
              },
            },
          },
        },
        storage: {
          challenges: {
            driver: 'cloudflare-kv-binding',
            binding: 'CHALLENGES_KV',
          },
        },
      }
    : {
        // Local dev has a real filesystem, so mount the same storage
        // namespace directly on the data/ directory.
        storage: {
          challenges: {
            driver: 'fs',
            base: dataDir,
          },
        },
      },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1',
      title: 'CrissCross',
      meta: [
        { name: 'description', content: 'CrissCross — le casse-tête cube en 3D, jouable en classe.' },
        { name: 'theme-color', content: '#eef3fb' },
      ],
    },
  },

  typescript: {
    strict: true,
  },
})
