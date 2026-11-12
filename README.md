# RSS Reader

A personal RSS reader built with Nuxt. Sign in, subscribe to feed URLs, browse articles in a dashboard, and save favorites to read later. Feed data and account information are stored in PostgreSQL.

## Features

- Sign in with Google and access an authenticated dashboard.
- Add and delete feeds, browse their articles, and manually refresh subscribed feeds.
- Search article titles and content across feeds with Fuse.js fuzzy search.
- Read feed-provided HTML sanitized with DOMPurify, see an estimated reading time, or open the original article.
- Save and remove favorites, with article snapshots persisted alongside their GUIDs.
- Switch between light, dark, and system themes.

The login screen currently exposes Google sign-in. Better Auth also enables email/password authentication on the server, but there is no email/password login form. Profile editing, password changes, and billing in the settings dialog are placeholders. Feed refresh is user-triggered; there is no background refresh scheduler.

## Tech stack

- **App:** Nuxt 4, Vue 3, TypeScript, and Nitro server routes. The frontend runs as a client-rendered app (`ssr: false`).
- **State and requests:** Pinia, Pinia Colada, and tRPC 11 through `trpc-nuxt`, with Zod input validation.
- **UI:** Tailwind CSS 4, shadcn-vue/Reka UI components, Nuxt Icon, and Lucide icons.
- **Database:** PostgreSQL, Drizzle ORM, `postgres` (Postgres.js), and Drizzle Kit migrations.
- **Authentication:** Better Auth with the Drizzle PostgreSQL adapter and Google OAuth.
- **Feeds and caching:** `rss-parser`, `ofetch`, and Nitro storage backed by local files in development and Redis in production.
- **Tooling:** Bun for dependency management and scripts; Docker Compose for a local database.

## How the app is organized

| Route | Purpose |
| --- | --- |
| `/` | Public landing page |
| `/login` | Google sign-in |
| `/dashboard/feed` | Feed grid and selected feed's articles |
| `/dashboard/feed/:feed_id/article/:article_id` | Article reader and favorite toggle |
| `/dashboard/favorites` | Saved article snapshots and removal controls |

Dashboard pages use auth middleware, and all RSS/favorites tRPC procedures require a session. The tRPC context resolves the Better Auth session from request headers and provides the current user and database connection.

- [`server/trpc/routers/rss.ts`](server/trpc/routers/rss.ts) lists, fetches, saves, refreshes, and deletes feeds through `/api/trpc`.
- [`server/trpc/routers/favorites.ts`](server/trpc/routers/favorites.ts) lists favorites, looks up an article's favorite, upserts its snapshot, and removes it.
- [`server/lib/auth.ts`](server/lib/auth.ts) configures authentication, served through `/api/auth/*`.
- [`server/database/schema.ts`](server/database/schema.ts) defines the auth tables (`user`, `session`, `account`, `verification`), `rss_feed` with metadata and JSONB article arrays, and `favorite_article` with JSONB snapshots. Favorites are unique per user and article GUID. Feed URLs currently have a global unique constraint, so the same URL cannot be saved by multiple users.
- [`server/lib/redis.ts`](server/lib/redis.ts) caches database query results for feeds, favorite lists, and individual favorites by user. Keys have development/production prefixes; mutations invalidate the relevant entries. No expiration is set by these helpers. [`nuxt.config.ts`](nuxt.config.ts) uses the ignored `cache/` directory during development and Redis in production. Authentication sessions remain in PostgreSQL.

## Environment variables

No `.env.example` is checked in. Create a local `.env` file (ignored by Git) with your own configuration. Variable names below come from the source; no credentials or sample values are included.

| Variable | Used for |
| --- | --- |
| `DATABASE_URL_DEV` | Application database connection outside production |
| `DATABASE_URL` | Production application database connection, Nuxt runtime config, and Drizzle Kit commands |
| `NUXT_BETTER_AUTH_URL` | Better Auth base URL and trusted app origin |
| `NUXT_BETTER_AUTH_SECRET` | Better Auth secret |
| `NUXT_GOOGLE_CLIENT_ID` | Google OAuth client ID for sign-in |
| `NUXT_GOOGLE_CLIENT_SECRET` | Google OAuth client secret for sign-in |
| `REDIS_URL` | Production Nitro cache connection; development uses filesystem storage |
| `NUXT_PRODUCTION_DATABASE_URL_MIGRATIONS` | Database connection used only by the production migration script; also declared in Nuxt runtime config |
| `NODE_ENV` | Selects production or development database and cache key behavior; managed by the Nuxt commands |

`REDISHOST`, `REDISPORT`, `REDIS_PASSWORD`, and `REDISUSER` are referenced only by console logging in `nuxt.config.ts`. They are not required connection settings; the Redis storage driver uses `REDIS_URL`.

## Local setup

You need Bun, Docker with Docker Compose, and Google OAuth credentials to use the login screen.

1. Supply a local `docker-compose.yml` with a PostgreSQL service named `db`, a published database port, and persistent storage. The Compose file is ignored and is **not included in this repository**. Choose the database name and credentials in that file to match your local connection URLs.
2. Create `.env` using the variable names above. Set both `DATABASE_URL_DEV` and `DATABASE_URL` to the intended local database: the app uses the former, while Drizzle Kit uses the latter. Configure the auth URL for the local app origin and provide the auth secret and Google OAuth credentials. Redis is not needed for development.
3. Install dependencies, start PostgreSQL, and apply the committed migrations once the database is ready:

   ```bash
   bun install
   docker compose up -d db
   bun run db:migrate
   ```

4. Start Nuxt and open <http://localhost:9292>:

   ```bash
   bunx nuxt dev
   ```

The existing `bun run dev` script is `nuxt dev && docker compose up -d db`. Its database command runs only after Nuxt exits successfully, so start the database separately as shown above. `bunx nuxt dev` runs the development server without that trailing command.

## Database scripts

The schema lives in `server/database/schema.ts`, and committed SQL migrations live in `server/database/migrations/`. Drizzle Kit reads `drizzle.config.ts` and targets `DATABASE_URL`, including during local development.

| Command | Purpose |
| --- | --- |
| `bun run db:generate` | Generate SQL migrations from schema changes |
| `bun run db:migrate` | Apply committed migrations using Drizzle Kit |
| `bun run db:push` | Apply schema changes directly without generating migration files |
| `bun run db:studio` | Open Drizzle Studio to inspect the configured database |
| `bun run db:migrate:prod` | Run `scripts/migrate.ts` against `NUXT_PRODUCTION_DATABASE_URL_MIGRATIONS` |

Use migrations to initialize a fresh database. The production migration script explicitly invokes Node, so that command also requires a Node version capable of running TypeScript files. Apply migrations as a separate step; building and starting the app do not apply them.

## Build and start

Provide production database, authentication, and Redis configuration when building and running the app. The production application uses `DATABASE_URL`; the production migration script uses its separate migration URL.

```bash
bun run build
bun run start
```

`build` creates `.output/`, and `start` runs `.output/server/index.mjs` with Bun. To preview a production build locally:

```bash
bun run preview
```

Although `bun run generate` exists, authentication, tRPC, PostgreSQL access, and caching require a running server for the full application.
