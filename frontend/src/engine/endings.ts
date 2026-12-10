import type { GameState } from './types'

export type EndingId =
  | 'legend'
  | 'survivor'
  | 'cursed'
  | 'death-in-service'
  | 'deserter'

type EndingRule = {
  id: EndingId
  titleKey: string
  descriptionKey: string
  isEligible: (state: GameState) => boolean
}

const isAlive = (state: GameState): boolean =>
  !state.character.vitals.isDead && state.status !== 'dead'

export const ENDING_DEFINITIONS: readonly EndingRule[] = [
  {
    id: 'legend',
    titleKey: 'endings.legend.title',
    descriptionKey: 'endings.legend.description',
    isEligible: (state) =>
      isAlive(state) &&
      state.character.rank === 'special' &&
      state.character.merit >= 70 &&
      state.character.reputation >= 60,
  },
  {
    id: 'cursed',
    titleKey: 'endings.cursed.title',
    descriptionKey: 'endings.cursed.description',
    isEligible: (state) =>
      isAlive(state) &&
      state.character.traumas.length >= 3 &&
      state.character.decisionProfile.dark >= 60,
  },
  {
    id: 'death-in-service',
    titleKey: 'endings.deathInService.title',
    descriptionKey: 'endings.deathInService.description',
    isEligible: (state) =>
      !isAlive(state) && state.character.flags.deathInService === true,
  },
  {
    id: 'deserter',
    titleKey: 'endings.deserter.title',
    descriptionKey: 'endings.deserter.description',
    isEligible: (state) =>
      isAlive(state) && state.character.flags.deserter === true,
  },
  {
    id: 'survivor',
    titleKey: 'endings.survivor.title',
    descriptionKey: 'endings.survivor.description',
    isEligible: (state) => isAlive(state) && state.month >= 12,
  },
]

export const isEndingId = (value: string): value is EndingId =>
  ENDING_DEFINITIONS.some((ending) => ending.id === value)

export const resolveEnding = (state: GameState): EndingId | undefined =>
  ENDING_DEFINITIONS.find((ending) => ending.isEligible(state))?.id
