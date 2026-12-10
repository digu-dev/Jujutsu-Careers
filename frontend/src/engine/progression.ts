import {
  ATTRIBUTE_DIMINISHING_FACTOR,
  ATTRIBUTE_DIMINISHING_THRESHOLD,
  ATTRIBUTE_MAX,
  ATTRIBUTE_MIN,
  RANK_MERIT_THRESHOLDS,
} from './config'
import type { Character, Rank, Stats } from './types'

const rankOrder: readonly Rank[] = [4, 3, 2, 1, 'special']
type PromotableRank = Exclude<Rank, 4>

const nextRank = (rank: Rank): PromotableRank | undefined => {
  const index = rankOrder.indexOf(rank)
  const candidate = rankOrder[index + 1]
  return candidate === 4 ? undefined : candidate
}

export const calculateAttributeGain = (
  current: number,
  gain: number,
): number => {
  const diminishingThreshold = ATTRIBUTE_MAX * ATTRIBUTE_DIMINISHING_THRESHOLD
  const effectiveGain =
    current > diminishingThreshold
      ? gain * ATTRIBUTE_DIMINISHING_FACTOR
      : gain

  return Math.min(ATTRIBUTE_MAX, Math.max(ATTRIBUTE_MIN, current + effectiveGain))
}

export const applyAttributeGains = (
  stats: Stats,
  gains: Partial<Record<keyof Stats, number>>,
): Stats => {
  const nextStats = { ...stats }
  for (const [attribute, gain] of Object.entries(gains) as [
    keyof Stats,
    number,
  ][]) {
    nextStats[attribute] = calculateAttributeGain(nextStats[attribute], gain)
  }
  return nextStats
}

export const canPromote = (
  character: Character,
  evaluationPassed: boolean,
): boolean => {
  const promotedRank = nextRank(character.rank)
  if (!evaluationPassed || promotedRank === undefined) {
    return false
  }
  return character.merit >= RANK_MERIT_THRESHOLDS[promotedRank]
}

export const promoteCharacter = (
  character: Character,
  evaluationPassed: boolean,
): Character => {
  if (!canPromote(character, evaluationPassed)) {
    return { ...character }
  }

  const promotedRank = nextRank(character.rank)
  if (promotedRank === undefined) {
    return { ...character }
  }

  return {
    ...character,
    rank: promotedRank,
  }
}
