import { describe, expect, it } from 'vitest'
import {
  applyAttributeGains,
  calculateAttributeGain,
  canPromote,
  promoteCharacter,
} from '../../src/engine/progression'
import type { Character } from '../../src/engine/types'

const character: Character = {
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
  merit: 10,
  reputation: 0,
  flags: {},
  traumas: [],
  schedule: [],
}

describe('progression', () => {
  it('applies full gains below 70% and diminishing gains above it', () => {
    expect(calculateAttributeGain(20, 4)).toBe(24)
    expect(calculateAttributeGain(22, 4)).toBe(24)
    expect(calculateAttributeGain(29, 4)).toBe(30)
    expect(calculateAttributeGain(5, -4)).toBe(5)
    expect(
      applyAttributeGains(character.stats, { control: 4, charisma: 2 }),
    ).toMatchObject({ control: 24, charisma: 22 })
  })

  it('requires merit and an evaluation to promote one rank', () => {
    expect(canPromote(character, false)).toBe(false)
    expect(canPromote(character, true)).toBe(true)
    expect(promoteCharacter(character, true).rank).toBe(3)
    expect(promoteCharacter({ ...character, merit: 0 }, true).rank).toBe(4)
  })

  it('stops promotion at special grade', () => {
    const special = { ...character, rank: 'special' as const, merit: 100 }
    expect(canPromote(special, true)).toBe(false)
    expect(promoteCharacter(special, true).rank).toBe('special')
  })
})
