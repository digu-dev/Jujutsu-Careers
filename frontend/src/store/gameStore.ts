import { create } from 'zustand'
import { selectMonthlyEvents } from '../engine/eventSelector'
import { createRng } from '../engine/rng'
import { promoteCharacter } from '../engine/progression'
import { MONTHLY_EVENT_COUNT } from '../engine/config'
import { applyEffect } from '../engine/effects'
import { d20Check, type D20CheckResult } from '../engine/check'
import type { CombatResult } from '../engine/combat'
import { resolveEnding } from '../engine/endings'
import type {
  Character,
  EventDefinition,
  GameState,
  MonthlySummary,
} from '../engine/types'
import { allEvents } from '../content/events'
import {
  createLocalStore,
  type LocalStore,
  type SaveSlot,
} from '../persistence/localStore'
import { SyncManager } from '../persistence/syncManager'
import type { OpenSlotResult } from '../persistence/syncManager'
import { getBrowserPersistence } from '../persistence/browserPersistence'
import type { SelectedEvent } from '../engine/eventSelector'

export type NewGameInput = {
  slot: SaveSlot
  seed: string
  character: Character
}

export type GameStore = {
  game: GameState | null
  monthlyEvents: SelectedEvent[]
  currentEventIndex: number
  activeSlot: SaveSlot | null
  monthSummary: MonthlySummary | null
  lastCheck: D20CheckResult | null
  monthStart: MonthSnapshot | null
  novoJogo: (input: NewGameInput) => void
  sortearMes: () => void
  escolher: (choiceId: string) => void
  avancarEvento: () => void
  fimDoMes: () => void
  resolverCombate: (result: CombatResult) => void
  limparResumoMes: () => void
  salvarAtual: () => void
  abrirJogo: (slot: SaveSlot) => Promise<OpenSlotResult>
  carregar: (slot: SaveSlot) => boolean
}

type GameStoreOptions = {
  localStore?: LocalStore
  syncManager?: SyncManager
  catalog?: readonly EventDefinition[]
}

type MonthSnapshot = Pick<Character, 'stats' | 'npcRelations' | 'rank'>

const snapshotCharacter = (character: Character): MonthSnapshot => ({
  stats: { ...character.stats },
  npcRelations: { ...character.npcRelations },
  rank: character.rank,
})

const difference = (current: number, previous: number): number =>
  current - previous

const restoreMonthlyEvents = (
  state: GameState,
  catalog: readonly EventDefinition[],
): SelectedEvent[] => {
  const eventIds = (state.eventHistory ?? [])
    .filter((entry) => entry.month === state.month)
    .map((entry) => entry.eventId)
  if (eventIds.length !== MONTHLY_EVENT_COUNT) {
    return []
  }

  return eventIds.flatMap((eventId) => {
    const event = catalog.find((candidate) => candidate.id === eventId)
    if (!event) {
      return []
    }
    const variant = state.eventVariants?.[eventId]
    return [{
      event: variant ? { ...event, ...variant } : event,
      mode: 'normal' as const,
      score: 0,
    }]
  })
}

const initialState = (input: NewGameInput): GameState => ({
  seed: input.seed,
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [...input.character.schedule],
  eventHistory: [],
  eventVariants: {},
  character: {
    ...input.character,
    vitals: { ...input.character.vitals },
    stats: { ...input.character.stats },
    decisionProfile: { ...input.character.decisionProfile },
    npcRelations: { ...input.character.npcRelations },
    flags: { ...input.character.flags },
    traumas: [...input.character.traumas],
    schedule: [...input.character.schedule],
  },
})

export const createGameStore = (
  options: GameStoreOptions = {},
) => {
  const configuredLocalStore = options.localStore
  const syncManager = options.syncManager
  const catalog = options.catalog ?? allEvents
  const getLocalStore = (): LocalStore =>
    configuredLocalStore ?? createLocalStore()

  const saveCompletedEvent = (state: GameState, slot: SaveSlot | null): void => {
    if (slot !== null) {
      const localStore = getLocalStore()
      const envelope = localStore.save(slot, state)
      const enqueue = localStore.enqueue(envelope, slot)
      syncManager?.notifyEventCompleted(slot, state, enqueue)
    }
  }

  if (syncManager) {
    void syncManager.start().catch((error: unknown) => {
      console.error('Unable to start remote synchronization', error)
    })
  }

  return create<GameStore>((set, get) => ({
    game: null,
    monthlyEvents: [],
    currentEventIndex: 0,
    activeSlot: null,
    monthSummary: null,
    lastCheck: null,
    monthStart: null,
    novoJogo: (input) => {
      const state = initialState(input)
      set({
        game: state,
        monthlyEvents: [],
        currentEventIndex: 0,
        activeSlot: input.slot,
        monthSummary: null,
        lastCheck: null,
        monthStart: snapshotCharacter(state.character),
      })
    },
    sortearMes: () => {
      const current = get().game
      if (!current || current.status !== 'active') {
        return
      }

      const monthlyEvents = selectMonthlyEvents(
        catalog,
        current,
        createRng(`${current.seed}:month:${current.month}`),
      )
      const eventHistory = [
        ...(current.eventHistory ?? []),
        ...monthlyEvents.map(({ event }) => ({
          eventId: event.id,
          month: current.month,
        })),
      ]
      const nextState = {
        ...current,
        eventHistory,
        eventVariants: Object.fromEntries(
          monthlyEvents.map(({ event }) => [
            event.id,
            {
              titleKey: event.titleKey,
              descriptionKey: event.descriptionKey,
            },
          ]),
        ),
        history: [
          ...current.history,
          ...monthlyEvents.map(({ event }) => event.id),
        ],
        eventIndex: 0,
      }

      set({
        game: nextState,
        monthlyEvents,
        currentEventIndex: 0,
        lastCheck: null,
      })
    },
    escolher: (choiceId) => {
      const { game, monthlyEvents, currentEventIndex, activeSlot } = get()
      const selectedEvent = monthlyEvents[currentEventIndex]?.event
      if (!game || game.status !== 'active' || !selectedEvent) {
        return
      }

      const choice = selectedEvent.choices.find(
        (candidate) => candidate.id === choiceId,
      )
      if (!choice) {
        throw new Error(`Choice ${choiceId} does not exist in current event`)
      }

      const checkResult = choice.test
        ? d20Check(
            createRng(
              `${game.seed}:d20:${game.month}:${currentEventIndex}:${choice.id}`,
            ),
            game.character.stats[choice.test.attribute],
            choice.test.difficulty,
          )
        : null
      const deathRisk = choice.test?.deathRisk ?? 0
      const effects = checkResult && !checkResult.success
        ? [
            {
              stress: Math.max(4, Math.round(deathRisk * 40)),
              hp: -Math.round(deathRisk * 20),
              flag: { key: `${choice.id}:failed`, value: true },
            },
          ]
        : choice.outcome.effects
      const nextState = effects.reduce(
        (state, effect) => applyEffect(state, effect),
        game,
      )
      const finalState = choice.outcome.endingId
        ? { ...nextState, status: 'ended' as const, endingId: choice.outcome.endingId }
        : nextState.status !== 'active'
          ? { ...nextState, endingId: resolveEnding(nextState) }
          : nextState
      set({ game: finalState, lastCheck: checkResult })
      saveCompletedEvent(finalState, activeSlot)
    },
    avancarEvento: () => {
      const { game, monthlyEvents } = get()
      if (!game || game.status !== 'active' || monthlyEvents.length === 0) {
        return
      }
      if (get().currentEventIndex >= monthlyEvents.length - 1) {
        get().fimDoMes()
        return
      }

      const currentEventIndex = get().currentEventIndex + 1
      set({
        currentEventIndex,
        game: { ...game, eventIndex: currentEventIndex },
        lastCheck: null,
      })
    },
    fimDoMes: () => {
      const current = get().game
      if (!current || current.status !== 'active') {
        return
      }

      const monthStart = get().monthStart ?? snapshotCharacter(current.character)
      const promotedCharacter = promoteCharacter(
        current.character,
        createRng(`${current.seed}:promotion:${current.month}`).next() < 0.65,
      )
      const nextState = {
        ...current,
        month: current.month + 1,
        eventIndex: 0,
        character: promotedCharacter,
      }
      const statKeys: readonly (keyof Character['stats'])[] = [
        'cursedEnergy',
        'control',
        'physicalStrength',
        'intelligence',
        'charisma',
      ]
      const bondIds = new Set([
        ...Object.keys(monthStart.npcRelations),
        ...Object.keys(current.character.npcRelations),
      ])
      const summary: MonthlySummary = {
        month: current.month,
        stats: Object.fromEntries(
          statKeys.map((key) => [
            key,
            difference(current.character.stats[key], monthStart.stats[key]),
          ]),
        ),
        bonds: Object.fromEntries(
          Array.from(bondIds).map((id) => [
            id,
            difference(
              current.character.npcRelations[id] ?? 0,
              monthStart.npcRelations[id] ?? 0,
            ),
          ]),
        ),
        rankBefore: monthStart.rank,
        rankAfter: promotedCharacter.rank,
      }
      set({
        game: nextState,
        monthlyEvents: [],
        currentEventIndex: 0,
        monthSummary: summary,
        monthStart: snapshotCharacter(current.character),
      })
      const activeSlot = get().activeSlot
      if (activeSlot !== null) {
        syncManager?.notifyMonthCompleted(activeSlot, nextState)
      }
    },
    resolverCombate: (result) => {
      const { game, activeSlot } = get()
      if (!game || game.status !== 'active') {
        return
      }

      const combatState: GameState = {
        ...game,
        character: {
          ...game.character,
          vitals: {
            ...game.character.vitals,
            energy: result.remainingEnergy,
          },
        },
      }
      const resolvedState = result.effects.reduce<GameState>(
        (state, effect) => applyEffect(state, effect),
        combatState,
      )
      const terminalState =
        resolvedState.status === 'dead'
          ? {
              ...resolvedState,
              character: {
                ...resolvedState.character,
                flags: {
                  ...resolvedState.character.flags,
                  deathInService: true,
                },
              },
            }
          : resolvedState
      const nextState =
        terminalState.status !== 'active'
          ? { ...terminalState, endingId: resolveEnding(terminalState) }
          : terminalState
      set({ game: nextState })
      saveCompletedEvent(nextState, activeSlot)
    },
    limparResumoMes: () => {
      set({ monthSummary: null })
    },
    salvarAtual: () => {
      const { game, activeSlot } = get()
      if (game && activeSlot !== null) {
        getLocalStore().save(activeSlot, game)
      }
    },
    abrirJogo: async (slot) => {
      if (!syncManager) {
        const envelope = getLocalStore().load(slot)
        if (!envelope) {
          return { action: 'vazio' }
        }
        set({
          game: envelope.state,
          monthlyEvents: restoreMonthlyEvents(envelope.state, catalog),
          currentEventIndex: envelope.state.eventIndex,
          activeSlot: slot,
          monthSummary: null,
          monthStart: snapshotCharacter(envelope.state.character),
        })
        return { action: 'inalterado', envelope }
      }

      const result = await syncManager.openSlot(slot)
      if (result.action !== 'conflito' && result.action !== 'vazio') {
        set({
          game: result.envelope.state,
          monthlyEvents: restoreMonthlyEvents(result.envelope.state, catalog),
          currentEventIndex: result.envelope.state.eventIndex,
          activeSlot: slot,
        })
      }
      return result
    },
    carregar: (slot) => {
      const envelope = getLocalStore().load(slot)
      if (!envelope) {
        return false
      }

      set({
        game: envelope.state,
        monthlyEvents: restoreMonthlyEvents(envelope.state, catalog),
        currentEventIndex: envelope.state.eventIndex,
        activeSlot: slot,
        monthSummary: null,
        monthStart: snapshotCharacter(envelope.state.character),
      })
      return true
    },
  }))
}

const createDefaultGameStore = () => {
  if (typeof window === 'undefined') {
    return createGameStore()
  }

  const { localStore, syncManager } = getBrowserPersistence()
  return createGameStore({ localStore, syncManager })
}

export const useGameStore = createDefaultGameStore()
