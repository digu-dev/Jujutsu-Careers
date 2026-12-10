import { describe, expect, it } from 'vitest'
import { createUnlockedEndingsStore } from '../../src/persistence/unlockedEndings'

const storage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }
}

describe('unlocked endings gallery', () => {
  it('persists, deduplicates, reloads and clears endings independently', () => {
    const backing = storage()
    const first = createUnlockedEndingsStore(backing)
    first.unlock('legend')
    first.unlock('legend')

    const store = createUnlockedEndingsStore(backing)
    expect(store.load()).toEqual(['legend'])
    store.unlock('survivor')
    expect(store.load()).toEqual(['legend', 'survivor'])
    store.clear()
    expect(store.load()).toEqual([])
  })

  it('ignores malformed and unknown stored values', () => {
    const backing = storage()
    backing.setItem('jujutsu-career.unlocked-endings', JSON.stringify(['legend', 'spoiler']))
    expect(createUnlockedEndingsStore(backing).load()).toEqual(['legend'])
  })
})
