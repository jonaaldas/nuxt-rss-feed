// An empty API base uses the current web origin.
export const useApiBaseUrl = (): string =>
  (useRuntimeConfig().public.apiBaseUrl || '').replace(/\/+$/, '');
