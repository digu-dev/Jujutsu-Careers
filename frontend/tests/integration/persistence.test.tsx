import { describe, expect, it } from 'vitest'
import { testEvents } from '../../src/content/testEvents'
import { createLocalStore, createMemoryOutbox } from '../../src/persistence/localStore'
import { SyncManager } from '../../src/persistence/syncManager'
import { createGameStore } from '../../src/store/gameStore'

const createStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
}

const character = {
  id: 'character',
  name: 'Integration',
  stats: {
    cursedEnergy: 20,
    control: 20,
    physicalStrength: 20,
    intelligence: 20,
    charisma: 20,
  },
  vitals: {
    health: 100,
    maximumHealth: 100,
    fatigue: 0,
    stress: 0,
    isDead: false,
  },
  rank: 4 as const,
  techniqueId: 'technique',
  originId: 'origin',
  decisionProfile: {
    aggressive: 0,
    cautious: 0,
    social: 0,
    ambitious: 0,
    dark: 0,
    ethical: 0,
  },
  npcRelations: {},
  merit: 0,
  reputation: 0,
  flags: {},
  traumas: [],
  schedule: [],
}

describe('game store persistence integration', () => {
  it('writes only after an event choice and marks the save pending', async () => {
    const localStore = createLocalStore(createStorage(), createMemoryOutbox())
    const store = createGameStore({ localStore, catalog: testEvents })

    store.getState().novoJogo({ slot: 1, seed: 'integration', character })
    store.getState().sortearMes()
    expect(localStore.load(1)).toBeNull()

    const event = store.getState().monthlyEvents[0].event
    store.getState().escolher(event.choices[0].id)
    await Promise.resolve()

    expect(localStore.load(1)?.syncStatus).toBe('pendente')
    expect(await localStore.listOutbox()).toHaveLength(1)
  })

  it('synchronizes a terminal event immediately through the store', async () => {
    const localStore = createLocalStore(createStorage(), createMemoryOutbox())
    const calls: Array<{ reason?: string; priority?: boolean }> = []
    const syncManager = new SyncManager(localStore, {
      save: async (_slot, envelope, options) => {
        calls.push(options ?? {})
        return { status: 'sincronizado' as const, envelope }
      },
      load: async () => null,
    })
    const store = createGameStore({
      localStore,
      syncManager,
      catalog: [
        {
          id: 'terminal-event',
          titleKey: 'events.terminal.title',
          descriptionKey: 'events.terminal.description',
          month: 0,
          weight: 1,
          choices: [
            {
              id: 'die',
              labelKey: 'events.terminal.choice',
              outcome: {
                id: 'die-outcome',
                textKey: 'events.terminal.outcome',
                effects: [{ hp: -100 }],
              },
            },
          ],
        },
      ],
    })

    store.getState().novoJogo({ slot: 1, seed: 'terminal', character })
    store.getState().sortearMes()
    store.getState().escolher('die')
    await Promise.resolve()
    await Promise.resolve()
    await syncManager.sync()

    expect(store.getState().game?.status).toBe('dead')
    expect(calls.at(-1)).toMatchObject({ reason: 'terminal' })
    expect(await localStore.listOutbox()).toHaveLength(0)
  })
})
