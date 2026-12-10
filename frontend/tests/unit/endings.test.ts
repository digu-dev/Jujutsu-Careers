import { describe, expect, it } from 'vitest'
import { resolveEnding } from '../../src/engine/endings'
import type { GameState } from '../../src/engine/types'

const createState = (): GameState => ({
  seed: 'fixed',
  month: 12,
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
})

describe('endings', () => {
  it.each([
    ['legend', { rank: 'special' as const, merit: 70, reputation: 60 }],
    ['survivor', {}],
    ['cursed', { traumas: ['a', 'b', 'c'], dark: 60 }],
    ['deserter', { deserter: true }],
    ['death-in-service', { dead: true, deathInService: true }],
  ] as const)('resolves the %s ending', (ending, changes) => {
    const state = createState()
    const changed = {
      ...state,
      status: changes.dead ? ('dead' as const) : state.status,
      character: {
        ...state.character,
        rank: changes.rank ?? state.character.rank,
        merit: changes.merit ?? state.character.merit,
        reputation: changes.reputation ?? state.character.reputation,
        traumas: changes.traumas ?? state.character.traumas,
        vitals: {
          ...state.character.vitals,
          isDead: changes.dead ?? state.character.vitals.isDead,
        },
        decisionProfile: {
          ...state.character.decisionProfile,
          dark: changes.dark ?? state.character.decisionProfile.dark,
        },
        flags: {
          ...state.character.flags,
          deserter: changes.deserter ?? false,
          deathInService: changes.deathInService ?? false,
        },
      },
    }

    expect(resolveEnding(changed)).toBe(ending)
  })
})
