# RSS Reader progress · 2026-12-30

## Current goal

Jonathan wants a morning inbox on iPhone and iPad for RSS subscriptions and links he shares from Substack, X and YouTube.

## iPhone and iPad

Commit `bd62486` replaced the Capacitor wrapper and its native Google sign-in bridge with an Expo SDK 58 starter. The previous iOS implementation is available in Git at `bd62486^:ios/App/App`. Capacitor displayed the Nuxt interface. The feed list, article reader and favorites remain in `app/pages/dashboard/`, and web sign-in remains in `app/pages/login.vue`.

The Expo app keeps the bundle ID `com.aldas.rssfeed`. A white screen with “RSS Feed” centered is the entire current UI in `mobile/App.tsx`. The native app has no sign-in, feed data or reader screens yet.

TypeScript and Expo dependency checks passed. The iOS release build was installed and visually verified on the iPhone 18 Pro and iPad Pro 13-inch (M5) simulators running iOS 27.3. It runs without Metro. Physical devices remain untested.

Both simulators initially showed a black screen because saved iOS scene sessions still referenced `SwiftUI.AppSceneDelegate` from the previous app. Backing up and moving only `KnownSceneSessions` out of each app’s saved state fixed startup. The original Expo configuration worked on both simulators. No scene delegate override was needed.

From the repository root, run `bun install --cwd mobile` and then `bun run mobile` for Expo Go or `bun run ios:dev` for the simulator. To check the mobile build, run `bun run tsc --noEmit`, `bun run expo install --check` and `bun run expo export --platform ios` inside `mobile/`.

Next, choose the API origin and sign-in flow, connect the native client to Better Auth and tRPC, then port the feed list, article reader and favorites. Verify session persistence and safe areas on both device sizes.

## Local website

The homepage at `http://localhost:9292` loaded and Get Started opened the login page. The Nuxt production build and all nine RSS tests passed. The protected feed endpoint returned HTTP 401 without a session, as expected.

Google sign-in returned HTTP 500. This checkout has no local `.env`. Configure the development database, Better Auth and Google OAuth using the variable names in `CLAUDE.md`, then retry sign-in. Authenticated feeds and favorites remain unverified.

## How articles reach the reader

- `server/lib/rss.ts` downloads XML. Errors identify the host and omit paths, queries and raw request messages, which may contain subscription tokens.
- `server/lib/parse-feed.ts` exposes `parseFeed(xml, url)` for offline tests. It uses rss-parser for XML and Cheerio's slim build for HTML. Full content wins over descriptions and summaries. The reader gets HTML in `content` and up to 320 characters of plain text in `contentSnippet`. Relative article and media URLs are resolved before rendering. DOMPurify in the Vue reader remains the HTML sanitization step.
- `types/rss.ts` defines the Zod schema and derives the TypeScript type. Missing dates remain empty. IDs prefer the publisher GUID or Atom ID, then the link, enclosure URL or a deterministic hash. The first occurrence of an ID wins within a feed. An edit can change a hash-based ID.
- `server/trpc/routers/rss.ts` uses the same parser for adding and refreshing subscriptions. Refresh waits for database writes and cache invalidation. The sidebar clears its loading state on failure as well as success.
- Storage is unchanged. Each subscription still holds a JSON array of items. Existing rows get normalized on the next successful refresh. Favorites are independent snapshots and are not rewritten. The reader still accepts legacy encoded fields. No migration is required.

## Verification

The following passed locally. Run from the repository root with Bun dependencies installed.

```sh
bun test
npx nuxi prepare
npx -y -p vue-tsc@3 -p typescript@5.9 vue-tsc --noEmit -p .nuxt/tsconfig.app.json
npx -y -p typescript@5.9 tsc --noEmit -p .nuxt/tsconfig.server.json
bun run build
git diff --check
```

Nine tests in `tests/rss.test.ts` use synthetic XML and a loopback HTTP server. They cover encoded HTML, preview text, favorite schema validation, Atom dates, IDs, duplicates, enclosures, relative links, invalid feeds and error redaction. Type-only imports in the RSS, favorites and cache code fixed the six previously documented app typecheck errors.

## What to verify next

1. With a configured development account and PostgreSQL, add a full-content RSS feed and a summary-only Atom feed. Open each article, save a favorite, refresh, then reopen the app and check previews, images, dates and favorites. This authenticated flow and real publisher feeds were not tested in this pass.
2. Refresh still uses Promise.all across subscriptions. A failed download or parse can prevent updates to healthy feeds. Consider isolating failures and retaining the last good copy per feed.
3. Refresh replaces each feed's current array. Entries can drop out when publishers rotate their feeds. A durable per-article library, scheduled polling, Share Sheet capture and a unified inbox remain future work. Summary-only feeds only show what the publisher supplies.
