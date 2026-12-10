import { createLocalStore, type LocalStore } from './localStore'
import { SyncManager } from './syncManager'
import { createConfiguredSupabaseRemoteStore } from './supabaseRemoteStore'
import { readSupabaseConfig } from './supabaseClient'

export type BrowserPersistence = {
  localStore: LocalStore
  syncManager?: SyncManager
}

let instance: BrowserPersistence | undefined

export const getBrowserPersistence = (): BrowserPersistence => {
  if (typeof window === 'undefined') {
    throw new Error('Browser persistence is unavailable outside a browser')
  }
  if (instance) {
    return instance
  }

  const localStore = createLocalStore()
  const syncManager = readSupabaseConfig()
    ? new SyncManager(localStore, createConfiguredSupabaseRemoteStore())
    : undefined
  instance = { localStore, syncManager }
  return instance
}
