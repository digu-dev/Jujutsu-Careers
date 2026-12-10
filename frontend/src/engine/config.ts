export const MONTHLY_EVENT_COUNT = 5
export const SAVE_INTERVAL_MONTHS = 3
export const CREATION_POINTS = 20
export const CREATION_TECHNIQUE_RANDOM_BONUS = 2
export const CREATION_INITIAL_HEALTH = 100
export const CREATION_INITIAL_ENERGY = 100
export const CREATION_INITIAL_FATIGUE = 0
export const CHOICE_DIFFICULTY_EASY_MAX = 10
export const CHOICE_DIFFICULTY_RISKY_MAX = 20
export const CHOICE_DEATH_RISK_WARNING_THRESHOLD = 0.2
export const ATTRIBUTE_MIN = 5
export const ATTRIBUTE_MAX = 30
export const DECISION_PROFILE_DECAY = 0.9

export const FACTOR_LIMITS = {
  min: -100,
  max: 100,
} as const

export const TENSION_BY_MONTH = [
  10, 15, 20, 28, 36, 45, 54, 64, 73, 82, 90, 100,
] as const

export const COMBAT_WEIGHTS = {
  cursedEnergy: 0.35,
  control: 0.25,
  physicalStrength: 0.25,
  intelligence: 0.15,
} as const

export const LETHALITY_THRESHOLD = 0.75
export const MAX_LETHAL_EVENTS_PER_MONTH = 1
export const CHALLENGE_DRAW_INTERVAL = 4
export const SAFE_HEALTH_RATIO = 0.25
export const COMBAT_POSTURE_ADVANTAGE = 3
export const TECHNIQUE_ENERGY_COST = 10
export const TECHNIQUE_NO_ENERGY_PENALTY = 8
export const COMBAT_ROUND_DAMAGE = 8
export const ATTRIBUTE_DIMINISHING_THRESHOLD = 0.7
export const ATTRIBUTE_DIMINISHING_FACTOR = 0.5
export const RANK_MERIT_THRESHOLDS = {
  3: 10,
  2: 25,
  1: 45,
  special: 70,
} as const
export const BOND_MILESTONES = [30, 60, 90] as const
export const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000
export const CHECKPOINT_MONTH_INTERVAL = 3
export const CHECKPOINT_MIN_REAL_INTERVAL_MS = 10 * 60 * 1000
export const SYNC_RETRY_DELAYS_MS = [5_000, 30_000, 120_000, 600_000] as const

export const calculateEventsForMonths = (months: number): number =>
  months * MONTHLY_EVENT_COUNT

export const shouldSaveToBackend = (completedMonths: number): boolean =>
  completedMonths > 0 && completedMonths % SAVE_INTERVAL_MONTHS === 0

export const calculateDecayedProfileValue = (value: number): number =>
  value * DECISION_PROFILE_DECAY
