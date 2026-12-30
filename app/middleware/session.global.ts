import { useAuthClient } from '~/lib/auth-client';
import { useAuthStore } from '~/stores/auth';

export default defineNuxtRouteMiddleware(async (to, from) => {
  if (import.meta.client) {
    const { data: session } = await useAuthClient().getSession();
    const authStore = useAuthStore();
    authStore.session = session;
  }
});