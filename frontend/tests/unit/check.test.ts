import { describe, expect, it } from 'vitest'
import { calculateChance, check } from '../../src/engine/check'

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
})
