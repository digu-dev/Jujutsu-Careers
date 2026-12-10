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
    id: 'survivor',
    nameKey: 'origins.survivor.name',
    descriptionKey: 'origins.survivor.description',
    startingStats: {
      cursedEnergy: 0,
      control: 0,
      physicalStrength: 2,
      intelligence: 0,
      charisma: 0,
    },
    startingProfile: profile('cautious', 15),
    cost: 5,
    bonusKey: 'origins.survivor.bonus',
  },
  {
    id: 'clan-exile',
    nameKey: 'origins.clanExile.name',
    descriptionKey: 'origins.clanExile.description',
    startingStats: {
      cursedEnergy: 0,
      control: 0,
      physicalStrength: 0,
      intelligence: 2,
      charisma: 0,
    },
    startingProfile: profile('ambitious', 15),
    cost: 10,
    bonusKey: 'origins.clanExile.bonus',
  },
  {
    id: 'vessel',
    nameKey: 'origins.vessel.name',
    descriptionKey: 'origins.vessel.description',
    startingStats: {
      cursedEnergy: 2,
      control: 0,
      physicalStrength: 0,
      intelligence: 0,
      charisma: 0,
    },
    startingProfile: profile('ethical', 15),
    cost: 8,
    bonusKey: 'origins.vessel.bonus',
  },
  {
    id: 'street-sorcerer',
    nameKey: 'origins.streetSorcerer.name',
    descriptionKey: 'origins.streetSorcerer.description',
    startingStats: {
      cursedEnergy: 0,
      control: 0,
      physicalStrength: 0,
      intelligence: 0,
      charisma: 2,
    },
    startingProfile: profile('social', 15),
    cost: 3,
    bonusKey: 'origins.streetSorcerer.bonus',
  },
]
