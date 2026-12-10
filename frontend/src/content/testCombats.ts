import type { CombatEvent } from '../engine/types'

export const testCombatEvent: CombatEvent = {
  id: 'combat-test-curse',
  titleKey: 'events.combatTest.title',
  descriptionKey: 'events.combatTest.description',
  month: 0,
  choices: [],
  weight: 1,
  eventType: 'combat',
  enemy: {
    id: 'test-curse',
    nameKey: 'npcs.testCurse.name',
    rank: 2,
    threat: 20,
    weakness: 'control',
    behavior: 'aggressive',
    maximumHealth: 100,
  },
}
