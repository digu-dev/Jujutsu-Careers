import {
  ATTRIBUTE_MAX,
  ATTRIBUTE_MIN,
  CREATION_POINTS,
  CREATION_INITIAL_ENERGY,
  CREATION_INITIAL_FATIGUE,
  CREATION_INITIAL_HEALTH,
  CREATION_TECHNIQUE_RANDOM_BONUS,
} from './config'
import type { Character, Origin, Stats, Technique } from './types'

export type AttributeAllocation = Stats

const statKeys: readonly (keyof Stats)[] = [
  'cursedEnergy',
  'control',
  'physicalStrength',
  'intelligence',
  'charisma',
]

const clamp = (value: number): number =>
  Math.min(ATTRIBUTE_MAX, Math.max(ATTRIBUTE_MIN, value))

export const allocationTotal = (allocation: AttributeAllocation): number =>
  statKeys.reduce((total, key) => total + allocation[key], 0)

export const isValidAllocation = (
  allocation: AttributeAllocation,
): boolean => allocationTotal(allocation) === CREATION_POINTS

const techniqueBonuses = (technique: Technique): Partial<Stats> =>
  technique.effects.reduce<Partial<Stats>>((bonuses, effect) => {
    for (const [key, value] of Object.entries(effect.stat ?? {})) {
      const stat = key as keyof Stats
      bonuses[stat] = (bonuses[stat] ?? 0) + (value ?? 0)
    }
    return bonuses
  }, {})

export const buildCharacter = (input: {
  id: string
  name: string
  allocation: AttributeAllocation
  origin: Origin
  technique: Technique
  randomTechnique: boolean
}): Character => {
  if (!isValidAllocation(input.allocation)) {
    throw new Error('Attribute allocation must use exactly 20 points')
  }

  const bonuses = techniqueBonuses(input.technique)
  const randomBonusKey = Object.keys(bonuses)[0] as keyof Stats | undefined
  const stats = statKeys.reduce(
    (result, key) => ({
      ...result,
      [key]: clamp(
        ATTRIBUTE_MIN +
          input.allocation[key] +
          input.origin.startingStats[key] +
          (bonuses[key] ?? 0) +
          (input.randomTechnique && key === randomBonusKey
            ? CREATION_TECHNIQUE_RANDOM_BONUS
            : 0),
      ),
    }),
    {} as Stats,
  )

  return {
    id: input.id,
    name: input.name,
    stats,
    vitals: {
      health: CREATION_INITIAL_HEALTH,
      maximumHealth: CREATION_INITIAL_HEALTH,
      energy: CREATION_INITIAL_ENERGY,
      maximumEnergy: CREATION_INITIAL_ENERGY,
      fatigue: CREATION_INITIAL_FATIGUE,
      stress: input.origin.cost,
      isDead: false,
    },
    rank: 4,
    techniqueId: input.technique.id,
    originId: input.origin.id,
    decisionProfile: { ...input.origin.startingProfile },
    npcRelations: {},
    merit: 0,
    reputation: 0,
    flags: {},
    traumas: [],
    schedule: [],
  }
}
