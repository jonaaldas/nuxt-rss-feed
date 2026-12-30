# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## iOS app (Capacitor)

The iPhone/iPad app is a Capacitor shell (`ios/`, appId `com.aldas.rssfeed`)
around the static client from `nuxt generate`. It has no server of its own:
tRPC and better-auth calls go to the deployed API, set at build time by
`NUXT_PUBLIC_API_BASE_URL` (exposed as `runtimeConfig.public.apiBaseUrl`;
empty = same origin, which is what the web deployment uses).

Requires full Xcode (not just the Command Line Tools):

```bash
xcodes install --latest          # signs in with your Apple ID
sudo xcode-select -s /Applications/Xcode*.app
```

| Script | What it does |
| --- | --- |
| `bun run ios:build` | `nuxt generate` with `NUXT_PUBLIC_API_BASE_URL` (default `https://rss.alde.dev`), then `cap sync ios`. Use before every release build. |
| `bun run ios:sync` | `cap sync ios`: re-copies the current `.output/public` and updates native plugins. |
| `bun run ios:dev` | Live reload: loads the Nuxt dev server in the iOS Simulator. Start `bun run dev` first. |

Override the API: `NUXT_PUBLIC_API_BASE_URL=https://example.com bun run ios:build`.

Live reload on a physical device: run the dev server with `--host`, then
`CAP_LIVE_RELOAD_URL=http://<mac-lan-ip>:9292 bun run ios:dev`.

`ios:dev` writes the dev server URL into the native project. Run `ios:build`
(or `ios:sync`) afterwards so a release build doesn't point at your Mac.

Troubleshooting:

- **Blank white screen in `ios:dev`**: `bun run dev` uses `nuxt dev --no-fork`
  on purpose. With @nuxt/cli 3.29 on Node 26, the forked dev proxy drops all
  response headers, including `Content-Type`, so WebKit refuses to run the
  JavaScript modules.
- **`cap run` fails with "No application knows how to open URL devices://…"**
  (Xcode 27 replaced Simulator.app with DeviceHub.app): register it once with
  `/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f /Applications/Xcode*.app/Contents/Applications/DeviceHub.app`,
  or open DeviceHub once from Finder.
