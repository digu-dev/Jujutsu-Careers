import { describe, expect, it } from 'vitest'
import {
  createLocalStore,
  createMemoryOutbox,
} from '../../src/persistence/localStore'
import { MemoryRemoteStore } from '../../src/persistence/remoteStore'
import { SyncManager } from '../../src/persistence/syncManager'
import {
  CHECKPOINT_MIN_REAL_INTERVAL_MS,
  INACTIVITY_TIMEOUT_MS,
  SYNC_RETRY_DELAYS_MS,
} from '../../src/engine/config'
import type { SaveEnvelope } from '../../src/persistence/localStore'
import type { GameState } from '../../src/engine/types'

const storage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
}

const state: GameState = {
  seed: 'sync',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [],
  character: {
    id: 'character',
    name: 'Sync',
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

describe('sync manager', () => {
  it('synchronizes pending local saves and removes them from the outbox', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const envelope = local.save(1, state)
    await local.enqueue(envelope, 1)
    const manager = new SyncManager(local, new MemoryRemoteStore())

    const report = await manager.sync()

    expect(report).toEqual({
      synchronized: 1,
      conflicts: 0,
      offline: 0,
      skipped: 0,
      errors: [],
    })
    expect(await local.listOutbox()).toEqual([])
    expect(local.load(1)?.syncStatus).toBe('sincronizado')
  })

  it('keeps pending data as offline when the remote fails', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const envelope = local.save(1, state)
    await local.enqueue(envelope, 1)
    const remote = {
      save: async () => {
        throw new Error('network unavailable')
      },
      load: async () => null,
    }

    const report = await new SyncManager(local, remote).sync()

    expect(report.offline).toBe(1)
    expect(report.errors).toEqual(['network unavailable'])
    expect(local.load(1)?.syncStatus).toBe('offline')
    expect(await local.listOutbox()).toHaveLength(1)
  })

  it('triggers startup, exit keepalive, terminal, inactivity, and checkpoint syncs', async () => {
    class Target extends EventTarget {
      visibilityState = 'visible'
    }
    const documentTarget = new Target()
    const windowTarget = new Target()
    const scheduled: number[] = []
    let now = CHECKPOINT_MIN_REAL_INTERVAL_MS + 1
    const local = createLocalStore(storage(), createMemoryOutbox())
    const calls: Array<{ reason?: string; keepalive?: boolean }> = []
    const remote = {
      save: async (
        _slot: 1 | 2 | 3,
        _envelope: SaveEnvelope,
        options?: { reason?: string; keepalive?: boolean },
      ) => {
        calls.push(options ?? {})
        return { status: 'sincronizado' as const, envelope: _envelope }
      },
      load: async () => null,
    }
    const manager = new SyncManager(local, remote, {
      now: () => now,
      documentTarget,
      windowTarget,
      schedule: (_callback, delay) => {
        scheduled.push(delay)
        return scheduled.length as ReturnType<typeof setTimeout>
      },
      cancelSchedule: () => {},
    })

    const first = local.save(1, state)
    await local.enqueue(first, 1)
    await manager.start()
    expect(calls[0]).toMatchObject({ reason: 'startup' })
    expect(scheduled).toContain(INACTIVITY_TIMEOUT_MS)

    const second = local.save(1, state)
    await local.enqueue(second, 1)
    documentTarget.visibilityState = 'hidden'
    documentTarget.dispatchEvent(new Event('visibilitychange'))
    await manager.sync()
    expect(calls.at(-1)).toEqual({ reason: 'exit', keepalive: true })

    const third = local.save(1, { ...state, status: 'dead' })
    await local.enqueue(third, 1)
    manager.notifyEventCompleted(1, { ...state, status: 'dead' })
    await Promise.resolve()
    await manager.sync()
    expect(calls.at(-1)).toMatchObject({ reason: 'terminal' })

    manager.notifyMonthCompleted(1, { ...state, month: 3 })
    await Promise.resolve()
    await Promise.resolve()
    await manager.sync()
    expect(calls.at(-1)).toMatchObject({ reason: 'checkpoint' })
    now += 1
    manager.stop()
  })

  it('uses the configured backoff and skips an unchanged envelope', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const delays: number[] = []
    let calls = 0
    const envelope = local.save(1, state)
    await local.enqueue(envelope, 1)
    const remote = {
      save: async () => {
        calls += 1
        if (calls === 1) {
          throw new Error('offline')
        }
        return { status: 'sincronizado' as const, envelope }
      },
      load: async () => null,
    }
    const manager = new SyncManager(local, remote, {
      schedule: (_callback, delay) => {
        delays.push(delay)
        return delays.length as ReturnType<typeof setTimeout>
      },
      cancelSchedule: () => {},
    })

    const first = await manager.sync()
    expect(first.offline).toBe(1)
    expect(delays).toEqual([SYNC_RETRY_DELAYS_MS[0]])
    await manager.sync()
    expect(calls).toBe(2)
    await local.enqueue(envelope, 1)
    const skipped = await manager.sync()
    expect(skipped.skipped).toBe(1)
    expect(calls).toBe(2)
  })

  it('reconciles revisions, dates, and a remote death when opening a slot', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const remote = new MemoryRemoteStore()
    const localEnvelope = local.save(1, state)
    await remote.save(1, {
      ...localEnvelope,
      revision: 2,
      updatedAt: '2026-12-09T12:01:00.000Z',
      state: { ...state, month: 2 },
    })

    const manager = new SyncManager(local, remote)
    const downloaded = await manager.openSlot(1)

    expect(downloaded.action).toBe('baixado')
    expect(local.load(1)?.revision).toBe(2)
    expect(local.load(1)?.state.month).toBe(2)

    const deadRemote = new MemoryRemoteStore()
    await deadRemote.save(1, {
      ...local.load(1)!,
      revision: 3,
      closed: true,
      state: {
        ...state,
        status: 'dead',
        character: {
          ...state.character,
          vitals: { ...state.character.vitals, health: 0, isDead: true },
        },
      },
    })
    const aliveLocal = createLocalStore(storage(), createMemoryOutbox())
    aliveLocal.importJson(1, JSON.stringify(localEnvelope))
    const deathResult = await new SyncManager(aliveLocal, deadRemote).openSlot(1)

    expect(deathResult.action).toBe('baixado')
    expect(aliveLocal.load(1)?.closed).toBe(true)
    expect(aliveLocal.load(1)?.state.character.vitals.isDead).toBe(true)
  })

  it('uses the newer date when revisions and payloads are equal', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const localEnvelope = local.save(1, state)
    const remote = new MemoryRemoteStore()
    await remote.save(1, {
      ...localEnvelope,
      updatedAt: '2999-01-01T00:00:00.000Z',
    })

    const result = await new SyncManager(local, remote).openSlot(1)

    expect(result.action).toBe('baixado')
    expect(local.load(1)?.updatedAt).toBe('2999-01-01T00:00:00.000Z')
  })

  it('returns a conflict with both versions and resolves the chosen version', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const localEnvelope = local.save(1, state)
    const remote = new MemoryRemoteStore()
    await remote.save(1, {
      ...localEnvelope,
      updatedAt: '2026-12-09T12:02:00.000Z',
      state: { ...state, month: 4 },
    })
    const manager = new SyncManager(local, remote)

    const conflictResult = await manager.openSlot(1)

    expect(conflictResult.action).toBe('conflito')
    if (conflictResult.action === 'conflito') {
      expect(conflictResult.conflict.localVersion.month).toBe(1)
      expect(conflictResult.conflict.remoteVersion.month).toBe(4)
      const resolved = await manager.resolveConflict(1, 'remote')
      expect(resolved.action).toBe('baixado')
      expect(local.load(1)?.state.month).toBe(4)
    }
  })

  it('deletes local and remote data through the settings operation', async () => {
    const local = createLocalStore(storage(), createMemoryOutbox())
    const remote = new MemoryRemoteStore()
    const envelope = local.save(1, state)
    await remote.save(1, envelope)
    const manager = new SyncManager(local, remote)

    await manager.deleteAllData()

    expect(local.load(1)).toBeNull()
    expect(await remote.load(1)).toBeNull()
  })
})
