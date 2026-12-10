import { describe, expect, it } from 'vitest'
import { MemoryRemoteStore } from '../../src/persistence/remoteStore'
import type { SaveEnvelope } from '../../src/persistence/localStore'

const envelope = (revision: number): SaveEnvelope => ({
  version: 1,
  revision,
  deviceId: 'device-test',
  updatedAt: '2026-01-01T00:00:00.000Z',
  syncStatus: 'pendente',
  closed: false,
  state: {
    seed: 'remote',
    month: 1,
    eventIndex: 0,
    status: 'active',
    history: [],
    schedule: [],
    character: {
      id: 'character',
      name: 'Remote',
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
  },
})

describe('memory remote store', () => {
  it('saves newer revisions and detects conflicts', async () => {
    const remote = new MemoryRemoteStore()
    const first = await remote.save(1, envelope(1))
    const conflict = await remote.save(1, envelope(1))
    const newer = await remote.save(1, envelope(2))

    expect(first.status).toBe('sincronizado')
    expect(conflict.status).toBe('conflito')
    expect(newer.status).toBe('sincronizado')
    expect((await remote.load(1))?.revision).toBe(2)
  })
})
