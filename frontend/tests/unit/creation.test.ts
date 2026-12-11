import { describe, expect, it } from 'vitest'
import { origins } from '../../src/content/origins'
import { techniques } from '../../src/content/techniques'
import { buildCharacter, isValidAllocation } from '../../src/engine/creation'

const allocation = {
  cursedEnergy: 4,
  control: 4,
  physicalStrength: 4,
  intelligence: 4,
  charisma: 4,
}

describe('character creation', () => {
  it('provides three campaign origins and six techniques as data', () => {
    expect(origins).toHaveLength(3)
    expect(techniques).toHaveLength(6)
    expect(origins.every((origin) => origin.nameKey.startsWith('origins.'))).toBe(true)
    expect(techniques.every((technique) => technique.nameKey.startsWith('techniques.'))).toBe(true)
  })

  it('builds a bounded character and applies the random technique bonus', () => {
    const character = buildCharacter({
      id: 'creation-test',
      name: 'Test',
      allocation,
      origin: origins[0],
      technique: techniques[0],
      randomTechnique: true,
    })

    expect(character.stats.control).toBe(14)
    expect(character.stats.physicalStrength).toBe(10)
    expect(character.vitals.stress).toBe(origins[0].cost)
    expect(character.vitals.isDead).toBe(false)
  })

  it('requires exactly 20 allocation points', () => {
    expect(isValidAllocation(allocation)).toBe(true)
    expect(() =>
      buildCharacter({
        id: 'invalid-creation',
        name: 'Test',
        allocation: { ...allocation, charisma: 3 },
        origin: origins[0],
        technique: techniques[0],
        randomTechnique: false,
      }),
    ).toThrow('exactly 20 points')
  })
})
