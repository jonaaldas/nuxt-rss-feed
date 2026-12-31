# RSS Reader progress · 2026-12-30

## Current goal

Jonathan wants a morning inbox on iPhone and iPad for RSS subscriptions and links he shares from Substack, X and YouTube. This pass covers RSS and Atom article parsing only. He explicitly deferred sign-in work and withdrew the Expo migration idea. Keep Nuxt and Capacitor in place. Read CLAUDE.md for local conventions.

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

## Earlier iOS work

The iOS safe-area and native Google Sign-In changes are in separate commits. The native flow still needs OAuth configuration and end-to-end verification. No credentials belong in this file.
