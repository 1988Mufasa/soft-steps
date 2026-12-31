/** CI / dev only: lets Playwright read and seed decrypted storage. Never loaded in production. */
import { flushSecureStorage, secureStorage } from './security/secureStorage'

type E2EStore = typeof secureStorage & { flush: () => Promise<boolean> }

declare global {
  interface Window {
    __SOFT_STEPS_E2E_STORE__?: E2EStore
    __SOFT_STEPS_E2E_SEEDS__?: Array<(store: E2EStore) => void>
  }
}

export async function installE2EStorageHook() {
  const store: E2EStore = { ...secureStorage, flush: () => flushSecureStorage() }
  window.__SOFT_STEPS_E2E_STORE__ = store
  for (const seed of window.__SOFT_STEPS_E2E_SEEDS__ ?? []) seed(store)
  await store.flush()
}
