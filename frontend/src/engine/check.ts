import type { SeededRng } from './rng'

export type CheckResult = {
  chance: number
  roll: number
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
