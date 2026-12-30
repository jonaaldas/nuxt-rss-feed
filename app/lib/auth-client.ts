import { createAuthClient } from 'better-auth/vue';
import { useApiBaseUrl } from './api-base-url';

const createClient = (baseURL?: string) => createAuthClient({ baseURL });
type AuthClient = ReturnType<typeof createClient>;

export type Session = AuthClient['$Infer']['Session'];

let client: AuthClient | undefined;

/**
 * Shared better-auth client.
 *
 * Web: `apiBaseUrl` is empty, so better-auth uses the page's own origin.
 * Native (Capacitor): `apiBaseUrl` is the deployed HTTPS API.
 *
 * Call it from setup, a plugin or route middleware (it reads runtime config
 * on first use); the instance is cached afterwards.
 */
export const useAuthClient = (): AuthClient => {
  client ??= createClient(useApiBaseUrl() || undefined);
  return client;
};
