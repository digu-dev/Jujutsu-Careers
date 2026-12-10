import { describe, expect, it } from 'vitest'
import { testEvents } from '../../src/content/testEvents'
import { isEventEligible, scoreEvent, selectEvent, selectMonthlyEvents } from '../../src/engine/eventSelector'
import { createRng } from '../../src/engine/rng'
import type { GameState } from '../../src/engine/types'

const createState = (overrides: Partial<GameState> = {}): GameState => ({
  seed: 'fixed',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [],
  character: {
    id: 'character',
    name: 'Test',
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
    rank: 2,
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
  ...overrides,
})

describe('event selector', () => {
  it('filters conditions, cooldown, and repeat limits', () => {
    const state = createState({
      month: 2,
      history: ['old-ward', 'quiet-patrol'],
      eventHistory: [
        { eventId: 'old-ward', month: 1 },
        { eventId: 'quiet-patrol', month: 1 },
      ],
    })

    expect(isEventEligible(testEvents[3], state, testEvents)).toBe(false)
    expect(isEventEligible(testEvents[0], state, testEvents)).toBe(true)
    expect(
      isEventEligible(
        testEvents[11],
        createState({ month: 2 }),
        testEvents,
      ),
    ).toBe(false)
  })

  it('gives scheduled events priority over story and ordinary events', () => {
    const selected = selectEvent(
      testEvents,
      createState({ month: 2 }),
      createRng(7),
    )

    expect(selected.event.id).toBe('mentor-call')
  })

  it('gives story events priority when no event is scheduled', () => {
    const selected = selectEvent(
      testEvents,
      createState({ month: 3 }),
      createRng(7),
    )

    expect(selected.event.isStory).toBe(true)
  })

  it('allows at most one lethal event in a month and protects low health', () => {
    const state = createState()
    const monthly = selectMonthlyEvents(testEvents, state, createRng(7))
    const lethalCount = monthly.filter((selection) => selection.event.isLethal).length

    expect(lethalCount).toBeLessThanOrEqual(1)

    const lowHealth = createState({
      character: {
        ...state.character,
        vitals: { ...state.character.vitals, health: 25 },
      },
    })
    const safeSelection = selectEvent(testEvents, lowHealth, createRng(7))
    expect(safeSelection.event.isLethal).not.toBe(true)
  })

  it('uses challenge mode on every fourth draw', () => {
    const selected = selectEvent(testEvents, createState(), createRng(7), 4)
    expect(selected.mode).toBe('challenge')
    expect(selected.event.isChallenge).toBe(true)
  })

  it('is reproducible with a fixed seed', () => {
    const first = selectMonthlyEvents(testEvents, createState(), createRng('seed'))
    const second = selectMonthlyEvents(testEvents, createState(), createRng('seed'))

    expect(first.map((selection) => selection.event.id)).toEqual(
      second.map((selection) => selection.event.id),
    )
  })

  it('changes the score according to the decision profile', () => {
    const event = testEvents.find((candidate) => candidate.id === 'training-yard')
    if (!event) {
      throw new Error('Training event missing from test catalog')
    }

    const ambitious = createState({
      character: {
        ...createState().character,
        decisionProfile: {
          ...createState().character.decisionProfile,
          ambitious: 100,
        },
      },
    })
    const cautious = createState({
      character: {
        ...createState().character,
        decisionProfile: {
          ...createState().character.decisionProfile,
          ambitious: -100,
        },
      },
    })

    expect(scoreEvent(event, ambitious)).toBeGreaterThan(scoreEvent(event, cautious))
  })
})
