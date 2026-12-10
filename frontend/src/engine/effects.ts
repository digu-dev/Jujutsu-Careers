import type { Effect, GameState, Stats } from './types'
import { ATTRIBUTE_MAX, ATTRIBUTE_MIN } from './config'

const applyStatEffect = (
  stats: Stats,
  statEffect: Partial<Record<keyof Stats, number>>,
): Stats => {
  const nextStats = { ...stats }
  for (const [stat, amount] of Object.entries(statEffect) as [
    keyof Stats,
    number,
  ][]) {
    nextStats[stat] = Math.max(
      ATTRIBUTE_MIN,
      Math.min(ATTRIBUTE_MAX, nextStats[stat] + amount),
    )
  }
  return nextStats
}

const applyScheduleEffect = (
  schedule: string[],
  effect: NonNullable<Effect['schedule']>,
): string[] => {
  const nextSchedule = schedule.filter(
    (item) => !effect.remove?.includes(item),
  )
  for (const item of effect.add ?? []) {
    if (!nextSchedule.includes(item)) {
      nextSchedule.push(item)
    }
  }
  return nextSchedule
}

export const applyEffect = (state: GameState, effect: Effect): GameState => {
  const character = {
    ...state.character,
    stats: effect.stat
      ? applyStatEffect(state.character.stats, effect.stat)
      : state.character.stats,
    vitals: { ...state.character.vitals },
    npcRelations: { ...state.character.npcRelations },
    flags: { ...state.character.flags },
    traumas: [...state.character.traumas],
    schedule: [...state.character.schedule],
  }

  if (effect.hp !== undefined) {
    character.vitals.health = Math.max(
      0,
      Math.min(character.vitals.maximumHealth, character.vitals.health + effect.hp),
    )
  }
  if (effect.stress !== undefined) {
    character.vitals.stress += effect.stress
  }
  if (effect.trauma) {
    character.traumas = effect.trauma.add
      ? Array.from(new Set([...character.traumas, effect.trauma.id]))
      : character.traumas.filter((trauma) => trauma !== effect.trauma?.id)
  }
  if (effect.merit !== undefined) {
    character.merit += effect.merit
  }
  if (effect.reputation !== undefined) {
    character.reputation += effect.reputation
  }
  if (effect.flag) {
    character.flags[effect.flag.key] = effect.flag.value
  }
  if (effect.bond) {
    character.npcRelations[effect.bond.npcId] =
      (character.npcRelations[effect.bond.npcId] ?? 0) + effect.bond.amount
  }
  if (effect.rank !== undefined) {
    character.rank = effect.rank
  }
  if (effect.schedule) {
    character.schedule = applyScheduleEffect(character.schedule, effect.schedule)
  }

  const isDead = character.vitals.health === 0
  character.vitals.isDead = character.vitals.isDead || isDead

  return {
    ...state,
    character,
    schedule: [...character.schedule],
    status: character.vitals.isDead ? 'dead' : state.status,
  }
}
