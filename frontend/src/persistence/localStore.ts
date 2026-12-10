import type { GameState } from '../engine/types'

export const CURRENT_SAVE_VERSION = 1
export const SAVE_SLOTS = [1, 2, 3] as const
export type SaveSlot = (typeof SAVE_SLOTS)[number]

export type SyncStatus =
  | 'sincronizado'
  | 'pendente'
  | 'enviando'
  | 'offline'
  | 'conflito'

export type SaveEnvelope = {
  version: number
  revision: number
  deviceId: string
  updatedAt: string
  syncStatus: SyncStatus
  closed: boolean
  state: GameState
}

export type OutboxEntry = {
  id: string
  slot: SaveSlot
  envelope: SaveEnvelope
}

export interface OutboxStore {
  put: (entry: OutboxEntry) => Promise<void>
  list: () => Promise<OutboxEntry[]>
  remove: (id: string) => Promise<void>
  update: (entry: OutboxEntry) => Promise<void>
}

export interface LocalStore {
  save: (slot: SaveSlot, state: GameState) => SaveEnvelope
  load: (slot: SaveSlot) => SaveEnvelope | null
  clearAll: () => Promise<void>
  exportJson: (slot: SaveSlot) => string
  importJson: (slot: SaveSlot, json: string) => SaveEnvelope
  enqueue: (envelope: SaveEnvelope, slot: SaveSlot) => Promise<void>
  listOutbox: () => Promise<OutboxEntry[]>
  removeOutbox: (id: string) => Promise<void>
  setSyncStatus: (
    slot: SaveSlot,
    revision: number,
    syncStatus: SyncStatus,
  ) => Promise<SaveEnvelope | null>
}

interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

const storageKey = (slot: SaveSlot): string => `jujutsu-career.save.${slot}`
const deviceKey = 'jujutsu-career.device-id'
const outboxDatabase = 'jujutsu-career-outbox'
const outboxStoreName = 'entries'

const createDeviceId = (): string =>
  `device-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`

const getDeviceId = (storage: StorageLike): string => {
  const existing = storage.getItem(deviceKey)
  if (existing) {
    return existing
  }

  const deviceId = createDeviceId()
  storage.setItem(deviceKey, deviceId)
  return deviceId
}

const isGameState = (value: unknown): value is GameState => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<GameState>
  return (
    typeof candidate.seed === 'string' &&
    typeof candidate.month === 'number' &&
    typeof candidate.eventIndex === 'number' &&
    typeof candidate.status === 'string' &&
    Array.isArray(candidate.history) &&
    typeof candidate.character === 'object' &&
    candidate.character !== null
  )
}

const closeState = (state: GameState): GameState => ({
  ...state,
  status: 'dead',
  character: {
    ...state.character,
    vitals: {
      ...state.character.vitals,
      health: 0,
      isDead: true,
    },
  },
})

const normalizeEnvelope = (envelope: SaveEnvelope): SaveEnvelope => {
  const closed =
    envelope.closed ||
    envelope.state.status === 'dead' ||
    envelope.state.character.vitals.isDead

  return {
    ...envelope,
    version: CURRENT_SAVE_VERSION,
    closed,
    syncStatus: closed ? envelope.syncStatus : envelope.syncStatus,
    state: closed ? closeState(envelope.state) : envelope.state,
  }
}

export const migrateSave = (value: unknown): SaveEnvelope => {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid save data')
  }

  const raw = value as Partial<SaveEnvelope>
  if (!isGameState(raw.state)) {
    throw new Error('Save data has no valid game state')
  }
  if (raw.version !== undefined && raw.version > CURRENT_SAVE_VERSION) {
    throw new Error('Save data version is newer than this game')
  }

  return normalizeEnvelope({
    version: CURRENT_SAVE_VERSION,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
    deviceId: typeof raw.deviceId === 'string' ? raw.deviceId : 'legacy-device',
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : new Date(0).toISOString(),
    syncStatus: raw.syncStatus ?? 'pendente',
    closed: raw.closed === true,
    state: raw.state,
  })
}

class MemoryOutbox implements OutboxStore {
  private readonly entries = new Map<string, OutboxEntry>()

  async put(entry: OutboxEntry): Promise<void> {
    this.entries.set(entry.id, entry)
  }

  async list(): Promise<OutboxEntry[]> {
    return Array.from(this.entries.values())
  }

  async remove(id: string): Promise<void> {
    this.entries.delete(id)
  }

  async update(entry: OutboxEntry): Promise<void> {
    this.entries.set(entry.id, entry)
  }
}

export const createMemoryOutbox = (): OutboxStore => new MemoryOutbox()

const createIndexedDbOutbox = (): OutboxStore => {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is unavailable')
  }

  const open = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open(outboxDatabase, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(outboxStoreName, { keyPath: 'id' })
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'))
    })

  const transaction = async (
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest | void,
  ): Promise<unknown> => {
    const database = await open()
    return new Promise((resolve, reject) => {
      const request = operation(database.transaction(outboxStoreName, mode).objectStore(outboxStoreName))
      if (!request) {
        resolve(undefined)
        return
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
    })
  }

  return {
    put: async (entry) => {
      await transaction('readwrite', (store) => store.put(entry))
    },
    list: async () => {
      const result = await transaction('readonly', (store) => store.getAll())
      return result as OutboxEntry[]
    },
    remove: async (id) => {
      await transaction('readwrite', (store) => store.delete(id))
    },
    update: async (entry) => {
      await transaction('readwrite', (store) => store.put(entry))
    },
  }
}

const browserStorage = (): StorageLike => {
  if (typeof window === 'undefined') {
    throw new Error('localStorage is unavailable outside a browser')
  }
  return window.localStorage
}

export const createLocalStore = (
  storage?: StorageLike,
  outbox?: OutboxStore,
): LocalStore => {
  const targetStorage = storage ?? browserStorage()
  const targetOutbox =
    outbox ?? (typeof indexedDB === 'undefined' ? createMemoryOutbox() : createIndexedDbOutbox())

  const read = (slot: SaveSlot): SaveEnvelope | null => {
    const raw = targetStorage.getItem(storageKey(slot))
    return raw ? migrateSave(JSON.parse(raw)) : null
  }

  return {
    save: (slot, state) => {
      const previous = read(slot)
      const closed = state.status === 'dead' || state.character.vitals.isDead
      const envelope = normalizeEnvelope({
        version: CURRENT_SAVE_VERSION,
        revision: (previous?.revision ?? 0) + 1,
        deviceId: getDeviceId(targetStorage),
        updatedAt: new Date().toISOString(),
        syncStatus: 'pendente',
        closed,
        state: closed ? closeState(state) : state,
      })
      targetStorage.setItem(storageKey(slot), JSON.stringify(envelope))
      return envelope
    },
    load: read,
    clearAll: async () => {
      for (const slot of SAVE_SLOTS) {
        targetStorage.setItem(storageKey(slot), '')
      }
      targetStorage.setItem(deviceKey, '')
      for (const entry of await targetOutbox.list()) {
        await targetOutbox.remove(entry.id)
      }
    },
    exportJson: (slot) => {
      const envelope = read(slot)
      if (!envelope) {
        throw new Error(`Save slot ${slot} is empty`)
      }
      return JSON.stringify(envelope)
    },
    importJson: (slot, json) => {
      const envelope = migrateSave(JSON.parse(json))
      targetStorage.setItem(storageKey(slot), JSON.stringify(envelope))
      return envelope
    },
    enqueue: async (envelope, slot) => {
      await targetOutbox.put({
        id: `${slot}:${envelope.revision}`,
        slot,
        envelope,
      })
    },
    listOutbox: () => targetOutbox.list(),
    removeOutbox: (id) => targetOutbox.remove(id),
    setSyncStatus: async (slot, revision, syncStatus) => {
      const current = read(slot)
      if (!current || current.revision !== revision) {
        return null
      }
      const updated = { ...current, syncStatus }
      targetStorage.setItem(storageKey(slot), JSON.stringify(updated))
      const entries = await targetOutbox.list()
      const entry = entries.find((candidate) => candidate.id === `${slot}:${revision}`)
      if (entry) {
        await targetOutbox.update({
          ...entry,
          envelope: updated,
        })
      }
      return updated
    },
  }
}
