# CLAUDE.md

Guidance for coding agents (Claude Code / Codex in T3 Code) on Jonathan's home Mac.

## What this is

Jonathan's own RSS reader, built to replace Readwise Reader. One codebase ships as:
- a **web app** (Nuxt SPA + Nitro API server), and
- an **iPhone/iPad starter** using Expo and React Native (`mobile/`).

## Agent rules

- Terminal only. Never open or drive a browser.
- No git worktrees.
- New UI components come from shadcn-vue (`app/components/ui`).
- Personal project: committing and pushing to `main` and deploying are fine.
- Never log or commit secrets or `.env` files. Log hosts, not full URLs (feed URLs can carry tokens).
- Don't assume. If something is undecided or unclear (see Open items), ask Jonathan.
- Pushes to `main` trigger `.github/workflows/notify-linkedin.yml`, which drafts LinkedIn/X posts from commit messages. Write clear commit messages.

## Stack

- Nuxt 4 (`ssr: false`, SPA), Vue 3, TypeScript, Pinia + Pinia Colada, VueUse
- API: tRPC 11 via `trpc-nuxt` (`/api/trpc`) + better-auth (`/api/auth/*`; Google OAuth, email/password enabled server-side)
- DB: PostgreSQL with Drizzle ORM (`postgres` driver). Cache: Nitro storage (Redis in production, `./cache` on disk in dev)
- UI: Tailwind CSS v4, shadcn-vue (Reka UI), lucide icons
- Native: Expo SDK 58, React Native, TypeScript (iPhone + iPad)
- Package manager: **bun** (`bun.lock`)

## Layout

```
app/                  Nuxt client (alias @/ → app/)
  components/ui/      shadcn-vue components
  lib/auth-client.ts  useAuthClient(): better-auth client (base URL from runtime config)
  lib/api-base-url.ts useApiBaseUrl(): optional web API origin override
  plugins/trpc.ts     provides $trpc (e.g. $trpc.rss.rss.query())
  middleware/         session.global.ts loads the session; auth.ts guards dashboard pages
  stores/             Pinia stores (auth, dashboard, favorites)
server/
  api/                auth/[...all].ts, trpc/[trpc].ts
  trpc/init.ts        context, publicProcedure, protectedProcedure
  trpc/routers/       _app.ts composes rss.ts + favorites.ts
  database/           schema.ts, migrations/, queries/
  lib/                auth.ts (better-auth), redis.ts (cache helpers), rss.ts (feed fetch/parse)
mobile/               Expo app with its own package.json and bun.lock
```

## Commands

```bash
bun install
bun run dev          # nuxt dev --no-fork --port 9292 → http://localhost:9292
bun run build        # web build (.output/, server + client)
bun run start        # run the production build
bun run generate     # static client only (.output/public)
bun run db:generate | db:push | db:migrate | db:studio   # drizzle-kit (uses DATABASE_URL)
bun run db:migrate:prod                                  # uses NUXT_PRODUCTION_DATABASE_URL_MIGRATIONS
```

- No test suite and no lint script. Formatting: Prettier (`.prettierrc`, single quotes, trailing commas).
- Typecheck: `npx -y -p vue-tsc@3 -p typescript@5.9 vue-tsc --noEmit -p .nuxt/tsconfig.app.json` (run `npx nuxi prepare` first). There are 6 known errors in `server/` files.
- **Keep `--no-fork`** in `dev`. With @nuxt/cli 3.29 on Node 26, the forked dev proxy strips all response headers (no `Content-Type`), so WebKit and browsers refuse the JS modules and the page is blank. `--no-fork` ignores `devServer.port`, so the port is passed explicitly.
- The `&& docker compose up -d db` part of `dev` never runs (nuxt dev blocks), and `docker-compose.yml` is gitignored and not present on this Mac.

## iOS (Expo)

Run `bun install --cwd mobile` once, then `bun run mobile` for Expo Go
or `bun run ios:dev` for the iOS Simulator. The starter runs independently
of Nuxt. Feed reading and sign-in are still web-only.

## Environment

No `.env` exists on the home Mac yet, so the landing/login pages render locally but sign-in and feeds fail until one is added. Names only (never write values here):

| Variable | Used for |
| --- | --- |
| `DATABASE_URL_DEV` | App DB when `NODE_ENV` ≠ production |
| `DATABASE_URL` | App DB in production; drizzle-kit commands |
| `REDIS_URL` | Production Nitro cache (dev uses disk) |
| `NUXT_BETTER_AUTH_URL` | better-auth base URL / trusted origin (server) |
| `NUXT_BETTER_AUTH_SECRET` | better-auth secret |
| `NUXT_GOOGLE_CLIENT_ID`, `NUXT_GOOGLE_CLIENT_SECRET` | Google sign-in |
| `NUXT_PRODUCTION_DATABASE_URL_MIGRATIONS` | `db:migrate:prod` only |
| `NUXT_PUBLIC_API_BASE_URL` | Optional web API origin (defaults to same origin) |

## Servers & deploy

- Personal apps deploy to the Hetzner VPS **code-arena-us** (Tailscale `100.124.232.123`, SSH alias `dokploy-ts`) via Dokploy at https://dokploy.aldas.dev.
- Docker images are built by GitHub Actions and pushed to GHCR; Dokploy only pulls. **Never build on the VPS.** Public SSH is closed; use Tailscale only.
- DigitalOcean `business-us-01` is ISSPOL-only. **Never deploy there.**
- DNS is in Cloudflare.
- This repo has no Dockerfile or image workflow yet. The old Railway deployment (`rss.alde.dev`) is gone.

## Open items (ask Jonathan, don't assume)

- The production API URL and native sign-in flow are undecided.
- Bundle ID (`com.aldas.rssfeed`), app name ("RSS Feed" vs "RSS Reader" vs "Plexo" on the login page), app icon and splash screen are still placeholders/undecided.
- TestFlight comes later, via an App Store Connect API key + fastlane.
- Branch `docs/real-readme` (a README rewrite) conflicts with `main`'s README (iOS sections) and still needs a manual merge.
