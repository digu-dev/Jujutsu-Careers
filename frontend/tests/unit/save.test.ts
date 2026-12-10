import { describe, expect, it } from 'vitest'
import {
  createLocalSavePersistence,
  migrateSave,
} from '../../src/persistence/save'
import type { GameState } from '../../src/engine/types'

const createStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  }
}

const state: GameState = {
  seed: 'save-seed',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [],
  character: {
    id: 'character',
    name: 'Save test',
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
    rank: 4,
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
  },
}

describe('local save persistence', () => {
  it('saves three-slot envelopes with revision metadata', () => {
    const persistence = createLocalSavePersistence(createStorage())
    const first = persistence.save(1, state)
    const second = persistence.save(1, state)

    expect(first).toMatchObject({
      version: 1,
      revision: 1,
      closed: false,
    })
    expect(second.revision).toBe(2)
    expect(second.deviceId).toBe(first.deviceId)
    expect(persistence.load(2)).toBeNull()
  })

  it('marks dead careers closed and never reloads them as alive', () => {
    const persistence = createLocalSavePersistence(createStorage())
    const deadState = {
      ...state,
      status: 'active' as const,
      character: {
        ...state.character,
        vitals: { ...state.character.vitals, health: 0, isDead: true },
      },
    }

    persistence.save(2, deadState)
    const loaded = persistence.load(2)

    expect(loaded?.closed).toBe(true)
    expect(loaded?.state.status).toBe('dead')
    expect(loaded?.state.character.vitals.isDead).toBe(true)
    expect(loaded?.state.character.vitals.health).toBe(0)
  })

  it('migrates legacy envelopes and exports/imports JSON', () => {
    const storage = createStorage()
    const persistence = createLocalSavePersistence(storage)
    const legacy = JSON.stringify({ state })
    const migrated = migrateSave(JSON.parse(legacy))

    expect(migrated.version).toBe(1)
    expect(migrated.revision).toBe(0)

    const imported = persistence.importJson(3, JSON.stringify(migrated))
    const exported = JSON.parse(persistence.exportJson(3))
    expect(imported.state.seed).toBe('save-seed')
    expect(exported.version).toBe(1)
  })

  it('rejects invalid and newer save data', () => {
    expect(() => migrateSave(null)).toThrow()
    expect(() => migrateSave({ state: null })).toThrow()
    expect(() =>
      migrateSave({ version: 99, state }),
    ).toThrow()
  })
})
