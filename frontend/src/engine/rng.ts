export type WeightedItem<T> = {
  value: T
  weight: number
}

export type SeededRng = {
  next: () => number
  int: (minimum: number, maximum: number) => number
  pick: <T>(items: readonly T[]) => T
  weightedPick: <T>(items: readonly WeightedItem<T>[]) => T
}

const hashSeed = (seed: string): number => {
  let hash = 2166136261

  for (const character of seed) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}

export const mulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0

  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export const createRng = (seed: number | string): SeededRng => {
  const next = mulberry32(typeof seed === 'number' ? seed : hashSeed(seed))

  return {
    next,
    int: (minimum, maximum) => {
      if (!Number.isInteger(minimum) || !Number.isInteger(maximum)) {
        throw new Error('RNG integer bounds must be integers')
      }
      if (minimum > maximum) {
        throw new Error('RNG minimum cannot exceed maximum')
      }
      return Math.floor(next() * (maximum - minimum + 1)) + minimum
    },
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) {
        throw new Error('RNG cannot pick from an empty collection')
      }
      return items[Math.floor(next() * items.length)] as T
    },
    weightedPick: <T>(items: readonly WeightedItem<T>[]): T => {
      if (items.length === 0) {
        throw new Error('RNG cannot pick from an empty collection')
      }
      if (items.some((item) => item.weight < 0)) {
        throw new Error('RNG weights cannot be negative')
      }

      const totalWeight = items.reduce((total, item) => total + item.weight, 0)
      if (totalWeight <= 0) {
        throw new Error('RNG weights must have a positive total')
      }

      let threshold = next() * totalWeight
      for (const item of items) {
        threshold -= item.weight
        if (threshold < 0) {
          return item.value
        }
      }

      return items[items.length - 1].value
    },
  }
}
