import { mkdirSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { resolve } from 'node:path'
import { allEvents } from '../src/content/events'
import { origins } from '../src/content/origins'
import { techniques } from '../src/content/techniques'
import { applyEffect } from '../src/engine/effects'
import { resolveEnding } from '../src/engine/endings'
import { selectMonthlyEvents } from '../src/engine/eventSelector'
import { evaluateConditions } from '../src/engine/conditions'
import { buildCharacter } from '../src/engine/creation'
import { check } from '../src/engine/check'
import { resolveCombat } from '../src/engine/combat'
import { createRng } from '../src/engine/rng'
import { promoteCharacter } from '../src/engine/progression'
import type { Character, EventDefinition, GameState, Stats } from '../src/engine/types'

const CAREER_COUNT = 100_000
const MONTH_LIMIT = 12
const MONTHLY_EVENT_LIMIT_MS = 50
const REPORT_PATH = resolve('tests/load/reports/engine-100k.json')
const POSTURES = ['attack', 'defend', 'technique', 'observe', 'flee'] as const
const profileNames = ['aggressive', 'cautious', 'social'] as const
type ProfileName = (typeof profileNames)[number]

const profileOrigins: Record<ProfileName, string> = {
  aggressive: 'clan-exile',
  cautious: 'survivor',
  social: 'street-sorcerer',
}

const makeProfile = (profile: ProfileName): Character['decisionProfile'] => ({
  aggressive: profile === 'aggressive' ? 70 : 0,
  cautious: profile === 'cautious' ? 70 : 0,
  social: profile === 'social' ? 70 : 0,
  ambitious: profile === 'aggressive' ? 35 : 0,
  dark: 0,
  ethical: profile === 'cautious' ? 35 : 0,
})

const createInitialState = (profile: ProfileName, seed: string): GameState => {
  const origin = origins.find(({ id }) => id === profileOrigins[profile]) ?? origins[0]
  const technique = techniques.find(({ id }) => id === 'blood-script') ?? techniques[0]
  const character = buildCharacter({
    id: `${profile}-${seed}`,
    name: `Load ${profile}`,
    allocation: {
      cursedEnergy: 4,
      control: 4,
      physicalStrength: 4,
      intelligence: 4,
      charisma: 4,
    },
    origin,
    technique,
    randomTechnique: false,
  })

  return {
    seed,
    month: 1,
    eventIndex: 0,
    status: 'active',
    history: [],
    schedule: [],
    eventHistory: [],
    character: {
      ...character,
      decisionProfile: makeProfile(profile),
    },
  }
}

const chooseEvent = (
  state: GameState,
  event: EventDefinition,
  rng: ReturnType<typeof createRng>,
): GameState => {
  const availableChoices = event.choices.filter(
    (choice) => !choice.conditions || evaluateConditions(choice.conditions, state),
  )
  const choice = rng.pick(availableChoices.length > 0 ? availableChoices : event.choices)

  if (event.eventType === 'combat' && event.enemy) {
    const combat = resolveCombat(
      state.character,
      event.enemy,
      rng,
      Array.from({ length: 5 }, () => rng.pick(POSTURES)),
    )
    let nextState: GameState = {
      ...state,
      character: {
        ...state.character,
        vitals: {
          ...state.character.vitals,
          energy: combat.remainingEnergy,
        },
      },
    }
    nextState = combat.effects.reduce(applyEffect, nextState)
    if (nextState.status === 'dead') {
      nextState = {
        ...nextState,
        character: {
          ...nextState.character,
          flags: { ...nextState.character.flags, deathInService: true },
        },
      }
    }
    return nextState
  }

  const passed = choice.test
    ? check(
        rng,
        state.character.stats[choice.test.attribute],
        choice.test.difficulty,
      ).success
    : true

  if (!passed && choice.test && rng.next() < choice.test.deathRisk) {
    return applyEffect(state, { hp: -state.character.vitals.health })
  }

  return choice.outcome.effects.reduce(applyEffect, state)
}

const validateState = (state: GameState): void => {
  const { character } = state
  const attributes = Object.entries(character.stats) as [keyof Stats, number][]
  for (const [attribute, value] of attributes) {
    if (!Number.isFinite(value) || value < 5 || value > 30) {
      throw new Error(`attribute ${attribute} out of bounds: ${value}`)
    }
  }
  if (
    character.vitals.health < 0 ||
    character.vitals.health > character.vitals.maximumHealth ||
    (character.vitals.energy ?? 0) < 0 ||
    (character.vitals.energy ?? 0) > (character.vitals.maximumEnergy ?? 0)
  ) {
    throw new Error('vitals out of bounds')
  }
  for (const eventId of state.history) {
    if (!allEvents.some((event) => event.id === eventId)) {
      throw new Error(`unknown event: ${eventId}`)
    }
  }
}

const runCareer = (profile: ProfileName, index: number, monthDurations: number[]): string => {
  const seed = `load:${profile}:${index}`
  const rng = createRng(seed)
  let state = createInitialState(profile, seed)

  for (let month = 1; month <= MONTH_LIMIT && state.status === 'active'; month += 1) {
    const startedAt = performance.now()
    const monthlyEvents = selectMonthlyEvents(allEvents, state, rng)
    monthDurations.push(performance.now() - startedAt)

    for (const selected of monthlyEvents) {
      if (!allEvents.some((event) => event.id === selected.event.id)) {
        throw new Error(`unknown selected event: ${selected.event.id}`)
      }
      state = {
        ...state,
        history: [...state.history, selected.event.id],
        eventHistory: [
          ...(state.eventHistory ?? []),
          { eventId: selected.event.id, month },
        ],
      }
      state = chooseEvent(state, selected.event, rng)
      validateState(state)
      if (state.status === 'dead') {
        break
      }
    }

    if (state.status === 'active') {
      state = {
        ...state,
        month: month + 1,
        character: promoteCharacter(state.character, rng.next() < 0.65),
      }
      validateState(state)
    }
  }

  return resolveEnding(state) ?? (state.status === 'dead' ? 'death' : 'unfinished')
}

const percentile = (values: number[], percentage: number): number => {
  const sorted = [...values].sort((left, right) => left - right)
  const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * percentage) - 1)
  return sorted[index] ?? 0
}

const run = (): void => {
  const startedAt = performance.now()
  const monthDurations: number[] = []
  const endings = new Map<string, number>()
  const memorySamples: Array<{ careers: number; heapUsedBytes: number }> = []
  const errorSamples: string[] = []
  let errors = 0
  let completed = 0

  for (let index = 0; index < CAREER_COUNT; index += 1) {
    try {
      const profile = profileNames[index % profileNames.length]
      const ending = runCareer(profile, index, monthDurations)
      endings.set(ending, (endings.get(ending) ?? 0) + 1)
    } catch (error: unknown) {
      errors += 1
      if (errorSamples.length < 10) {
        errorSamples.push(error instanceof Error ? error.message : String(error))
      }
    }
    completed += 1
    if (completed % 10_000 === 0) {
      if (typeof global.gc === 'function') {
        global.gc()
      }
      memorySamples.push({
        careers: completed,
        heapUsedBytes: process.memoryUsage().heapUsed,
      })
    }
  }

  const firstMemory = memorySamples[0]?.heapUsedBytes ?? 0
  const lastMemory = memorySamples.at(-1)?.heapUsedBytes ?? firstMemory
  const report = {
    generatedAt: new Date().toISOString(),
    careers: CAREER_COUNT,
    completed,
    errors,
    errorSamples,
    totalTimeMs: Number((performance.now() - startedAt).toFixed(2)),
    monthSortP95Ms: Number(percentile(monthDurations, 0.95).toFixed(2)),
    memory: {
      samples: memorySamples,
      growthBytes: lastMemory - firstMemory,
      stable: lastMemory <= firstMemory * 2.5,
      gcAvailable: typeof global.gc === 'function',
    },
    endings: Object.fromEntries(endings),
    thresholds: {
      monthSortP95Ms: MONTHLY_EVENT_LIMIT_MS,
      memoryGrowthMultiplier: 2.5,
    },
  }

  mkdirSync(resolve('tests/load/reports'), { recursive: true })
  writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`)

  if (errors > 0 || report.monthSortP95Ms >= MONTHLY_EVENT_LIMIT_MS || !report.memory.stable) {
    throw new Error(`engine load thresholds failed; see ${REPORT_PATH}`)
  }
  console.log(JSON.stringify(report, null, 2))
}

run()
