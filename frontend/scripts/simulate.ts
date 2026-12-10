import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { allEvents } from '../src/content/events'
import { origins } from '../src/content/origins'
import { techniques } from '../src/content/techniques'
import { applyEffect } from '../src/engine/effects'
import { resolveEnding } from '../src/engine/endings'
import { selectMonthlyEvents } from '../src/engine/eventSelector'
import { check } from '../src/engine/check'
import { createRng } from '../src/engine/rng'
import { buildCharacter } from '../src/engine/creation'
import { promoteCharacter } from '../src/engine/progression'
import { resolveCombat } from '../src/engine/combat'
import type { Character, GameState, Stats } from '../src/engine/types'
import { evaluateConditions } from '../src/engine/conditions'

const CAREERS_PER_PROFILE = 10_000
const MONTH_LIMIT = 12
const CATEGORIES = ['training', 'mission', 'social', 'crisis', 'history'] as const
const ATTRIBUTES: readonly (keyof Stats)[] = [
  'cursedEnergy',
  'control',
  'physicalStrength',
  'intelligence',
  'charisma',
]
const POSTURES = ['attack', 'defend', 'technique', 'observe', 'flee'] as const

type ProfileName = 'aggressive' | 'cautious' | 'social'
type Row = {
  profile: ProfileName
  metric: string
  key: string
  value: string | number
}

type CareerResult = {
  profile: ProfileName
  deathMonth?: number
  ending: string
  events: string[]
  month12Stats?: Stats
}

const profileOrigin: Record<ProfileName, string> = {
  aggressive: 'clan-exile',
  cautious: 'survivor',
  social: 'street-sorcerer',
}

const makeProfile = (
  profile: ProfileName,
): Character['decisionProfile'] => ({
  aggressive: profile === 'aggressive' ? 70 : 0,
  cautious: profile === 'cautious' ? 70 : 0,
  social: profile === 'social' ? 70 : 0,
  ambitious: profile === 'aggressive' ? 35 : 0,
  dark: 0,
  ethical: profile === 'cautious' ? 35 : 0,
})

const createInitialState = (
  profile: ProfileName,
  seed: string,
): GameState => {
  const origin =
    origins.find((candidate) => candidate.id === profileOrigin[profile]) ??
    origins[0]
  const technique = techniques.find((candidate) => candidate.id === 'blood-script') ?? techniques[0]
  const character = buildCharacter({
    id: `${profile}-${seed}`,
    name: `Simulated ${profile}`,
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

const categoryOf = (eventId: string): string =>
  allEvents
    .find((event) => event.id === eventId)
    ?.tags?.find((tag) => CATEGORIES.includes(tag as (typeof CATEGORIES)[number])) ??
  'uncategorized'

const applyChoice = (
  state: GameState,
  event: GameState extends never ? never : (typeof allEvents)[number],
  rng: ReturnType<typeof createRng>,
): GameState => {
  const choices = event.choices.filter(
    (choice) => !choice.conditions || evaluateConditions(choice.conditions, state),
  )
  const choice = rng.pick(choices.length > 0 ? choices : event.choices)

  if (event.eventType === 'combat' && event.enemy) {
    const combat = resolveCombat(
      state.character,
      event.enemy,
      rng,
      Array.from({ length: 5 }, () => rng.pick(POSTURES)),
    )
    let combatState: GameState = {
      ...state,
      character: {
        ...state.character,
        vitals: {
          ...state.character.vitals,
          energy: combat.remainingEnergy,
        },
      },
    }
    combatState = combat.effects.reduce(applyEffect, combatState)
    if (combatState.status === 'dead') {
      combatState = {
        ...combatState,
        character: {
          ...combatState.character,
          flags: { ...combatState.character.flags, deathInService: true },
        },
      }
    }
    return combatState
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

const simulateCareer = (profile: ProfileName, index: number): CareerResult => {
  const seed = `simulation:${profile}:${index}`
  const rng = createRng(seed)
  let state = createInitialState(profile, seed)
  const events: string[] = []
  let deathMonth: number | undefined
  let month12Stats: Stats | undefined

  for (let month = 1; month <= MONTH_LIMIT && state.status === 'active'; month += 1) {
    const monthlyEvents = selectMonthlyEvents(allEvents, state, rng)

    for (const selected of monthlyEvents) {
      events.push(selected.event.id)
      state = {
        ...state,
        history: [...state.history, selected.event.id],
        eventHistory: [
          ...(state.eventHistory ?? []),
          { eventId: selected.event.id, month },
        ],
      }
      state = applyChoice(state, selected.event, rng)

      if (state.status === 'dead') {
        deathMonth = month
        break
      }
    }

    if (month === MONTH_LIMIT) {
      month12Stats = { ...state.character.stats }
    }

    if (state.status === 'active') {
      const promoted = promoteCharacter(
        state.character,
        rng.next() < 0.65,
      )
      state = {
        ...state,
        month: month + 1,
        character: promoted,
      }
    }
  }

  return {
    profile,
    deathMonth,
    ending: resolveEnding(state) ?? (state.status === 'dead' ? 'death' : 'unfinished'),
    events,
    month12Stats,
  }
}

const percent = (value: number, total: number): number =>
  Number(((value / total) * 100).toFixed(4))

const average = (values: number[]): number =>
  values.length === 0
    ? 0
    : Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(4))

const run = (): void => {
  const profiles: readonly ProfileName[] = ['aggressive', 'cautious', 'social']
  const results = profiles.flatMap((profile) =>
    Array.from({ length: CAREERS_PER_PROFILE }, (_, index) =>
      simulateCareer(profile, index),
    ),
  )
  const rows: Row[] = []

  for (const profile of profiles) {
    const profileResults = results.filter((result) => result.profile === profile)
    const deathByMonth = new Map<number, number>()
    for (const result of profileResults) {
      if (result.deathMonth !== undefined) {
        deathByMonth.set(
          result.deathMonth,
          (deathByMonth.get(result.deathMonth) ?? 0) + 1,
        )
      }
    }
    for (let month = 1; month <= MONTH_LIMIT; month += 1) {
      rows.push({
        profile,
        metric: 'death_rate_by_month',
        key: String(month),
        value: percent(deathByMonth.get(month) ?? 0, CAREERS_PER_PROFILE),
      })
    }

    const eventCounts = new Map<string, number>()
    for (const result of profileResults) {
      for (const eventId of result.events) {
        eventCounts.set(eventId, (eventCounts.get(eventId) ?? 0) + 1)
      }
    }
    for (const event of allEvents) {
      rows.push({
        profile,
        metric: 'average_repetitions_per_event',
        key: event.id,
        value: Number(
          ((eventCounts.get(event.id) ?? 0) / CAREERS_PER_PROFILE).toFixed(4),
        ),
      })
    }

    for (const category of CATEGORIES) {
      const count = profileResults.reduce(
        (total, result) =>
          total + result.events.filter((eventId) => categoryOf(eventId) === category).length,
        0,
      )
      rows.push({ profile, metric: 'category_distribution', key: category, value: count })
    }

    const endings = new Map<string, number>()
    for (const result of profileResults) {
      endings.set(result.ending, (endings.get(result.ending) ?? 0) + 1)
    }
    for (const [ending, count] of endings) {
      rows.push({
        profile,
        metric: 'ending_distribution',
        key: ending,
        value: percent(count, CAREERS_PER_PROFILE),
      })
    }

    for (const attribute of ATTRIBUTES) {
      rows.push({
        profile,
        metric: 'month12_average_attribute',
        key: attribute,
        value: average(
          profileResults
            .map((result) => result.month12Stats?.[attribute])
            .filter((value): value is number => value !== undefined),
        ),
      })
    }

    const appeared = new Set(profileResults.flatMap((result) => result.events))
    for (const event of allEvents) {
      if (!appeared.has(event.id)) {
        rows.push({ profile, metric: 'never_appeared', key: event.id, value: 1 })
      }
    }
  }

  const csv = [
    'profile,metric,key,value',
    ...rows.map((row) =>
      [row.profile, row.metric, row.key, row.value]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(','),
    ),
  ].join('\n')
  const outputPath = resolve(process.cwd(), 'scripts', 'simulation-results.csv')
  writeFileSync(outputPath, `${csv}\n`, 'utf8')

  console.log(`Simulated ${results.length.toLocaleString('en-US')} careers.`)
  console.log(`CSV saved to ${outputPath}`)
  console.table(
    rows.filter((row) => row.metric === 'ending_distribution'),
  )
}

run()
