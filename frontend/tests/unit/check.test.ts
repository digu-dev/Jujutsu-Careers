import { describe, expect, it } from 'vitest'
import { calculateChance, check, d20Check } from '../../src/engine/check'

describe('checks', () => {
  it('calculates and clamps the requested chance formula', () => {
    expect(calculateChance(20, 20)).toBe(50)
    expect(calculateChance(100, 0)).toBe(95)
    expect(calculateChance(0, 100)).toBe(5)
  })

  it('uses the seeded die roll to determine success', () => {
    expect(check({ next: () => 0.1 }, 20, 20)).toEqual({
      chance: 50,
      roll: 10,
      success: true,
    })
    expect(check({ next: () => 0.9 }, 20, 20)).toEqual({
      chance: 50,
      roll: 90,
      success: false,
    })

  })

  it('resolves a seeded d20 check with critical results', () => {
    expect(d20Check({ int: () => 20 }, 5, 30)).toMatchObject({
      roll: 20,
      success: true,
    })
    expect(d20Check({ int: () => 1 }, 30, 1)).toMatchObject({
      roll: 1,
      success: false,
    })
    expect(d20Check({ int: () => 10 }, 15, 12)).toMatchObject({
      roll: 10,
      modifier: 5,
      total: 15,
      difficulty: 12,
      success: true,
    })
  })
})
