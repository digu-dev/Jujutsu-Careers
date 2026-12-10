import {
  CHALLENGE_DRAW_INTERVAL,
  MAX_LETHAL_EVENTS_PER_MONTH,
  MONTHLY_EVENT_COUNT,
  SAFE_HEALTH_RATIO,
  TENSION_BY_MONTH,
} from './config'
import { evaluateConditions } from './conditions'
import { createRng, type SeededRng } from './rng'
import type { EventDefinition, GameState } from './types'

export type SelectionMode = 'normal' | 'challenge'

export type SelectedEvent = {
  event: EventDefinition
  mode: SelectionMode
  score: number
}

const applyVariant = (
  event: EventDefinition,
  state: GameState,
  drawNumber: number,
): EventDefinition => {
  if (!event.variants || event.variants.length === 0) {
    return event
  }

  const variantRng = createRng(`${state.seed}:${state.month}:${drawNumber}:${event.id}`)
  const variant = variantRng.pick(event.variants)
  return {
    ...event,
    titleKey: variant.titleKey,
    descriptionKey: variant.descriptionKey,
  }
}

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value))

const historyFor = (state: GameState): Array<{ eventId: string; month: number }> =>
  state.eventHistory ?? state.history.map((eventId) => ({
    eventId,
    month: state.month,
  }))

const countOccurrences = (
  eventId: string,
  history: Array<{ eventId: string; month: number }>,
): number => history.filter((entry) => entry.eventId === eventId).length

const lastOccurrence = (
  eventId: string,
  history: Array<{ eventId: string; month: number }>,
): number | undefined =>
  history
    .filter((entry) => entry.eventId === eventId)
    .map((entry) => entry.month)
    .sort((first, second) => second - first)[0]

const lethalEventsThisMonth = (
  catalog: readonly EventDefinition[],
  state: GameState,
): number => {
  const lethalIds = new Set(
    catalog.filter((event) => event.isLethal).map((event) => event.id),
  )
  return historyFor(state).filter(
    (entry) => entry.month === state.month && lethalIds.has(entry.eventId),
  ).length
}

const isScheduled = (event: EventDefinition, state: GameState): boolean =>
  event.scheduledMonth === state.month || state.schedule.includes(event.id)

const isLowHealth = (state: GameState): boolean =>
  state.character.vitals.health / state.character.vitals.maximumHealth <=
  SAFE_HEALTH_RATIO

export const isEventEligible = (
  event: EventDefinition,
  state: GameState,
  catalog: readonly EventDefinition[],
): boolean => {
  const history = historyFor(state)
  const occurrences = countOccurrences(event.id, history)
  const lastMonth = lastOccurrence(event.id, history)

  if (event.conditions && !evaluateConditions(event.conditions, state)) {
    return false
  }
  if (event.scheduledMonth !== undefined && event.scheduledMonth !== state.month) {
    return false
  }
  if (event.maxRepeats !== undefined && occurrences >= event.maxRepeats) {
    return false
  }
  if (
    event.cooldownMonths !== undefined &&
    lastMonth !== undefined &&
    state.month - lastMonth <= event.cooldownMonths
  ) {
    return false
  }
  if (
    event.isLethal &&
    lethalEventsThisMonth(catalog, state) >= MAX_LETHAL_EVENTS_PER_MONTH
  ) {
    return false
  }
  if (event.isLethal && isLowHealth(state)) {
    return false
  }
  return true
}

const attributeFactor = (
  event: EventDefinition,
  state: GameState,
): number => {
  const entries = Object.entries(event.attributeWeights ?? {})
  if (entries.length === 0) {
    return 1
  }

  const totalWeight = entries.reduce((sum, [, weight]) => sum + Math.abs(weight), 0)
  if (totalWeight === 0) {
    return 1
  }

  const score = entries.reduce(
    (sum, [attribute, weight]) =>
      sum + (state.character.stats[attribute as keyof typeof state.character.stats] / 30) * weight,
    0,
  )
  return clamp(0.5 + score / totalWeight, 0.25, 1.75)
}

const profileFactor = (
  event: EventDefinition,
  state: GameState,
): number => {
  const entries = Object.entries(event.profileWeights ?? {})
  if (entries.length === 0) {
    return 1
  }

  const totalWeight = entries.reduce((sum, [, weight]) => sum + Math.abs(weight), 0)
  if (totalWeight === 0) {
    return 1
  }

  const score = entries.reduce(
    (sum, [axis, weight]) =>
      sum +
      (state.character.decisionProfile[axis as keyof typeof state.character.decisionProfile] / 100) *
        weight,
    0,
  )
  return clamp(1 + score / totalWeight, 0.25, 1.75)
}

const recencyFactor = (
  event: EventDefinition,
  state: GameState,
): number => {
  const lastMonth = lastOccurrence(event.id, historyFor(state))
  return lastMonth === undefined
    ? 1
    : 1 / (1 + Math.max(0, state.month - lastMonth))
}

const tensionFactor = (event: EventDefinition, state: GameState): number => {
  const tension = TENSION_BY_MONTH[(state.month - 1) % TENSION_BY_MONTH.length]
  return clamp(
    1 + (((tension ?? 0) - 50) / 100) * (event.tensionWeight ?? 0),
    0.5,
    1.5,
  )
}

const varietyFactor = (
  event: EventDefinition,
  state: GameState,
): number => {
  const alreadyUsed = historyFor(state).some(
    (entry) => entry.month === state.month && entry.eventId === event.id,
  )
  return alreadyUsed ? 0.5 : 1
}

export const scoreEvent = (
  event: EventDefinition,
  state: GameState,
): number =>
  event.weight *
  attributeFactor(event, state) *
  profileFactor(event, state) *
  recencyFactor(event, state) *
  tensionFactor(event, state) *
  varietyFactor(event, state)

const selectPriorityPool = (
  candidates: EventDefinition[],
  state: GameState,
): EventDefinition[] => {
  const scheduled = candidates.filter((event) => isScheduled(event, state))
  if (scheduled.length > 0) {
    return scheduled
  }

  const story = candidates.filter((event) => event.isStory)
  return story.length > 0 ? story : candidates
}

const safeExitCandidates = (
  catalog: readonly EventDefinition[],
  state: GameState,
): EventDefinition[] =>
  catalog.filter(
    (event) =>
      !event.isLethal &&
      (event.isSafeExit || isEventEligible(event, state, catalog)),
  )

export const selectEvent = (
  catalog: readonly EventDefinition[],
  state: GameState,
  rng: Pick<SeededRng, 'weightedPick'>,
  drawNumber = 1,
): SelectedEvent => {
  const mode: SelectionMode =
    drawNumber % CHALLENGE_DRAW_INTERVAL === 0 ? 'challenge' : 'normal'
  const eligible = catalog.filter((event) =>
    isEventEligible(event, state, catalog),
  )
  const challengeCandidates = eligible.filter((event) => event.isChallenge)
  const modeCandidates =
    mode === 'challenge' && challengeCandidates.length > 0
      ? challengeCandidates
      : eligible
  const prioritized = selectPriorityPool(modeCandidates, state)
  const candidates =
    isLowHealth(state) && prioritized.every((event) => event.isLethal)
      ? safeExitCandidates(catalog, state)
      : prioritized

  if (candidates.length === 0) {
    throw new Error('No eligible event is available for this game state')
  }

  const selected = rng.weightedPick(
    candidates.map((event) => ({
      value: event,
      weight: scoreEvent(event, state),
    })),
  )

  const event = applyVariant(selected, state, drawNumber)
  return {
    event,
    mode,
    score: scoreEvent(event, state),
  }
}

export const selectMonthlyEvents = (
  catalog: readonly EventDefinition[],
  state: GameState,
  rng: Pick<SeededRng, 'weightedPick'>,
): SelectedEvent[] => {
  const selections: SelectedEvent[] = []
  let workingState = state

  for (let draw = 1; draw <= MONTHLY_EVENT_COUNT; draw += 1) {
    const selection = selectEvent(catalog, workingState, rng, draw)
    selections.push(selection)
    workingState = {
      ...workingState,
      history: [...workingState.history, selection.event.id],
      eventHistory: [
        ...(workingState.eventHistory ?? []),
        { eventId: selection.event.id, month: workingState.month },
      ],
    }
  }

  return selections
}
