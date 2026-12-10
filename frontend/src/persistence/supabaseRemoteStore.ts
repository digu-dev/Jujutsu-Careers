import type { SupabaseClient } from '@supabase/supabase-js'
import type { SaveEnvelope, SaveSlot } from './localStore'
import type { RemoteSaveOptions, RemoteSaveResult, RemoteStore } from './remoteStore'
import { createSupabaseAuth, type SupabaseAuth } from './supabaseAuth'
import {
  createConfiguredSupabaseClient,
  readSupabaseConfig,
  type SupabaseConfig,
} from './supabaseClient'

type CareerRow = {
  id: string
  slot: SaveSlot
  revision: number
  device_id: string
  updated_at: string
  closed: boolean
  state: SaveEnvelope['state']
}

type SaveCareerResponse = {
  status: 'sincronizado' | 'conflito'
  career: CareerRow
}

const toEnvelope = (row: CareerRow): SaveEnvelope => ({
  version: 1,
  revision: row.revision,
  deviceId: row.device_id,
  updatedAt: row.updated_at,
  syncStatus: 'sincronizado',
  closed: row.closed,
  state: row.state,
})

export class SupabaseRemoteStore implements RemoteStore {
  private readonly auth: SupabaseAuth

  public constructor(
    private readonly client: SupabaseClient,
    auth: SupabaseAuth = createSupabaseAuth(client),
    private readonly config?: SupabaseConfig,
  ) {
    this.auth = auth
  }

  public async save(
    slot: SaveSlot,
    envelope: SaveEnvelope,
    options?: RemoteSaveOptions,
  ): Promise<RemoteSaveResult> {
    await this.auth.ensureAnonymousSession()
    const params = {
      p_slot: slot,
      p_revision: envelope.revision,
      p_device_id: envelope.deviceId,
      p_updated_at: envelope.updatedAt,
      p_state: envelope.state,
      p_closed: envelope.closed,
      p_ending_id: envelope.state.endingId ?? null,
    }

    const result = options?.keepalive
      ? await this.saveWithKeepalive(params)
      : await this.saveWithRpc(params)
    if (!result?.career || !result.status) {
      throw new Error('Supabase returned an invalid save response')
    }
    return {
      status: result.status,
      envelope: toEnvelope(result.career),
    }
  }

  private async saveWithRpc(
    params: Record<string, unknown>,
  ): Promise<SaveCareerResponse> {
    const { data, error } = await this.client.rpc('save_career', params)
    if (error) {
      throw error
    }
    return data as SaveCareerResponse
  }

  private async saveWithKeepalive(
    params: Record<string, unknown>,
  ): Promise<SaveCareerResponse> {
    const { data: sessionData, error: sessionError } =
      await this.client.auth.getSession()
    if (sessionError) {
      throw sessionError
    }
    const accessToken = sessionData.session?.access_token
    if (!accessToken) {
      throw new Error('Supabase session is unavailable for keepalive save')
    }

    if (!this.config) {
      throw new Error('Supabase keepalive configuration is unavailable')
    }

    const response = await fetch(`${this.config.url}/rest/v1/rpc/save_career`, {
      method: 'POST',
      headers: {
        apikey: this.config.anonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
      keepalive: true,
    })
    const body = (await response.json()) as SaveCareerResponse | { message?: string }
    if (!response.ok) {
      throw new Error(
        'message' in body && body.message
          ? body.message
          : `Supabase save failed with status ${response.status}`,
      )
    }

    return body as SaveCareerResponse
  }

  public async load(slot: SaveSlot): Promise<SaveEnvelope | null> {
    await this.auth.ensureAnonymousSession()
    const { data, error } = await this.client
      .from('careers')
      .select('id, slot, revision, device_id, updated_at, closed, state')
      .eq('slot', slot)
      .maybeSingle()
    if (error) {
      throw error
    }
    return data ? toEnvelope(data as CareerRow) : null
  }

  public async deleteAll(): Promise<void> {
    await this.auth.ensureAnonymousSession()
    const { error } = await this.client.rpc('delete_my_data')
    if (error) {
      throw error
    }
  }
}

export const createConfiguredSupabaseRemoteStore = (): SupabaseRemoteStore => {
  const config = readSupabaseConfig()
  if (!config) {
    throw new Error('Supabase environment variables are not configured')
  }
  return new SupabaseRemoteStore(createConfiguredSupabaseClient(config), undefined, config)
}
