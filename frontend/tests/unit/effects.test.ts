import { describe, expect, it } from 'vitest'
import { applyEffect } from '../../src/engine/effects'
import type { GameState } from '../../src/engine/types'

const createState = (): GameState => ({
  seed: 'test',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: ['old'],
  character: {
    id: 'character',
    name: 'Test',
    stats: {
      cursedEnergy: 10,
      control: 10,
      physicalStrength: 10,
      intelligence: 10,
      charisma: 10,
    },
    vitals: {
      health: 50,
      maximumHealth: 100,
      fatigue: 0,
      stress: 10,
      isDead: false,
    },
    rank: 4,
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
    schedule: ['old'],
  },
})

describe('effects', () => {
  it('applies every effect type immutably', () => {
    const state = createState()
    const result = applyEffect(state, {
      stat: { intelligence: 3 },
      hp: 20,
      stress: 5,
      trauma: { id: 'scar', add: true },
      merit: 2,
      reputation: 4,
      flag: { key: 'seen', value: true },
      bond: { npcId: 'ally', amount: 8 },
      rank: 2,
      schedule: { add: ['new'], remove: ['old'] },
    })

    expect(result.character.stats.intelligence).toBe(13)
    expect(result.character.vitals.health).toBe(70)
    expect(result.character.vitals.stress).toBe(15)
    expect(result.character.traumas).toEqual(['scar'])
    expect(result.character.merit).toBe(2)
    expect(result.character.reputation).toBe(4)
    expect(result.character.flags.seen).toBe(true)
    expect(result.character.npcRelations.ally).toBe(8)
    expect(result.character.rank).toBe(2)
    expect(result.character.schedule).toEqual(['new'])
    expect(result.schedule).toEqual(['new'])
    expect(result).not.toBe(state)
    expect(state.character.vitals.health).toBe(50)
  })

  it('does not duplicate trauma or schedule entries and removes them', () => {
    const state = createState()
    const withTrauma = applyEffect(state, {
      trauma: { id: 'scar', add: true },
      schedule: { add: ['old'] },
    })
    const result = applyEffect(withTrauma, {
      trauma: { id: 'scar', add: false },
      schedule: { remove: ['old'] },
    })

    expect(withTrauma.character.traumas).toEqual(['scar'])
    expect(result.character.traumas).toEqual([])
    expect(result.character.schedule).toEqual([])
  })

  it('clamps hp and marks the career dead at zero', () => {
    const state = createState()
    const healed = applyEffect(state, { hp: 1000 })
    const dead = applyEffect(state, { hp: -1000 })

    expect(healed.character.vitals.health).toBe(100)
    expect(dead.character.vitals.health).toBe(0)
    expect(dead.character.vitals.isDead).toBe(true)
    expect(dead.status).toBe('dead')
  })

  it('keeps attributes within the configured bounds', () => {
    const state = createState()
    const result = applyEffect(state, {
      stat: {
        charisma: 100,
        control: -100,
      },
    })

    expect(result.character.stats.charisma).toBe(30)
    expect(result.character.stats.control).toBe(5)
  })
})
