import { BOND_MILESTONES, FACTOR_LIMITS } from './config'
import type { GameState } from './types'

export type BondUpdate = {
  state: GameState
  value: number
  unlockedMilestones: number[]
}

const clampBond = (value: number): number =>
  Math.min(FACTOR_LIMITS.max, Math.max(FACTOR_LIMITS.min, value))

export const getUnlockedBondMilestones = (
  previousValue: number,
  nextValue: number,
): number[] =>
  BOND_MILESTONES.filter(
    (milestone) => previousValue < milestone && nextValue >= milestone,
  )

export const applyBondChange = (
  state: GameState,
  npcId: string,
  amount: number,
): BondUpdate => {
  const previousValue = state.character.npcRelations[npcId] ?? 0
  const value = clampBond(previousValue + amount)

  return {
    state: {
      ...state,
      character: {
        ...state.character,
        npcRelations: {
          ...state.character.npcRelations,
          [npcId]: value,
        },
      },
    },
    value,
    unlockedMilestones: getUnlockedBondMilestones(previousValue, value),
  }
}

export const recordNpcDeath = (
  state: GameState,
  npcId: string,
  traumaId: string,
): GameState => {
  const deadNpcs = Array.from(new Set([...(state.deadNpcs ?? []), npcId]))
  const flags = {
    ...state.character.flags,
    [`npc:${npcId}:dead`]: true,
  }
  const traumas = Array.from(new Set([...state.character.traumas, traumaId]))

  return {
    ...state,
    deadNpcs,
    character: {
      ...state.character,
      flags,
      traumas,
    },
  }
}
