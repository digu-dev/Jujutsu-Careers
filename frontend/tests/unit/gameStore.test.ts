import { describe, expect, it } from 'vitest'
import { testEvents } from '../../src/content/testEvents'
import { createGameStore } from '../../src/store/gameStore'
import type { GameState } from '../../src/engine/types'
import type {
  SaveEnvelope,
  SavePersistence,
  SaveSlot,
} from '../../src/persistence/save'

const createCharacter = () => ({
  id: 'character',
  name: 'Store test',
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
})

const createPersistence = () => {
  const saves = new Map<SaveSlot, SaveEnvelope>()
  const persistence: SavePersistence = {
    save: (slot, state) => {
      const envelope: SaveEnvelope = {
        version: 1,
        revision: (saves.get(slot)?.revision ?? 0) + 1,
        deviceId: 'test-device',
        updatedAt: '2026-01-01T00:00:00.000Z',
        syncStatus: 'pendente',
        closed: state.status === 'dead' || state.character.vitals.isDead,
        state,
      }
      saves.set(slot, envelope)
      return envelope
    },
    load: (slot) => saves.get(slot) ?? null,
    exportJson: (slot) => JSON.stringify(saves.get(slot)),
    importJson: (slot, json) => {
      const envelope = JSON.parse(json) as SaveEnvelope
      saves.set(slot, envelope)
      return envelope
    },
    enqueue: async () => {},
    listOutbox: async () => [],
    removeOutbox: async () => {},
    setSyncStatus: async (slot, revision, syncStatus) => {
      const current = saves.get(slot)
      if (!current || current.revision !== revision) {
        return null
      }
      const updated = { ...current, syncStatus }
      saves.set(slot, updated)
      return updated
    },
  }
  return { persistence, saves }
}

describe('game store', () => {
  it('starts, draws a month, chooses, advances, and ends the month', () => {
    const { persistence, saves } = createPersistence()
    const store = createGameStore({ localStore: persistence, catalog: testEvents })

    store.getState().novoJogo({
      slot: 1,
      seed: 'store-seed',
      character: createCharacter(),
    })
    store.getState().sortearMes()

    const firstEvent = store.getState().monthlyEvents[0].event
    store.getState().escolher(firstEvent.choices[0].id)
    store.getState().avancarEvento()
    store.getState().fimDoMes()

    expect(store.getState().game?.month).toBe(2)
    expect(store.getState().currentEventIndex).toBe(0)
    expect(store.getState().monthlyEvents).toHaveLength(0)
    expect(saves.get(1)?.revision).toBeGreaterThan(0)
    expect(store.getState().monthSummary?.month).toBe(1)
  })

  it('does nothing when no game is active and loads a saved game', () => {
    const { persistence } = createPersistence()
    const store = createGameStore({ localStore: persistence, catalog: testEvents })

    store.getState().sortearMes()
    expect(store.getState().game).toBeNull()
    expect(store.getState().carregar(1)).toBe(false)

    const state: GameState = {
      ...({
        ...store.getState().game,
        seed: 'loaded',
      } as GameState),
      character: createCharacter(),
    }
    persistence.save(1, state)
    expect(store.getState().carregar(1)).toBe(true)
    expect(store.getState().game?.seed).toBe('loaded')
  })
})
