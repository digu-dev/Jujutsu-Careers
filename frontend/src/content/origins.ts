import type { Origin } from '../engine/types'

const profile = (axis: keyof Origin['startingProfile'], value: number) => ({
  aggressive: axis === 'aggressive' ? value : 0,
  cautious: axis === 'cautious' ? value : 0,
  social: axis === 'social' ? value : 0,
  ambitious: axis === 'ambitious' ? value : 0,
  dark: axis === 'dark' ? value : 0,
  ethical: axis === 'ethical' ? value : 0,
})

export const origins: readonly Origin[] = [
  {
    id: 'clan-heir',
    nameKey: 'origins.clanHeir.name',
    descriptionKey: 'origins.clanHeir.description',
    startingStats: {
      cursedEnergy: 0,
      control: 1,
      physicalStrength: 1,
      intelligence: 0,
      charisma: 0,
    },
    startingProfile: profile('ambitious', 15),
    cost: 5,
    bonusKey: 'origins.clanHeir.bonus',
  },
  {
    id: 'awakened',
    nameKey: 'origins.awakened.name',
    descriptionKey: 'origins.awakened.description',
    startingStats: {
      cursedEnergy: 0,
      control: 0,
      physicalStrength: 0,
      intelligence: 1,
      charisma: 0,
    },
    startingProfile: profile('ambitious', 15),
    cost: 10,
    bonusKey: 'origins.awakened.bonus',
  },
  {
    id: 'divine-restriction',
    nameKey: 'origins.divineRestriction.name',
    descriptionKey: 'origins.divineRestriction.description',
    startingStats: {
      cursedEnergy: 1,
      physicalStrength: 1,
      control: 0,
      intelligence: 0,
      charisma: 0,
    },
    startingProfile: profile('aggressive', 15),
    cost: 8,
    bonusKey: 'origins.divineRestriction.bonus',
  },
]
