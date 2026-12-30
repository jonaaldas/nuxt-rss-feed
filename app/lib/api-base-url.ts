/**
 * Origin for /api/* calls (tRPC + better-auth), without a trailing slash.
 *
 * Empty on the web (same origin). In the Capacitor iOS app it is the deployed
 * HTTPS API, baked in at `nuxt generate` time from NUXT_PUBLIC_API_BASE_URL.
 * Nuxt applies that env var directly over runtime config, so normalise here
 * rather than in nuxt.config.ts.
 */
export const useApiBaseUrl = (): string =>
  (useRuntimeConfig().public.apiBaseUrl || '').replace(/\/+$/, '');
