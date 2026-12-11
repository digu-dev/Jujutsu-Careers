import type { Condition, Effect, EventDefinition } from '../../engine/types'

type EventSpec = {
  id: string
  category: 'training' | 'mission' | 'social' | 'crisis' | 'history'
  tag: string
  difficulty: number
  attribute: 'cursedEnergy' | 'control' | 'physicalStrength' | 'intelligence' | 'charisma'
  conditions?: Condition[]
  futureId?: string
  combat?: boolean
}

const effectsFor = (spec: EventSpec, branch: 'a' | 'b' | 'c'): Effect[] => {
  const stat = spec.attribute
  if (branch === 'a') {
    return [
      { stat: { [stat]: 2 } } as Effect,
      { merit: spec.category === 'social' ? 1 : 5, stress: spec.combat ? 12 : 6 },
      { flag: { key: `${spec.id}Confronted`, value: true } },
      ...(spec.futureId ? [{ schedule: { add: [spec.futureId] } }] : []),
    ]
  }
  if (branch === 'b') {
    return [
      { reputation: spec.category === 'social' ? 5 : 2, stress: spec.combat ? 4 : -2 },
      { stat: { intelligence: 1 } },
      { flag: { key: `${spec.id}Investigated`, value: true } },
    ]
  }
  return [
    { stat: { control: 1 } },
    { reputation: -2, stress: spec.combat ? 8 : -4 },
    { flag: { key: `${spec.id}Withdrew`, value: true } },
    ...(spec.futureId ? [{ schedule: { remove: [spec.futureId] } }] : []),
  ]
}

const createEvent = (spec: EventSpec): EventDefinition => {
  const key = `eventsCatalog.${spec.id}`
  const choices: EventDefinition['choices'] = [
    {
      id: `${spec.id}.a`,
      labelKey: `${key}.choiceA.label`,
      conditions: spec.conditions,
      test: {
        attribute: spec.attribute,
        difficulty: spec.difficulty,
        deathRisk: spec.combat ? 0.22 : 0.05,
      },
      outcome: {
        id: `${spec.id}.a-outcome`,
        textKey: `${key}.choiceA.outcome`,
        effects: effectsFor(spec, 'a'),
      },
    },
    {
      id: `${spec.id}.b`,
      labelKey: `${key}.choiceB.label`,
      test: {
        attribute: spec.attribute === 'intelligence' ? 'control' : 'intelligence',
        difficulty: Math.max(8, spec.difficulty - 3),
        deathRisk: spec.combat ? 0.1 : 0.01,
      },
      outcome: {
        id: `${spec.id}.b-outcome`,
        textKey: `${key}.choiceB.outcome`,
        effects: effectsFor(spec, 'b'),
      },
    },
    {
      id: `${spec.id}.c`,
      labelKey: `${key}.choiceC.label`,
      test: {
        attribute: spec.attribute === 'charisma' ? 'cursedEnergy' : 'charisma',
        difficulty: Math.max(9, spec.difficulty - 5),
        deathRisk: spec.combat ? 0.04 : 0,
      },
      outcome: {
        id: `${spec.id}.c-outcome`,
        textKey: `${key}.choiceC.outcome`,
        effects: effectsFor(spec, 'c'),
      },
    },
  ]

  return {
    id: spec.id,
    titleKey: `${key}.variant1.title`,
    descriptionKey: `${key}.variant1.description`,
    month: 0,
    weight: spec.combat ? 0.0001 : spec.category === 'mission' ? 1 : 4,
    tags: [spec.tag],
    conditions: spec.conditions,
    choices,
    variants: [
      {
        titleKey: `${key}.variant1.title`,
        descriptionKey: `${key}.variant1.description`,
      },
      {
        titleKey: `${key}.variant2.title`,
        descriptionKey: `${key}.variant2.description`,
      },
      {
        titleKey: `${key}.variant3.title`,
        descriptionKey: `${key}.variant3.description`,
      },
    ],
    isChallenge: spec.combat,
    isLethal: spec.combat,
    eventType: spec.combat ? 'combat' : undefined,
    enemy: spec.combat
      ? {
          id: `${spec.id.toLowerCase()}-curse`,
          nameKey: `${key}.enemy`,
          rank: 2,
          threat: spec.difficulty,
          weakness: spec.attribute,
          behavior: 'technical',
          maximumHealth: 90,
        }
      : undefined,
  }
}

const specs: EventSpec[] = [
  { id: 'T03', category: 'training', tag: 'training', attribute: 'control', difficulty: 13, futureId: 'T10' },
  { id: 'T04', category: 'training', tag: 'training', attribute: 'physicalStrength', difficulty: 15, conditions: [{ type: 'origin', originId: 'divine-restriction' }], futureId: 'H03' },
  { id: 'T05', category: 'training', tag: 'training', attribute: 'cursedEnergy', difficulty: 17, conditions: [{ type: 'technique', techniqueId: 'blood-script' }] },
  { id: 'T06', category: 'training', tag: 'training', attribute: 'intelligence', difficulty: 12, futureId: 'S06' },
  { id: 'T07', category: 'training', tag: 'training', attribute: 'charisma', difficulty: 11 },
  { id: 'T08', category: 'training', tag: 'training', attribute: 'control', difficulty: 18, conditions: [{ type: 'rank', rank: 3 }] },
  { id: 'T09', category: 'training', tag: 'training', attribute: 'physicalStrength', difficulty: 20, futureId: 'C05' },
  { id: 'T10', category: 'training', tag: 'training', attribute: 'intelligence', difficulty: 16 },
  { id: 'M03', category: 'mission', tag: 'mission', attribute: 'intelligence', difficulty: 15, futureId: 'M07' },
  { id: 'M04', category: 'mission', tag: 'mission', attribute: 'control', difficulty: 19, conditions: [{ type: 'technique', techniqueId: 'echo-sight' }], futureId: 'C04' },
  { id: 'M05', category: 'mission', tag: 'mission', attribute: 'charisma', difficulty: 14, futureId: 'S10' },
  { id: 'M06', category: 'mission', tag: 'mission', attribute: 'cursedEnergy', difficulty: 21, futureId: 'H06' },
  { id: 'M07', category: 'mission', tag: 'mission', attribute: 'physicalStrength', difficulty: 18 },
  { id: 'M08', category: 'mission', tag: 'mission', attribute: 'control', difficulty: 22 },
  { id: 'M09', category: 'mission', tag: 'mission', attribute: 'intelligence', difficulty: 17 },
  { id: 'M10', category: 'mission', tag: 'mission', attribute: 'charisma', difficulty: 16 },
  { id: 'S03', category: 'social', tag: 'social', attribute: 'charisma', difficulty: 12, futureId: 'M08' },
  { id: 'S05', category: 'social', tag: 'social', attribute: 'intelligence', difficulty: 15, conditions: [{ type: 'origin', originId: 'awakened' }], futureId: 'C07' },
  { id: 'S06', category: 'social', tag: 'social', attribute: 'control', difficulty: 13 },
  { id: 'S07', category: 'social', tag: 'social', attribute: 'charisma', difficulty: 17, conditions: [{ type: 'flag', flag: 'keptSecret', value: true }] },
  { id: 'S08', category: 'social', tag: 'social', attribute: 'intelligence', difficulty: 14 },
  { id: 'S09', category: 'social', tag: 'social', attribute: 'physicalStrength', difficulty: 18, conditions: [{ type: 'rank', rank: 2 }] },
  { id: 'S10', category: 'social', tag: 'social', attribute: 'charisma', difficulty: 19 },
  { id: 'C02', category: 'crisis', tag: 'crisis', attribute: 'control', difficulty: 19, combat: true, futureId: 'C08' },
  { id: 'C03', category: 'crisis', tag: 'crisis', attribute: 'cursedEnergy', difficulty: 22, combat: true, futureId: 'H09' },
  { id: 'C04', category: 'crisis', tag: 'crisis', attribute: 'intelligence', difficulty: 18, combat: true },
  { id: 'C05', category: 'crisis', tag: 'crisis', attribute: 'physicalStrength', difficulty: 21, combat: true },
  { id: 'C06', category: 'crisis', tag: 'crisis', attribute: 'charisma', difficulty: 16, combat: true },
  { id: 'C07', category: 'crisis', tag: 'crisis', attribute: 'control', difficulty: 23, combat: true },
  { id: 'C08', category: 'crisis', tag: 'crisis', attribute: 'cursedEnergy', difficulty: 24, combat: true },
  { id: 'C09', category: 'crisis', tag: 'crisis', attribute: 'intelligence', difficulty: 20, combat: true },
  { id: 'C10', category: 'crisis', tag: 'crisis', attribute: 'physicalStrength', difficulty: 25, combat: true },
  { id: 'H03', category: 'history', tag: 'history', attribute: 'intelligence', difficulty: 15, futureId: 'H05' },
  { id: 'H04', category: 'history', tag: 'history', attribute: 'control', difficulty: 18, futureId: 'M10' },
  { id: 'H05', category: 'history', tag: 'history', attribute: 'charisma', difficulty: 16 },
  { id: 'H06', category: 'history', tag: 'history', attribute: 'cursedEnergy', difficulty: 20 },
  { id: 'H07', category: 'history', tag: 'history', attribute: 'physicalStrength', difficulty: 14, conditions: [{ type: 'technique', techniqueId: 'shadow-step' }] },
  { id: 'H08', category: 'history', tag: 'history', attribute: 'intelligence', difficulty: 21 },
  { id: 'H09', category: 'history', tag: 'history', attribute: 'control', difficulty: 22 },
  { id: 'H10', category: 'history', tag: 'history', attribute: 'charisma', difficulty: 19 },
]

export const remainingEvents = specs.map(createEvent)
