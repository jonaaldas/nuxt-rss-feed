import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Two modes:
 *
 * - Bundled (default; `ios:build` / `ios:sync`): the app ships the static
 *   client from `nuxt generate` (webDir) and calls the deployed API over HTTPS
 *   via `runtimeConfig.public.apiBaseUrl` (NUXT_PUBLIC_API_BASE_URL).
 *
 * - Live reload (`ios:dev`): CAP_LIVE_RELOAD_URL points the WebView at the
 *   Nuxt dev server, so edits show up instantly and /api/* is the local
 *   server. The iOS Simulator shares the Mac's network, so localhost works;
 *   for a physical device use http://<your-mac-LAN-IP>:9292.
 *
 * The server URL is written into the native project on every `cap sync`/
 * `cap copy`/`cap run`, so always run `ios:build` or `ios:sync` (without
 * CAP_LIVE_RELOAD_URL) before archiving a release build.
 */
const liveReloadUrl = process.env.CAP_LIVE_RELOAD_URL;

const config: CapacitorConfig = {
  appId: 'com.aldas.rssfeed',
  appName: 'RSS Feed',
  webDir: '.output/public',
  ...(liveReloadUrl
    ? {
        server: {
          url: liveReloadUrl,
          cleartext: true,
        },
      }
    : {}),
  plugins: {
    // Route fetch/XHR through native networking: avoids CORS between
    // capacitor://localhost and the API origin, and keeps the better-auth
    // session cookie in the native cookie store (WKWebView would otherwise
    // treat it as a blocked third-party cookie).
    CapacitorHttp: {
      enabled: true,
    },
    CapacitorCookies: {
      enabled: true,
    },
  },
};

export default config;
