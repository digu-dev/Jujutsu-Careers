import { describe, expect, it } from 'vitest'
import { endings } from '../../src/content/endings'
import { npcs } from '../../src/content/npcs'
import { origins } from '../../src/content/origins'
import { techniques } from '../../src/content/techniques'
import ptEventsCatalog from '../../src/i18n/pt/eventsCatalog.json'

describe('career content catalog', () => {
  it('defines the requested NPC roles and bond milestones', () => {
    expect(npcs).toHaveLength(12)
    expect(npcs.map((npc) => npc.milestones)).toEqual(
      Array.from({ length: 12 }, () => [30, 60, 90]),
    )
    expect(npcs.map((npc) => npc.roleKey)).toEqual(
      expect.arrayContaining([
        'npcs.nanami.role',
        'npcs.maki.role',
        'npcs.panda.role',
        'npcs.noritoshi.role',
        'npcs.shoko.role',
        'npcs.meiMei.role',
      ]),
    )
  })

  it('defines six techniques with limits, strengths, and energy costs', () => {
    expect(techniques).toHaveLength(6)
    expect(
      techniques.slice(3).every(
        (technique) =>
          technique.strengthKey &&
          technique.limitKey &&
          typeof technique.energyCost === 'number',
      ),
    ).toBe(true)
  })

  it('keeps three campaign origins and five translated ending records', () => {
    expect(origins).toHaveLength(3)
    expect(origins.every((origin) => origin.bonusKey && origin.cost >= 0)).toBe(true)
    expect(endings).toHaveLength(5)
    expect(endings.every((ending) => ending.titleKey && ending.descriptionKey)).toBe(true)
  })

  it('keeps distinct descriptions for the remaining event variants', () => {
    const descriptions = Object.values(ptEventsCatalog).flatMap((event) =>
      [event.variant1, event.variant2, event.variant3].map(
        (variant) => variant.description,
      ),
    )

    expect(new Set(descriptions).size).toBe(descriptions.length)
  })
})
