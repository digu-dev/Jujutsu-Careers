import { describe, expect, it } from 'vitest'
import { evaluateCondition, evaluateConditions } from '../../src/engine/conditions'
import type { GameState } from '../../src/engine/types'

const state: GameState = {
  seed: 'test',
  month: 4,
  eventIndex: 2,
  status: 'active',
  history: [],
  schedule: ['mission'],
  character: {
    id: 'character',
    name: 'Test',
    stats: {
      cursedEnergy: 20,
      control: 10,
      physicalStrength: 15,
      intelligence: 25,
      charisma: 8,
    },
    vitals: {
      health: 80,
      maximumHealth: 100,
      fatigue: 10,
      stress: 30,
      isDead: false,
    },
    rank: 2,
    techniqueId: 'technique',
    originId: 'origin',
    decisionProfile: {
      aggressive: 20,
      cautious: 0,
      social: 0,
      ambitious: 0,
      dark: 0,
      ethical: 0,
    },
    npcRelations: { ally: 15 },
    merit: 2,
    reputation: 4,
    flags: { witnessed: true },
    traumas: ['loss'],
    schedule: ['mission'],
  },
}

describe('conditions', () => {
  it('evaluates every numeric comparison operator', () => {
    expect(evaluateCondition({ type: 'attribute', attribute: 'intelligence', operator: 'greaterThan', value: 20 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'attribute', attribute: 'intelligence', operator: 'greaterThanOrEqual', value: 25 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'attribute', attribute: 'intelligence', operator: 'lessThan', value: 30 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'attribute', attribute: 'intelligence', operator: 'lessThanOrEqual', value: 25 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'attribute', attribute: 'intelligence', operator: 'equal', value: 25 }, state)).toBe(true)
  })

  it('evaluates rank, origin, technique, month, flag, bond, life, stress, trauma, and profile', () => {
    expect(evaluateCondition({ type: 'rank', rank: 2 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'origin', originId: 'origin' }, state)).toBe(true)
    expect(evaluateCondition({ type: 'technique', techniqueId: 'technique' }, state)).toBe(true)
    expect(evaluateCondition({ type: 'month', operator: 'equal', value: 4 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'flag', flag: 'witnessed', value: true }, state)).toBe(true)
    expect(evaluateCondition({ type: 'bond', npcId: 'ally', operator: 'greaterThan', value: 10 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'bond', npcId: 'missing', operator: 'equal', value: 0 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'life', alive: true }, state)).toBe(true)
    expect(evaluateCondition({ type: 'stress', operator: 'lessThanOrEqual', value: 30 }, state)).toBe(true)
    expect(evaluateCondition({ type: 'trauma', traumaId: 'loss', present: true }, state)).toBe(true)
    expect(evaluateCondition({ type: 'profile', axis: 'aggressive', operator: 'equal', value: 20 }, state)).toBe(true)
  })

  it('requires every condition in a group', () => {
    expect(
      evaluateConditions(
        [
          { type: 'rank', rank: 2 },
          { type: 'life', alive: true },
        ],
        state,
      ),
    ).toBe(true)
    expect(evaluateConditions([{ type: 'rank', rank: 4 }], state)).toBe(false)
  })
})
