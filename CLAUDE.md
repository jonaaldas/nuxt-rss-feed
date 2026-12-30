# CLAUDE.md

Guidance for coding agents (Claude Code / Codex in T3 Code) on Jonathan's home Mac.

## What this is

Jonathan's own RSS reader, built to replace Readwise Reader. One codebase ships as:
- a **web app** (Nuxt SPA + Nitro API server), and
- an **iPhone/iPad app** via Capacitor (`ios/`), which bundles the static client and calls the deployed API.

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
- Native: Capacitor 9 (iOS, Swift Package Manager, iPhone + iPad, iOS 16+)
- Package manager: **bun** (`bun.lock`)

## Layout

```
app/                  Nuxt client (alias @/ → app/)
  components/ui/      shadcn-vue components
  lib/auth-client.ts  useAuthClient(): better-auth client (base URL from runtime config)
  lib/api-base-url.ts useApiBaseUrl(): '' on web, deployed API origin in the iOS build
  plugins/trpc.ts     provides $trpc (e.g. $trpc.rss.rss.query())
  middleware/         session.global.ts loads the session; auth.ts guards dashboard pages
  stores/             Pinia stores (auth, dashboard, favorites)
server/
  api/                auth/[...all].ts, trpc/[trpc].ts
  trpc/init.ts        context, publicProcedure, protectedProcedure
  trpc/routers/       _app.ts composes rss.ts + favorites.ts
  database/           schema.ts, migrations/, queries/
  lib/                auth.ts (better-auth), redis.ts (cache helpers), rss.ts (feed fetch/parse)
capacitor.config.ts   native config (live-reload switch, plugins)
ios/                  Xcode project (generated config and web assets are gitignored)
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

## iOS (Capacitor)

| Script | What it does |
| --- | --- |
| `bun run ios:dev` | Live reload. Sets `CAP_LIVE_RELOAD_URL` (default `http://localhost:9292`) → `server.url`, then `cap run ios`. Start `bun run dev` first. Add `--target <simulator UDID>` to skip the device prompt. |
| `bun run ios:build` | `nuxt generate` with `NUXT_PUBLIC_API_BASE_URL` baked in, then `cap sync ios`. |
| `bun run ios:sync` | `cap sync ios` (re-copies `.output/public`, updates native plugins). |

- In live-reload mode the WebView loads the dev server, so the page and `/api/*` share one origin. The Simulator shares the Mac's network, so `localhost` works. A physical device needs `--host` on the dev server and `CAP_LIVE_RELOAD_URL=http://<mac-lan-ip>:9292`.
- **CapacitorHttp/CapacitorCookies are only for the bundled build** (`enabled: !liveReloadUrl` in `capacitor.config.ts`). In the bundled build they avoid CORS and third-party-cookie blocking between `capacitor://localhost` and the API. In live reload they break every absolute-URL GET ("Load failed"): their proxy can't intercept an `http://` server URL on iOS. Don't turn them on unconditionally.
- `ios:dev` writes the dev `server.url` into `ios/App/App/capacitor.config.json`. Run `ios:build` before any release build.
- better-auth trusts `capacitor://localhost` (`server/lib/auth.ts`).
- **Xcode 27** (`/Applications/Xcode-27.3.0.app`) has no Simulator.app; it uses DeviceHub.app. If `cap run` fails with "No application knows how to open URL devices://…", register it once: `/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f /Applications/Xcode-27.3.0.app/Contents/Applications/DeviceHub.app`
- Simulators: iPhone 18 Pro, iPad Pro 13-inch (M5), etc. (iOS 27.3). Useful commands: `xcrun simctl list devices booted`, `xcrun simctl launch --terminate-running-process booted com.aldas.rssfeed`, `xcrun simctl io booted screenshot <file>.png`.
- **T3 Code Device panel**: simulators run on this home Mac and show up in T3 Code's Device panel. Agents can open and use them with device tools when "Agents can use devices" is on.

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
| `NUXT_PUBLIC_API_BASE_URL` | API origin baked into the iOS build (empty on web = same origin) |
| `CAP_LIVE_RELOAD_URL` | Dev server URL for `ios:dev` |

## Servers & deploy

- Personal apps deploy to the Hetzner VPS **code-arena-us** (Tailscale `100.124.232.123`, SSH alias `dokploy-ts`) via Dokploy at https://dokploy.aldas.dev.
- Docker images are built by GitHub Actions and pushed to GHCR; Dokploy only pulls. **Never build on the VPS.** Public SSH is closed; use Tailscale only.
- DigitalOcean `business-us-01` is ISSPOL-only. **Never deploy there.**
- DNS is in Cloudflare.
- This repo has no Dockerfile or image workflow yet. The old Railway deployment (`rss.alde.dev`) is gone.

## Open items (ask Jonathan, don't assume)

- **Production API URL is not decided.** `rss.alde.dev` has no DNS record. `ios:build` still defaults to it, so pass `NUXT_PUBLIC_API_BASE_URL` explicitly once a URL is chosen.
- **Native Google sign-in doesn't work.** Google blocks OAuth in embedded WebViews, and the callback lands on the website. Options: native Google Sign-In plugin + better-auth ID-token sign-in, a system-browser flow with a deep link back, or an email/password screen.
- **Safe-area padding:** the header sits under the iPhone status bar.
- Bundle ID (`com.aldas.rssfeed`), app name ("RSS Feed" vs "RSS Reader" vs "Plexo" on the login page), app icon and splash screen are still placeholders/undecided.
- TestFlight comes later, via an App Store Connect API key + fastlane.
- Branch `docs/real-readme` (a README rewrite) conflicts with `main`'s README (iOS sections) and still needs a manual merge.
