import { defineNuxtPlugin } from "nuxt/app";
import { createTRPCNuxtClient, httpBatchLink } from "trpc-nuxt/client";
import type { AppRouter } from "../../server/trpc/routers/_app";
import { useApiBaseUrl } from "../lib/api-base-url";

export default defineNuxtPlugin(() => {
  // Empty on the web (same-origin); the deployed API origin in the iOS app.
  const apiBaseUrl = useApiBaseUrl();

  const trpc = createTRPCNuxtClient<AppRouter>({
    links: [httpBatchLink({ url: `${apiBaseUrl}/api/trpc` })],
  });

  return {
    provide: {
      trpc,
    },
  };
});
