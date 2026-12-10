import { describe, expect, it } from 'vitest'
import { applyBondChange, getUnlockedBondMilestones, recordNpcDeath } from '../../src/engine/bonds'
import type { GameState } from '../../src/engine/types'

const state: GameState = {
  seed: 'fixed',
  month: 1,
  eventIndex: 0,
  status: 'active',
  history: [],
  schedule: [],
  character: {
    id: 'character',
    name: 'Test',
    stats: {
      cursedEnergy: 20,
      control: 20,
      physicalStrength: 20,
      intelligence: 20,
      charisma: 20,
    },
    vitals: {
      health: 100,
      maximumHealth: 100,
      fatigue: 0,
      stress: 0,
      isDead: false,
    },
    rank: 4,
    techniqueId: 'technique',
    originId: 'origin',
    decisionProfile: {
      aggressive: 0,
      cautious: 0,
      social: 0,
      ambitious: 0,
      dark: 0,
      ethical: 0,
    },
    npcRelations: { ally: 20 },
    merit: 0,
    reputation: 0,
    flags: {},
    traumas: [],
    schedule: [],
  },
}

describe('bonds', () => {
  it('clamps bonds and reports crossed milestones', () => {
    expect(getUnlockedBondMilestones(20, 95)).toEqual([30, 60, 90])
    expect(getUnlockedBondMilestones(60, 20)).toEqual([])
    const update = applyBondChange(state, 'ally', 80)

    expect(update.value).toBe(100)
    expect(update.unlockedMilestones).toEqual([30, 60, 90])
    expect(state.character.npcRelations.ally).toBe(20)
  })

  it('records an NPC death with permanent trauma and flag', () => {
    const first = recordNpcDeath(state, 'ally', 'ally-death')
    const second = recordNpcDeath(first, 'ally', 'ally-death')

    expect(first.deadNpcs).toEqual(['ally'])
    expect(first.character.flags['npc:ally:dead']).toBe(true)
    expect(first.character.traumas).toEqual(['ally-death'])
    expect(second.deadNpcs).toEqual(['ally'])
    expect(second.character.traumas).toEqual(['ally-death'])
  })
})
