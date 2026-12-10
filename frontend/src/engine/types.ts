export type Rank = 4 | 3 | 2 | 1 | 'special'
export type CombatPosture =
  | 'attack'
  | 'defend'
  | 'technique'
  | 'observe'
  | 'flee'

export type EnemyBehavior =
  | 'aggressive'
  | 'defensive'
  | 'technical'
  | 'observant'
  | 'evasive'

export type DecisionAxis =
  | 'aggressive'
  | 'cautious'
  | 'social'
  | 'ambitious'
  | 'dark'
  | 'ethical'

export type Stats = {
  cursedEnergy: number
  control: number
  physicalStrength: number
  intelligence: number
  charisma: number
}

export type Vitals = {
  health: number
  maximumHealth: number
  energy?: number
  maximumEnergy?: number
  fatigue: number
  stress: number
  isDead: boolean
}

export type DecisionProfile = Record<DecisionAxis, number>
export type ComparisonOperator =
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'equal'

export type Character = {
  id: string
  name: string
  stats: Stats
  vitals: Vitals
  rank: Rank
  techniqueId: string
  originId: string
  decisionProfile: DecisionProfile
  npcRelations: Record<string, number>
  merit: number
  reputation: number
  flags: Record<string, boolean>
  traumas: string[]
  schedule: string[]
}

export type Effect = {
  stat?: Partial<Record<keyof Stats, number>>
  hp?: number
  stress?: number
  trauma?: {
    id: string
    add: boolean
  }
  merit?: number
  reputation?: number
  flag?: {
    key: string
    value: boolean
  }
  bond?: {
    npcId: string
    amount: number
  }
  rank?: Rank
  schedule?: {
    add?: string[]
    remove?: string[]
  }
}

export type Condition =
  | {
      type: 'attribute'
      attribute: keyof Stats
      operator: ComparisonOperator
      value: number
    }
  | {
      type: 'rank'
      rank: Rank
    }
  | {
      type: 'month'
      operator: ComparisonOperator
      value: number
    }
  | {
      type: 'flag'
      flag: string
      value: boolean
    }
  | {
      type: 'bond'
      npcId: string
      operator: ComparisonOperator
      value: number
    }
  | {
      type: 'life'
      alive: boolean
    }
  | {
      type: 'stress'
      operator: ComparisonOperator
      value: number
    }
  | {
      type: 'trauma'
      traumaId: string
      present: boolean
    }
  | {
      type: 'profile'
      axis: DecisionAxis
      operator: ComparisonOperator
      value: number
    }
  | {
      type: 'origin'
      originId: string
    }
  | {
      type: 'technique'
      techniqueId: string
    }

export type Outcome = {
  id: string
  textKey: string
  effects: Effect[]
  nextEventId?: string
  endingId?: string
}

export type Choice = {
  id: string
  labelKey: string
  conditions?: Condition[]
  test?: {
    attribute: keyof Stats
    difficulty: number
    deathRisk: number
  }
  outcome: Outcome
}

export type GameEvent = {
  id: string
  titleKey: string
  descriptionKey: string
  month: number
  conditions?: Condition[]
  choices: Choice[]
}

export type EventDefinition = GameEvent & {
  weight: number
  attributeWeights?: Partial<Record<keyof Stats, number>>
  profileWeights?: Partial<Record<DecisionAxis, number>>
  tensionWeight?: number
  tags?: string[]
  isLethal?: boolean
  isStory?: boolean
  isChallenge?: boolean
  scheduledMonth?: number
  cooldownMonths?: number
  maxRepeats?: number
  isSafeExit?: boolean
  eventType?: 'combat'
  enemy?: EnemyDefinition
  variants?: readonly [EventVariant, EventVariant, ...EventVariant[]]
}

export type EventVariant = {
  titleKey: string
  descriptionKey: string
}

export type EnemyDefinition = {
  id: string
  nameKey: string
  rank: Rank
  threat: number
  weakness: keyof Stats
  behavior: EnemyBehavior
  maximumHealth: number
}

export type CombatEvent = EventDefinition & {
  eventType: 'combat'
  enemy: EnemyDefinition
}

export type MonthlySummary = {
  month: number
  stats: Partial<Record<keyof Stats, number>>
  bonds: Record<string, number>
  rankBefore: Rank
  rankAfter: Rank
}

export type Technique = {
  id: string
  nameKey: string
  descriptionKey: string
  strengthKey?: string
  limitKey?: string
  energyCost?: number
  minimumRank?: Rank
  effects: Effect[]
}

export type Origin = {
  id: string
  nameKey: string
  descriptionKey: string
  startingStats: Stats
  startingProfile: DecisionProfile
  cost: number
  bonusKey?: string
}

export type Npc = {
  id: string
  nameKey: string
  roleKey: string
  initialAffinity: number
  traits: string[]
  milestones: readonly [30, 60, 90]
}

export type Ending = {
  id: string
  titleKey: string
  descriptionKey: string
  conditions: Condition[]
}

export type GameState = {
  seed: string
  month: number
  eventIndex: number
  character: Character
  status: 'active' | 'dead' | 'ended'
  history: string[]
  schedule: string[]
  eventHistory?: Array<{
    eventId: string
    month: number
  }>
  eventVariants?: Record<
    string,
    Pick<EventVariant, 'titleKey' | 'descriptionKey'>
  >
  deadNpcs?: string[]
  endingId?: string
}
