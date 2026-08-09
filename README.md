# smartgames

Monorepo pnpm regroupant les applications de smart games. Chaque jeu est un dossier
à la racine (ex. [`crisscross/`](crisscross)), déployé indépendamment sur Cloudflare
Workers.

## Structure

```
smartgames/
├── pnpm-workspace.yaml   # déclare chaque dossier racine comme package pnpm
├── crisscross/           # un jeu = un package Nuxt autonome
│   ├── nuxt.config.ts    # preset `cloudflare-module` + config wrangler (nom, domaine)
│   └── package.json      # "name" doit être identique au nom du dossier
└── .github/workflows/deploy.yml
```

## Déploiement

Le workflow [`deploy.yml`](.github/workflows/deploy.yml) se déclenche à chaque push
sur `main` :

1. Le job `detect` calcule les fichiers modifiés par le push (`git diff` entre
   `before` et `after`) et en déduit les dossiers de premier niveau concernés qui
   sont bien des jeux déployables (présence d'un `package.json` et d'un
   `nuxt.config.ts`).
2. Le job `deploy` tourne en matrice, un job par jeu détecté : build (`pnpm --filter
   <jeu> build`) puis `npx wrangler deploy` sur ce jeu uniquement.

Seuls les jeux dont un fichier a changé sont donc reconstruits et redéployés.

Le workflow peut aussi être lancé manuellement (`workflow_dispatch`) :
- avec un nom de jeu en entrée → déploie uniquement ce jeu ;
- sans entrée → redéploie tous les jeux (utile après une rotation de secret, par
  exemple).

## Ajouter un nouveau jeu

1. Créer le dossier à la racine, ex. `pnpm create nuxt mon-jeu` (ou copier la
   structure de `crisscross`).
2. Dans `mon-jeu/package.json`, mettre `"name": "mon-jeu"` (identique au nom du
   dossier — c'est ce nom qui est utilisé par `pnpm --filter` dans le workflow).
3. Dans `mon-jeu/nuxt.config.ts`, ajouter la config Nitro Cloudflare (copier le bloc
   `nitro` de `crisscross/nuxt.config.ts` en adaptant `name` et `routes.pattern`).
4. Ajouter `wrangler` en devDependency de `mon-jeu/package.json`.
5. `pnpm install` à la racine pour mettre à jour le lockfile partagé.
6. Ajouter l'enregistrement DNS du sous-domaine choisi (voir plus bas).

Rien à toucher dans le workflow : le nouveau dossier est détecté automatiquement dès
qu'un push le modifie.

## Secrets et configuration requis (une fois par repo)

- Secret GitHub Actions `CLOUDFLARE_API_TOKEN` : jeton Cloudflare avec les
  permissions *Workers Scripts: Edit* et *Zone DNS: Edit* sur la zone du domaine
  racine (nécessaire pour que `custom_domain: true` puisse créer la route).
- Le domaine racine (`remisaurel.dev`) doit être géré sur Cloudflare (zone
  existante) pour que les sous-domaines par jeu (`crisscross.remisaurel.dev`, etc.)
  fonctionnent via `routes[].custom_domain`.
