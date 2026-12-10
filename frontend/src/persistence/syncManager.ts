import {
  CHECKPOINT_MIN_REAL_INTERVAL_MS,
  CHECKPOINT_MONTH_INTERVAL,
  INACTIVITY_TIMEOUT_MS,
  SYNC_RETRY_DELAYS_MS,
} from '../engine/config'
import type { GameState } from '../engine/types'
import type {
  LocalStore,
  SaveEnvelope,
  SaveSlot,
} from './localStore'
import type { RemoteSaveOptions, RemoteStore } from './remoteStore'

export type SyncReport = {
  synchronized: number
  conflicts: number
  offline: number
  skipped: number
  errors: string[]
}

export type SyncTriggerOptions = RemoteSaveOptions & {
  priority?: boolean
}

export type OpenVersion = {
  revision: number
  updatedAt: string
  month: number
  rank: string
  closed: boolean
}

export type OpenConflict = {
  slot: SaveSlot
  local: SaveEnvelope
  remote: SaveEnvelope
  localVersion: OpenVersion
  remoteVersion: OpenVersion
}

export type OpenSlotResult =
  | { action: 'vazio' }
  | { action: 'baixado'; envelope: SaveEnvelope }
  | { action: 'enviado'; envelope: SaveEnvelope }
  | { action: 'inalterado'; envelope: SaveEnvelope }
  | { action: 'conflito'; conflict: OpenConflict }

export type OpeningSyncReport = {
  downloaded: number
  uploaded: number
  unchanged: number
  conflicts: OpenConflict[]
}

type EventTargetLike = {
  addEventListener: (type: string, listener: EventListener) => void
  removeEventListener: (type: string, listener: EventListener) => void
  visibilityState?: string
}

type SyncManagerOptions = {
  now?: () => number
  documentTarget?: EventTargetLike
  windowTarget?: EventTargetLike
  schedule?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>
  cancelSchedule?: (handle: ReturnType<typeof setTimeout>) => void
}

const emptyReport = (): SyncReport => ({
  synchronized: 0,
  conflicts: 0,
  offline: 0,
  skipped: 0,
  errors: [],
})

export class SyncManager {
  private readonly now: () => number
  private readonly documentTarget?: EventTargetLike
  private readonly windowTarget?: EventTargetLike
  private readonly schedule: (
    callback: () => void,
    delay: number,
  ) => ReturnType<typeof setTimeout>
  private readonly cancelSchedule: (
    handle: ReturnType<typeof setTimeout>,
  ) => void
  private retryAttempt = 0
  private retryHandle?: ReturnType<typeof setTimeout>
  private inactivityHandle?: ReturnType<typeof setTimeout>
  private activeSync?: Promise<SyncReport>
  private started = false
  private lastCheckpointAt = 0
  private readonly lastSent = new Map<SaveSlot, string>()
  private readonly openConflicts = new Map<SaveSlot, OpenConflict>()

  public constructor(
    private readonly localStore: LocalStore,
    private readonly remoteStore: RemoteStore,
    options: SyncManagerOptions = {},
  ) {
    this.now = options.now ?? Date.now
    this.documentTarget =
      options.documentTarget ??
      (typeof document === 'undefined' ? undefined : document)
    this.windowTarget =
      options.windowTarget ??
      (typeof window === 'undefined' ? undefined : window)
    this.schedule = options.schedule ?? ((callback, delay) => setTimeout(callback, delay))
    this.cancelSchedule =
      options.cancelSchedule ?? ((handle) => clearTimeout(handle))
  }

  public async start(): Promise<SyncReport> {
    if (!this.started) {
      this.started = true
      this.documentTarget?.addEventListener(
        'visibilitychange',
        this.handleVisibilityChange,
      )
      this.windowTarget?.addEventListener('pagehide', this.handlePageHide)
      this.windowTarget?.addEventListener('online', this.handleOnline)
      this.resetInactivityTimer()
    }

    return this.sync({ reason: 'startup', priority: true })
  }

  public stop(): void {
    if (!this.started) {
      return
    }
    this.started = false
    this.documentTarget?.removeEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    )
    this.windowTarget?.removeEventListener('pagehide', this.handlePageHide)
    this.windowTarget?.removeEventListener('online', this.handleOnline)
    this.clearTimer('inactivity')
    this.clearTimer('retry')
  }

  public notifyEventCompleted(
    slot: SaveSlot,
    state: GameState,
    enqueue?: Promise<void>,
  ): void {
    this.resetInactivityTimer()
    if (state.status !== 'dead' && state.status !== 'ended' && !state.character.vitals.isDead) {
      return
    }

    void (enqueue ?? Promise.resolve()).then(() =>
      this.sync({ reason: 'terminal', priority: true }),
    )
    void slot
  }

  public notifyMonthCompleted(slot: SaveSlot, state: GameState): void {
    if (
      state.month % CHECKPOINT_MONTH_INTERVAL !== 0 ||
      this.now() - this.lastCheckpointAt < CHECKPOINT_MIN_REAL_INTERVAL_MS
    ) {
      return
    }

    this.lastCheckpointAt = this.now()
    const envelope = this.localStore.save(slot, state)
    void this.localStore.enqueue(envelope, slot).then(() =>
      this.sync({ reason: 'checkpoint', priority: true }),
    )
  }

  public async sync(options: SyncTriggerOptions = {}): Promise<SyncReport> {
    if (this.activeSync) {
      return this.activeSync
    }
    if (options.priority) {
      this.clearTimer('retry')
    }

    this.activeSync = this.performSync(options).finally(() => {
      this.activeSync = undefined
    })
    return this.activeSync
  }

  public async syncSlot(
    slot: SaveSlot,
    options: SyncTriggerOptions = {},
  ): Promise<SyncReport> {
    const entries = await this.localStore.listOutbox()
    const filtered = new Set(entries.filter((entry) => entry.slot === slot).map((entry) => entry.id))
    const temporary: LocalStore = {
      ...this.localStore,
      listOutbox: async () =>
        (await this.localStore.listOutbox()).filter((entry) => filtered.has(entry.id)),
    }
    return new SyncManager(temporary, this.remoteStore).sync(options)
  }

  public async openSlot(slot: SaveSlot): Promise<OpenSlotResult> {
    const local = this.localStore.load(slot)
    const remote = await this.remoteStore.load(slot)

    if (local === null) {
      if (remote === null) {
        return { action: 'vazio' }
      }
      return { action: 'baixado', envelope: await this.download(slot, remote) }
    }
    if (remote === null) {
      return await this.uploadResult(slot, local)
    }

    if (remote.closed && !local.closed) {
      return { action: 'baixado', envelope: await this.download(slot, remote) }
    }
    if (local.closed && !remote.closed) {
      return await this.uploadResult(slot, local, remote)
    }

    if (remote.revision > local.revision) {
      return { action: 'baixado', envelope: await this.download(slot, remote) }
    }
    if (local.revision > remote.revision) {
      return await this.uploadResult(slot, local)
    }

    if (samePayload(local, remote)) {
      const dateComparison = compareDates(local.updatedAt, remote.updatedAt)
      if (dateComparison > 0) {
        return await this.uploadResult(slot, local)
      }
      if (dateComparison < 0) {
        return { action: 'baixado', envelope: await this.download(slot, remote) }
      }
      return { action: 'inalterado', envelope: local }
    }

    const conflict = createConflict(slot, local, remote)
    this.openConflicts.set(slot, conflict)
    return { action: 'conflito', conflict }
  }

  public async openAll(): Promise<OpeningSyncReport> {
    const report: OpeningSyncReport = {
      downloaded: 0,
      uploaded: 0,
      unchanged: 0,
      conflicts: [],
    }
    for (const slot of [1, 2, 3] as const) {
      const result = await this.openSlot(slot)
      if (result.action === 'baixado') {
        report.downloaded += 1
      } else if (result.action === 'enviado') {
        report.uploaded += 1
      } else if (result.action === 'inalterado') {
        report.unchanged += 1
      } else if (result.action === 'conflito') {
        report.conflicts.push(result.conflict)
      }
    }
    return report
  }

  public async resolveConflict(
    slot: SaveSlot,
    choice: 'local' | 'remote',
  ): Promise<OpenSlotResult> {
    const conflict = this.openConflicts.get(slot)
    if (!conflict) {
      throw new Error(`No opening conflict exists for slot ${slot}`)
    }
    this.openConflicts.delete(slot)
    if (choice === 'remote') {
      return { action: 'baixado', envelope: await this.download(slot, conflict.remote) }
    }
    return this.uploadResult(slot, conflict.local, conflict.remote, true)
  }

  public async deleteAllData(): Promise<void> {
    await this.localStore.clearAll()
    if (!this.remoteStore.deleteAll) {
      throw new Error('Remote data deletion is not supported')
    }
    await this.remoteStore.deleteAll()
  }

  private async download(slot: SaveSlot, envelope: SaveEnvelope): Promise<SaveEnvelope> {
    const downloaded = {
      ...envelope,
      syncStatus: 'sincronizado' as const,
    }
    this.localStore.importJson(slot, JSON.stringify(downloaded))
    for (const entry of await this.localStore.listOutbox()) {
      if (entry.slot === slot) {
        await this.localStore.removeOutbox(entry.id)
      }
    }
    return downloaded
  }

  private async upload(
    slot: SaveSlot,
    local: SaveEnvelope,
    remote?: SaveEnvelope,
    forceRevision = false,
  ): Promise<SaveEnvelope> {
    const envelope =
      remote && (forceRevision || (local.closed && remote.revision >= local.revision))
        ? {
            ...local,
            revision: remote.revision + 1,
            updatedAt: new Date(this.now()).toISOString(),
          }
        : local
    const result = await this.remoteStore.save(slot, envelope, {
      reason: 'startup',
    })
    if (result.status === 'conflito') {
      const conflict = createConflict(slot, local, result.envelope)
      this.openConflicts.set(slot, conflict)
      throw new OpeningConflictError(conflict)
    }
    const synchronized = { ...result.envelope, syncStatus: 'sincronizado' as const }
    this.localStore.importJson(slot, JSON.stringify(synchronized))
    return synchronized
  }

  private async uploadResult(
    slot: SaveSlot,
    local: SaveEnvelope,
    remote?: SaveEnvelope,
    forceRevision = false,
  ): Promise<OpenSlotResult> {
    try {
      return {
        action: 'enviado',
        envelope: await this.upload(slot, local, remote, forceRevision),
      }
    } catch (error) {
      if (error instanceof OpeningConflictError) {
        return { action: 'conflito', conflict: error.conflict }
      }
      throw error
    }
  }

  private async performSync(options: SyncTriggerOptions): Promise<SyncReport> {
    const report = emptyReport()
    const entries = await this.localStore.listOutbox()

    for (const entry of entries) {
      const fingerprint = `${entry.envelope.deviceId}:${entry.envelope.revision}`
      if (this.lastSent.get(entry.slot) === fingerprint) {
        report.skipped += 1
        await this.localStore.removeOutbox(entry.id)
        continue
      }

      await this.localStore.setSyncStatus(
        entry.slot,
        entry.envelope.revision,
        'enviando',
      )

      try {
        const result = await this.remoteStore.save(entry.slot, entry.envelope, {
          keepalive: options.keepalive,
          reason: options.reason,
        })
        if (result.status === 'conflito') {
          report.conflicts += 1
          await this.localStore.setSyncStatus(
            entry.slot,
            entry.envelope.revision,
            'conflito',
          )
          continue
        }

        report.synchronized += 1
        this.lastSent.set(entry.slot, fingerprint)
        await this.localStore.setSyncStatus(
          entry.slot,
          entry.envelope.revision,
          'sincronizado',
        )
        await this.localStore.removeOutbox(entry.id)
      } catch (error) {
        report.offline += 1
        const message = error instanceof Error ? error.message : 'Unknown sync error'
        report.errors.push(message)
        await this.localStore.setSyncStatus(
          entry.slot,
          entry.envelope.revision,
          'offline',
        )
        this.scheduleRetry()
      }
    }

    if (report.synchronized > 0) {
      this.retryAttempt = 0
    }
    return report
  }

  private scheduleRetry(): void {
    if (this.retryHandle || this.retryAttempt >= SYNC_RETRY_DELAYS_MS.length) {
      return
    }
    const delay = SYNC_RETRY_DELAYS_MS[this.retryAttempt]
    this.retryAttempt += 1
    this.retryHandle = this.schedule(() => {
      this.retryHandle = undefined
      void this.sync({ reason: 'retry' })
    }, delay)
  }

  private resetInactivityTimer(): void {
    this.clearTimer('inactivity')
    if (!this.started) {
      return
    }
    this.inactivityHandle = this.schedule(() => {
      this.inactivityHandle = undefined
      void this.sync({ reason: 'inactivity', priority: true })
      this.resetInactivityTimer()
    }, INACTIVITY_TIMEOUT_MS)
  }

  private clearTimer(timer: 'inactivity' | 'retry'): void {
    const handle = timer === 'inactivity' ? this.inactivityHandle : this.retryHandle
    if (handle) {
      this.cancelSchedule(handle)
    }
    if (timer === 'inactivity') {
      this.inactivityHandle = undefined
    } else {
      this.retryHandle = undefined
    }
  }

  private readonly handleVisibilityChange: EventListener = () => {
    if (this.documentTarget?.visibilityState === 'hidden') {
      void this.sync({ reason: 'exit', keepalive: true, priority: true })
    } else {
      this.resetInactivityTimer()
    }
  }

  private readonly handlePageHide: EventListener = () => {
    void this.sync({ reason: 'exit', keepalive: true, priority: true })
  }

  private readonly handleOnline: EventListener = () => {
    void this.sync({ reason: 'retry', priority: true })
  }
}

class OpeningConflictError extends Error {
  public constructor(public readonly conflict: OpenConflict) {
    super(`Opening conflict for slot ${conflict.slot}`)
  }
}

const samePayload = (left: SaveEnvelope, right: SaveEnvelope): boolean =>
  left.closed === right.closed &&
  JSON.stringify(left.state) === JSON.stringify(right.state)

const compareDates = (left: string, right: string): number =>
  new Date(left).getTime() - new Date(right).getTime()

const createVersion = (envelope: SaveEnvelope): OpenVersion => ({
  revision: envelope.revision,
  updatedAt: envelope.updatedAt,
  month: envelope.state.month,
  rank: String(envelope.state.character.rank),
  closed: envelope.closed,
})

const createConflict = (
  slot: SaveSlot,
  local: SaveEnvelope,
  remote: SaveEnvelope,
): OpenConflict => ({
  slot,
  local,
  remote,
  localVersion: createVersion(local),
  remoteVersion: createVersion(remote),
})
