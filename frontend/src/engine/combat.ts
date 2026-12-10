import {
  COMBAT_POSTURE_ADVANTAGE,
  COMBAT_ROUND_DAMAGE,
  TECHNIQUE_ENERGY_COST,
  TECHNIQUE_NO_ENERGY_PENALTY,
} from './config'
import type { SeededRng } from './rng'
import type {
  CombatPosture,
  Effect,
  EnemyBehavior,
  EnemyDefinition,
  Rank,
  Character,
} from './types'

export type CombatOutcome =
  | 'victory'
  | 'defeat'
  | 'escape'
  | 'narrow-survival'

export type CombatResult = {
  outcome: CombatOutcome
  rounds: number
  playerWins: number
  enemyWins: number
  remainingHealth: number
  remainingEnemyHealth: number
  remainingEnergy: number
  effects: Effect[]
  roundRolls: readonly CombatRoundRoll[]
}

export type CombatRoundRoll = {
  round: number
  playerRoll: number
  enemyRoll: number
  playerTotal: number
  enemyTotal: number
  success: boolean
}

const rankValue = (rank: Rank): number => {
  if (rank === 'special') {
    return 20
  }
  return (5 - rank) * 5
}

const postureAdvantage = (
  player: CombatPosture,
  enemy: CombatPosture,
): number => {
  const winsAgainst: Partial<Record<CombatPosture, CombatPosture>> = {
    attack: 'observe',
    defend: 'attack',
    technique: 'defend',
    observe: 'technique',
    flee: 'attack',
  }

  if (winsAgainst[player] === enemy) {
    return COMBAT_POSTURE_ADVANTAGE
  }
  if (winsAgainst[enemy] === player) {
    return -COMBAT_POSTURE_ADVANTAGE
  }
  return 0
}

const behaviorPosture = (behavior: EnemyBehavior): CombatPosture => {
  switch (behavior) {
    case 'aggressive':
      return 'attack'
    case 'defensive':
      return 'defend'
    case 'technical':
      return 'technique'
    case 'observant':
      return 'observe'
    case 'evasive':
      return 'flee'
  }
}

const averageStats = (character: Character): number => {
  const values = Object.values(character.stats)
  return values.reduce((total, value) => total + value, 0) / values.length
}

const combatEffects = (
  outcome: CombatOutcome,
  character: Character,
  remainingHealth: number,
): Effect[] => {
  switch (outcome) {
    case 'victory':
      return [
        {
          hp: remainingHealth - character.vitals.health,
          merit: 1,
          reputation: 2,
          stress: -5,
        },
      ]
    case 'defeat':
      return [
        {
          hp: -character.vitals.health,
          stress: 20,
          flag: { key: 'combatDead', value: true },
        },
      ]
    case 'escape':
      return [
        {
          hp: remainingHealth - character.vitals.health,
          stress: 5,
          reputation: -1,
        },
      ]
    case 'narrow-survival':
      return [
        {
          hp: remainingHealth - character.vitals.health,
          stress: 10,
          trauma: { id: 'combat-survival', add: true },
        },
      ]
  }
}

export const resolveCombat = (
  character: Character,
  enemy: EnemyDefinition,
  rng: Pick<SeededRng, 'next' | 'int'>,
  postures: readonly CombatPosture[] = [],
): CombatResult => {
  const rounds = rng.int(3, 5)
  let health = character.vitals.health
  let energy = character.vitals.energy ?? character.stats.cursedEnergy
  let playerWins = 0
  let enemyWins = 0
  const roundRolls: CombatRoundRoll[] = []

  for (let round = 0; round < rounds; round += 1) {
    const playerPosture = postures[round] ?? 'attack'
    const enemyPosture = behaviorPosture(enemy.behavior)
    if (playerPosture === 'flee' && rng.next() < 0.55) {
      return {
        outcome: 'escape',
        rounds: round + 1,
        playerWins,
        enemyWins,
        remainingHealth: health,
        remainingEnemyHealth: Math.max(
          0,
          enemy.maximumHealth - playerWins * COMBAT_ROUND_DAMAGE,
        ),
        remainingEnergy: energy,
        effects: combatEffects('escape', character, health),
        roundRolls,
      }
    }

    const techniquePenalty =
      playerPosture === 'technique' && energy < TECHNIQUE_ENERGY_COST
        ? TECHNIQUE_NO_ENERGY_PENALTY
        : 0
    if (playerPosture === 'technique' && energy >= TECHNIQUE_ENERGY_COST) {
      energy -= TECHNIQUE_ENERGY_COST
    }

    const playerRoll = rng.int(1, 20)
    const enemyRoll = rng.int(1, 20)
    const playerTotal =
      averageStats(character) +
      rankValue(character.rank) +
      character.stats[enemy.weakness] / 10 +
      playerRoll +
      postureAdvantage(playerPosture, enemyPosture) -
      techniquePenalty +
      (playerPosture === 'technique' ? 8 : 0)
    const enemyTotal =
      enemy.threat +
      rankValue(enemy.rank) +
      enemyRoll
    const success =
      playerRoll === 20 ||
      (playerRoll !== 1 && playerTotal >= enemyTotal)
    roundRolls.push({
      round: round + 1,
      playerRoll,
      enemyRoll,
      playerTotal,
      enemyTotal,
      success,
    })

    if (success) {
      playerWins += 1
    } else {
      enemyWins += 1
      health = Math.max(0, health - COMBAT_ROUND_DAMAGE)
    }
  }

  const healthRatio = health / character.vitals.maximumHealth
  const outcome: CombatOutcome =
    health === 0
      ? 'defeat'
      : healthRatio <= 0.25
        ? 'narrow-survival'
        : playerWins > enemyWins
          ? 'victory'
          : 'defeat'

  return {
    outcome,
    rounds,
    playerWins,
    enemyWins,
    remainingHealth: health,
    remainingEnemyHealth: Math.max(
      0,
      enemy.maximumHealth - playerWins * COMBAT_ROUND_DAMAGE,
    ),
    remainingEnergy: energy,
    effects: combatEffects(outcome, character, health),
    roundRolls,
  }
}
