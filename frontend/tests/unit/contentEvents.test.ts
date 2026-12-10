import { describe, expect, it } from 'vitest'
import { allEvents, firstTenEvents, remainingEvents } from '../../src/content/events'

describe('first event catalog', () => {
  it('contains the ten specified events with two variants and two choices', () => {
    expect(firstTenEvents.map((event) => event.id)).toEqual([
      'H01',
      'H02',
      'T01',
      'T02',
      'M01',
      'M02',
      'S01',
      'S02',
      'S04',
      'C01',
    ])

    for (const event of firstTenEvents) {
      expect(event.variants).toHaveLength(2)
      expect(event.choices).toHaveLength(2)
      expect(event.choices[0].outcome.effects).not.toEqual(
        event.choices[1].outcome.effects,
      )
    }
  })

  it('contains forty additional events with variants and future consequences', () => {
    expect(remainingEvents).toHaveLength(40)
    expect(allEvents).toHaveLength(50)
    expect(remainingEvents.every((event) => (event.variants?.length ?? 0) >= 2)).toBe(true)
    expect(remainingEvents.every((event) => event.choices.length === 3)).toBe(true)
    expect(
      remainingEvents.every(
        (event) =>
          new Set(event.choices.map((choice) => JSON.stringify(choice.outcome.effects))).size ===
          event.choices.length,
      ),
    ).toBe(true)
    expect(
      remainingEvents.filter((event) =>
        event.choices.some((choice) =>
          choice.outcome.effects.some((effect) => effect.schedule?.add?.length),
        ),
      ),
    ).toHaveLength(14)
    expect(
      remainingEvents.some((event) =>
        event.conditions?.some((condition) => condition.type === 'origin'),
      ),
    ).toBe(true)
    expect(
      remainingEvents.some((event) =>
        event.conditions?.some((condition) => condition.type === 'technique'),
      ),
    ).toBe(true)
  })

  it('closes the catalog at ten events per category', () => {
    const counts = allEvents.reduce<Record<string, number>>((result, event) => {
      const category =
        ['training', 'mission', 'social', 'crisis', 'history'].find((tag) =>
          event.tags?.includes(tag),
        ) ?? 'uncategorized'
      result[category] = (result[category] ?? 0) + 1
      return result
    }, {})

    expect(counts).toMatchObject({
      training: 10,
      mission: 10,
      social: 10,
      crisis: 10,
      history: 10,
    })
  })
})
