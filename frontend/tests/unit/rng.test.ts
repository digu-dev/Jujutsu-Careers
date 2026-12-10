import { describe, expect, it } from 'vitest'
import { createRng, mulberry32 } from '../../src/engine/rng'

describe('seeded rng', () => {
  it('reproduces the same sequence for the same numeric seed', () => {
    const first = createRng(42)
    const second = createRng(42)

    expect([first.next(), first.next(), first.next()]).toEqual([
      second.next(),
      second.next(),
      second.next(),
    ])
  })

  it('reproduces the same sequence for the same string seed', () => {
    const first = createRng('fixed-seed')
    const second = createRng('fixed-seed')

    expect(first.next()).toBe(second.next())
  })

  it('generates inclusive integers and picks values', () => {
    const rng = createRng(7)
    expect(rng.int(2, 2)).toBe(2)
    expect(['a', 'b']).toContain(rng.pick(['a', 'b']))
  })

  it('selects weighted values', () => {
    const rng = createRng(1)
    expect(rng.weightedPick([{ value: 'only', weight: 1 }])).toBe('only')
    expect(
      rng.weightedPick([
        { value: 'never', weight: 0 },
        { value: 'always', weight: 1 },
      ]),
    ).toBe('always')
  })

  it('rejects invalid collections, bounds, and weights', () => {
    const rng = createRng(1)
    expect(() => rng.int(2.5, 3)).toThrow()
    expect(() => rng.int(3, 2)).toThrow()
    expect(() => rng.pick([])).toThrow()
    expect(() => rng.weightedPick([])).toThrow()
    expect(() => rng.weightedPick([{ value: 'x', weight: -1 }])).toThrow()
    expect(() => rng.weightedPick([{ value: 'x', weight: 0 }])).toThrow()
  })

  it('keeps mulberry32 values inside the random range', () => {
    const next = mulberry32(10)
    const value = next()
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThan(1)
  })
})
