import type { SaveEnvelope, SaveSlot } from './localStore'

export type RemoteSaveResult =
  | { status: 'sincronizado'; envelope: SaveEnvelope }
  | { status: 'conflito'; envelope: SaveEnvelope }

export type RemoteSaveOptions = {
  keepalive?: boolean
  reason?: 'startup' | 'terminal' | 'exit' | 'inactivity' | 'checkpoint' | 'retry'
}

export interface RemoteStore {
  save: (
    slot: SaveSlot,
    envelope: SaveEnvelope,
    options?: RemoteSaveOptions,
  ) => Promise<RemoteSaveResult>
  load: (slot: SaveSlot) => Promise<SaveEnvelope | null>
  deleteAll?: () => Promise<void>
}

export class MemoryRemoteStore implements RemoteStore {
  private readonly saves = new Map<SaveSlot, SaveEnvelope>()

  async save(slot: SaveSlot, envelope: SaveEnvelope): Promise<RemoteSaveResult> {
    const existing = this.saves.get(slot)
    if (existing && existing.revision >= envelope.revision) {
      return { status: 'conflito', envelope: existing }
    }

    const saved = { ...envelope, syncStatus: 'sincronizado' as const }
    this.saves.set(slot, saved)
    return { status: 'sincronizado', envelope: saved }
  }

  async load(slot: SaveSlot): Promise<SaveEnvelope | null> {
    return this.saves.get(slot) ?? null
  }

  async deleteAll(): Promise<void> {
    this.saves.clear()
  }
}
