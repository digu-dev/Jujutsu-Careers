import type { SeededRng } from './rng'

export type CheckResult = {
  chance: number
  roll: number
  success: boolean
}

export type D20CheckResult = {
  roll: number
  modifier: number
  total: number
  difficulty: number
  success: boolean
}

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value))

export const calculateChance = (stat: number, difficulty: number): number =>
  clamp(50 + (stat - difficulty) * 1.5, 5, 95)

export const check = (
  rng: Pick<SeededRng, 'next'>,
  stat: number,
  difficulty: number,
): CheckResult => {
  const chance = calculateChance(stat, difficulty)
  const roll = rng.next() * 100
  return {
    chance,
    roll,
    success: roll < chance,
  }
}

export const attributeModifier = (stat: number): number =>
  Math.floor(stat / 3)

export const d20Check = (
  rng: Pick<SeededRng, 'int'>,
  stat: number,
  difficulty: number,
): D20CheckResult => {
  const roll = rng.int(1, 20)
  const modifier = attributeModifier(stat)
  const total = roll + modifier
  return {
    roll,
    modifier,
    total,
    difficulty,
    success: roll === 20 || (roll !== 1 && total >= difficulty),
  }
}
