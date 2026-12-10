import { describe, expect, it } from 'vitest'
import { testCombatEvent } from '../../src/content/testCombats'
import { resolveCombat } from '../../src/engine/combat'
import type { Character } from '../../src/engine/types'

const character: Character = {
  id: 'character',
  name: 'Average',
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
}

const scriptedRng = (values: number[], rounds = 3) => {
  let index = 0
  return {
    int: (minimum: number, maximum: number) => {
      if (maximum === 5) {
        return rounds
      }
      return values[index++] ?? minimum
    },
    next: () => values[index++] ?? 0,
  }
}

describe('combat', () => {
  it('is represented as a data event with enemy threat, weakness, and behavior', () => {
    expect(testCombatEvent.eventType).toBe('combat')
    expect(testCombatEvent.enemy).toMatchObject({
      threat: 20,
      weakness: 'control',
      behavior: 'aggressive',
    })
  })

  it('resolves a victory with posture advantage', () => {
    const result = resolveCombat(
      character,
      testCombatEvent.enemy,
      scriptedRng([0.1, 0.1, 0.1, 0.1, 0.1, 0.1]),
      ['defend', 'defend', 'defend'],
    )

    expect(result.outcome).toBe('victory')
    expect(result.playerWins).toBeGreaterThan(result.enemyWins)
    expect(result.effects).toContainEqual({
      hp: 0,
      merit: 1,
      reputation: 2,
      stress: -5,
    })
    expect(result.remainingEnemyHealth).toBeLessThan(testCombatEvent.enemy.maximumHealth)
  })

  it('supports defeat and escape as distinct outcomes', () => {
    const defeat = resolveCombat(
      character,
      { ...testCombatEvent.enemy, threat: 100 },
      scriptedRng([0.9, 0.1, 0.9, 0.1, 0.9, 0.1]),
    )
    const escape = resolveCombat(
      character,
      testCombatEvent.enemy,
      scriptedRng([0.1]),
      ['flee'],
    )

    expect(defeat.outcome).toBe('defeat')
    expect(defeat.effects[0]).toMatchObject({
      hp: -100,
      stress: 20,
      flag: { key: 'combatDead', value: true },
    })
    expect(escape.outcome).toBe('escape')
    expect(escape.effects[0]).toMatchObject({ stress: 5, reputation: -1 })
  })

  it('returns narrow survival when the character remains at 25% health', () => {
    const wounded = {
      ...character,
      vitals: { ...character.vitals, health: 32 },
    }
    const result = resolveCombat(
      wounded,
      testCombatEvent.enemy,
      scriptedRng([1, 20, 1, 20, 20, 1]),
    )

    expect(result.outcome).toBe('narrow-survival')
    expect(result.remainingHealth).toBe(16)
    expect(result.effects[0]).toMatchObject({
      stress: 10,
      trauma: { id: 'combat-survival', add: true },
    })
  })

  it('penalizes techniques without energy and consumes energy when available', () => {
    const noEnergy = resolveCombat(
      {
        ...character,
        vitals: { ...character.vitals, energy: 0 },
      },
      { ...testCombatEvent.enemy, threat: 24 },
      scriptedRng([0.1, 0.1, 0.1, 0.1, 0.1, 0.1]),
      ['technique', 'technique', 'technique'],
    )
    const lowEnergy = {
      ...character,
      vitals: { ...character.vitals, energy: 30 },
    }
    const withEnergy = resolveCombat(
      lowEnergy,
      { ...testCombatEvent.enemy, threat: 24 },
      scriptedRng([0.1, 0.1, 0.1, 0.1, 0.1, 0.1]),
      ['technique', 'technique', 'technique'],
    )

    expect(noEnergy.outcome).toBe('defeat')
    expect(withEnergy.remainingEnergy).toBe(0)
    expect(withEnergy.outcome).toBe('victory')
  })

  it('keeps same-rank average characters within the target win range', () => {
    let victories = 0
    const fights = 500

    for (let seed = 0; seed < fights; seed += 1) {
      const result = resolveCombat(
        character,
        testCombatEvent.enemy,
        createSeededCombatRng(seed),
        ['attack', 'attack', 'attack', 'attack', 'attack'],
      )
      victories += result.outcome === 'victory' ? 1 : 0
    }

    const winRate = victories / fights
    expect(winRate).toBeGreaterThanOrEqual(0.55)
    expect(winRate).toBeLessThanOrEqual(0.7)
  })
})

const createSeededCombatRng = (seed: number) => {
  let state = seed + 1
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  return {
    int: (minimum: number, maximum: number) =>
      Math.floor(next() * (maximum - minimum + 1)) + minimum,
    next,
  }
}
