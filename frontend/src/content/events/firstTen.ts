import type { EventDefinition } from '../../engine/types'

const choice = (
  id: string,
  effects: EventDefinition['choices'][number]['outcome']['effects'],
  test?: EventDefinition['choices'][number]['test'],
): EventDefinition['choices'][number] => ({
  id,
  labelKey: `events.${id.replace('.', '_')}.label`,
  test,
  outcome: {
    id: `${id}-outcome`,
    textKey: `events.${id.replace('.', '_')}.outcome`,
    effects,
  },
})

const variants = (id: string): EventDefinition['variants'] => [
  {
    titleKey: `events.${id}.variant1.title`,
    descriptionKey: `events.${id}.variant1.description`,
  },
  {
    titleKey: `events.${id}.variant2.title`,
    descriptionKey: `events.${id}.variant2.description`,
  },
]

export const firstTenEvents: EventDefinition[] = [
  {
    id: 'H01',
    titleKey: 'events.H01.variant1.title',
    descriptionKey: 'events.H01.variant1.description',
    month: 0,
    weight: 2,
    tags: ['story', 'history'],
    isStory: true,
    maxRepeats: 1,
    variants: variants('H01'),
    choices: [
      choice('H01.observe', [{ reputation: 2, stress: 3 }], {
        attribute: 'intelligence',
        difficulty: 12,
        deathRisk: 0,
      }),
      choice('H01.intervene', [{ merit: 5, stress: 8, flag: { key: 'defiedAuthority', value: true } }], {
        attribute: 'charisma',
        difficulty: 16,
        deathRisk: 0.03,
      }),
    ],
  },
  {
    id: 'H02',
    titleKey: 'events.H02.variant1.title',
    descriptionKey: 'events.H02.variant1.description',
    month: 0,
    weight: 1,
    tags: ['story', 'history'],
    isStory: true,
    maxRepeats: 1,
    variants: variants('H02'),
    choices: [
      choice('H02.seal', [{ merit: 4, stress: 10, flag: { key: 'sealedWitness', value: true } }], {
        attribute: 'control',
        difficulty: 17,
        deathRisk: 0.08,
      }),
      choice('H02.listen', [{ reputation: 5, trauma: { id: 'heard-the-veil', add: true } }], {
        attribute: 'cursedEnergy',
        difficulty: 19,
        deathRisk: 0.12,
      }),
    ],
  },
  {
    id: 'T01',
    titleKey: 'events.T01.variant1.title',
    descriptionKey: 'events.T01.variant1.description',
    month: 0,
    weight: 2,
    tags: ['training'],
    variants: variants('T01'),
    choices: [
      choice('T01.repeat', [{ stat: { physicalStrength: 2 }, stress: 7 }], {
        attribute: 'physicalStrength',
        difficulty: 13,
        deathRisk: 0,
      }),
      choice('T01.refine', [{ stat: { control: 2 }, stress: 4 }], {
        attribute: 'control',
        difficulty: 15,
        deathRisk: 0,
      }),
    ],
  },
  {
    id: 'T02',
    titleKey: 'events.T02.variant1.title',
    descriptionKey: 'events.T02.variant1.description',
    month: 0,
    weight: 2,
    tags: ['training'],
    variants: variants('T02'),
    choices: [
      choice('T02.endure', [{ stat: { cursedEnergy: 2 }, stress: 8 }], {
        attribute: 'cursedEnergy',
        difficulty: 16,
        deathRisk: 0.02,
      }),
      choice('T02.retreat', [{ stat: { intelligence: 1 }, stress: -4, reputation: -2 }], {
        attribute: 'intelligence',
        difficulty: 11,
        deathRisk: 0,
      }),
    ],
  },
  {
    id: 'M01',
    titleKey: 'events.M01.variant1.title',
    descriptionKey: 'events.M01.variant1.description',
    month: 0,
    weight: 0.5,
    tags: ['mission'],
    variants: variants('M01'),
    choices: [
      choice('M01.bait', [{ merit: 7, stress: 12, flag: { key: 'usedBait', value: true } }], {
        attribute: 'charisma',
        difficulty: 14,
        deathRisk: 0.1,
      }),
      choice('M01.wait', [{ reputation: 4, stress: 5 }], {
        attribute: 'intelligence',
        difficulty: 18,
        deathRisk: 0.05,
      }),
    ],
  },
  {
    id: 'M02',
    titleKey: 'events.M02.variant1.title',
    descriptionKey: 'events.M02.variant1.description',
    month: 0,
    weight: 0.5,
    tags: ['mission', 'investigation'],
    cooldownMonths: 1,
    variants: variants('M02'),
    choices: [
      choice('M02.break', [{ merit: 8, stress: 9, flag: { key: 'brokeBarrier', value: true } }], {
        attribute: 'cursedEnergy',
        difficulty: 20,
        deathRisk: 0.18,
      }),
      choice('M02.map', [{ reputation: 6, stat: { intelligence: 1 } }], {
        attribute: 'intelligence',
        difficulty: 15,
        deathRisk: 0.08,
      }),
    ],
  },
  {
    id: 'S01',
    titleKey: 'events.S01.variant1.title',
    descriptionKey: 'events.S01.variant1.description',
    month: 0,
    weight: 2,
    tags: ['social'],
    variants: variants('S01'),
    choices: [
      choice('S01.share', [{ bond: { npcId: 'junior-sorcerer', amount: 8 }, stress: 3 }], {
        attribute: 'charisma',
        difficulty: 10,
        deathRisk: 0,
      }),
      choice('S01.dismiss', [{ merit: 2, reputation: -3, flag: { key: 'isolated', value: true } }], {
        attribute: 'intelligence',
        difficulty: 12,
        deathRisk: 0,
      }),
    ],
  },
  {
    id: 'S02',
    titleKey: 'events.S02.variant1.title',
    descriptionKey: 'events.S02.variant1.description',
    month: 0,
    weight: 2,
    tags: ['social'],
    variants: variants('S02'),
    choices: [
      choice('S02.confess', [{ bond: { npcId: 'mentor', amount: 10 }, stress: -3 }], {
        attribute: 'charisma',
        difficulty: 15,
        deathRisk: 0,
      }),
      choice('S02.lie', [{ reputation: 3, stress: 6, flag: { key: 'keptSecret', value: true } }], {
        attribute: 'intelligence',
        difficulty: 13,
        deathRisk: 0,
      }),
    ],
  },
  {
    id: 'S04',
    titleKey: 'events.S04.variant1.title',
    descriptionKey: 'events.S04.variant1.description',
    month: 0,
    weight: 4,
    tags: ['social', 'danger'],
    isChallenge: true,
    variants: variants('S04'),
    choices: [
      choice('S04.accept', [{ merit: 6, stress: 14, flag: { key: 'acceptedDuel', value: true } }], {
        attribute: 'physicalStrength',
        difficulty: 19,
        deathRisk: 0.15,
      }),
      choice('S04.refuse', [{ reputation: -4, stat: { intelligence: 1 } }], {
        attribute: 'charisma',
        difficulty: 14,
        deathRisk: 0.02,
      }),
    ],
  },
  {
    id: 'C01',
    titleKey: 'events.C01.variant1.title',
    descriptionKey: 'events.C01.variant1.description',
    month: 0,
    weight: 0.0001,
    tags: ['combat', 'crisis', 'danger'],
    isLethal: true,
    isChallenge: true,
    eventType: 'combat',
    variants: variants('C01'),
    enemy: {
      id: 'c01-curse',
      nameKey: 'npcs.c01Curse.name',
      rank: 2,
      threat: 19,
      weakness: 'control',
      behavior: 'technical',
      maximumHealth: 90,
    },
    choices: [
      choice('C01.advance', [{ merit: 8, stress: 12 }], {
        attribute: 'physicalStrength',
        difficulty: 20,
        deathRisk: 0.25,
      }),
      choice('C01.prepare', [{ stress: 4, stat: { control: 1 } }], {
        attribute: 'intelligence',
        difficulty: 14,
        deathRisk: 0.12,
      }),
    ],
  },
]
