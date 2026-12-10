import type {
  ComparisonOperator,
  Condition,
  GameState,
} from './types'

const compare = (
  actual: number,
  operator: ComparisonOperator,
  expected: number,
): boolean => {
  switch (operator) {
    case 'greaterThan':
      return actual > expected
    case 'greaterThanOrEqual':
      return actual >= expected
    case 'lessThan':
      return actual < expected
    case 'lessThanOrEqual':
      return actual <= expected
    case 'equal':
      return actual === expected
  }
}

export const evaluateCondition = (
  condition: Condition,
  state: GameState,
): boolean => {
  switch (condition.type) {
    case 'attribute':
      return compare(
        state.character.stats[condition.attribute],
        condition.operator,
        condition.value,
      )
    case 'rank':
      return state.character.rank === condition.rank
    case 'month':
      return compare(state.month, condition.operator, condition.value)
    case 'flag':
      return state.character.flags[condition.flag] === condition.value
    case 'bond':
      return compare(
        state.character.npcRelations[condition.npcId] ?? 0,
        condition.operator,
        condition.value,
      )
    case 'life':
      return !state.character.vitals.isDead === condition.alive
    case 'stress':
      return compare(
        state.character.vitals.stress,
        condition.operator,
        condition.value,
      )
    case 'trauma':
      return state.character.traumas.includes(condition.traumaId) === condition.present
    case 'profile':
      return compare(
        state.character.decisionProfile[condition.axis],
        condition.operator,
        condition.value,
      )
    case 'origin':
      return state.character.originId === condition.originId
    case 'technique':
      return state.character.techniqueId === condition.techniqueId
  }
}

export const evaluateConditions = (
  conditions: readonly Condition[],
  state: GameState,
): boolean => conditions.every((condition) => evaluateCondition(condition, state))
