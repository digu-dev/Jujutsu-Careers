import { describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SupabaseRemoteStore } from '../../src/persistence/supabaseRemoteStore'
import type { SaveEnvelope } from '../../src/persistence/localStore'
import type { GameState } from '../../src/engine/types'

const state: GameState = {
  seed: 'supabase',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [],
  character: {
    id: 'character',
    name: 'Supabase',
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

const envelope: SaveEnvelope = {
  version: 1,
  revision: 3,
  deviceId: 'device-test',
  updatedAt: '2026-12-09T12:00:00.000Z',
  syncStatus: 'pendente',
  closed: false,
  state,
}

const authenticated = {
  ensureAnonymousSession: vi.fn(async () => {}),
}

describe('SupabaseRemoteStore', () => {
  it('authenticates, sends the RPC payload, and maps a synchronized career', async () => {
    const rpc = vi.fn(async (_name: string, params: Record<string, unknown>) => ({
      data: {
        status: 'sincronizado',
        career: {
          id: 'career',
          slot: 1,
          revision: params.p_revision,
          device_id: 'device-test',
          updated_at: envelope.updatedAt,
          closed: false,
          state,
        },
      },
      error: null,
    }))
    const client = { rpc } as unknown as SupabaseClient
    const remote = new SupabaseRemoteStore(client, authenticated, {
      url: 'https://project.supabase.co',
      anonKey: 'anon-key',
    })

    const result = await remote.save(1, envelope, { reason: 'terminal' })

    expect(authenticated.ensureAnonymousSession).toHaveBeenCalledOnce()
    expect(rpc).toHaveBeenCalledWith(
      'save_career',
      expect.objectContaining({
        p_slot: 1,
        p_revision: 3,
        p_device_id: 'device-test',
        p_state: state,
        p_closed: false,
      }),
    )
    expect(result.status).toBe('sincronizado')
    expect(result.envelope.syncStatus).toBe('sincronizado')
  })

  it('loads the current slot and converts the database row to a save envelope', async () => {
    const maybeSingle = vi.fn(async () => ({
      data: {
        id: 'career',
        slot: 2,
        revision: 4,
        device_id: 'device-test',
        updated_at: envelope.updatedAt,
        closed: true,
        state: { ...state, status: 'ended' },
      },
      error: null,
    }))
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      maybeSingle,
    }
    const client = { from: vi.fn(() => query) } as unknown as SupabaseClient
    const remote = new SupabaseRemoteStore(client, authenticated)

    const loaded = await remote.load(2)

    expect(query.select).toHaveBeenCalledWith(
      'id, slot, revision, device_id, updated_at, closed, state',
    )
    expect(query.eq).toHaveBeenCalledWith('slot', 2)
    expect(loaded).toMatchObject({
      revision: 4,
      deviceId: 'device-test',
      syncStatus: 'sincronizado',
      closed: true,
    })
  })

  it('uses fetch keepalive for exit saves', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'sincronizado',
        career: {
          id: 'career',
          slot: 1,
          revision: 3,
          device_id: 'device-test',
          updated_at: envelope.updatedAt,
          closed: false,
          state,
        },
      }),
    }))
    vi.stubGlobal('fetch', fetchMock)
    const client = {
      supabaseUrl: 'https://project.supabase.co',
      supabaseKey: 'anon-key',
      auth: {
        getSession: vi.fn().mockResolvedValue({
          data: { session: { access_token: 'access-token' } },
          error: null,
        }),
      },
    } as unknown as SupabaseClient
    const remote = new SupabaseRemoteStore(client, authenticated, {
      url: 'https://project.supabase.co',
      anonKey: 'anon-key',
    })

    await remote.save(1, envelope, { keepalive: true, reason: 'exit' })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://project.supabase.co/rest/v1/rpc/save_career',
      expect.objectContaining({ keepalive: true, method: 'POST' }),
    )
    vi.unstubAllGlobals()
  })
})
