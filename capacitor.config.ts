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
  // Native bridge logs can include sign-in tokens and session cookies.
  loggingBehavior: 'none',
  ...(liveReloadUrl
    ? {
        server: {
          url: liveReloadUrl,
          cleartext: true,
        },
      }
    : {}),
  plugins: {
    // Bundled build only: route fetch/XHR through native networking. That
    // avoids CORS between capacitor://localhost and the API origin, and keeps
    // the better-auth session cookie in the native cookie store (WKWebView
    // would otherwise treat it as a blocked third-party cookie).
    //
    // Off in live-reload mode: the page and /api/* share the dev server's
    // origin, so it isn't needed, and CapacitorHttp's GET proxy
    // (/_capacitor_http_interceptor_) can't intercept an http:// server URL
    // on iOS, so every absolute-URL GET (e.g. better-auth get-session) fails
    // with "Load failed".
    CapacitorHttp: {
      enabled: !liveReloadUrl,
    },
    CapacitorCookies: {
      enabled: !liveReloadUrl,
    },
  },
};

export default config;
