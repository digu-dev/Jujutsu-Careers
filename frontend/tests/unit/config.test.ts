import { describe, expect, it } from 'vitest'
import {
  ATTRIBUTE_MAX,
  ATTRIBUTE_MIN,
  COMBAT_WEIGHTS,
  calculateEventsForMonths,
  calculateDecayedProfileValue,
  CREATION_POINTS,
  DECISION_PROFILE_DECAY,
  FACTOR_LIMITS,
  LETHALITY_THRESHOLD,
  MONTHLY_EVENT_COUNT,
  shouldSaveToBackend,
  TENSION_BY_MONTH,
} from '../../src/engine/config'

describe('engine config', () => {
  it('calculates the fixed number of events per month', () => {
    expect(calculateEventsForMonths(2)).toBe(2 * MONTHLY_EVENT_COUNT)
  })

  it('saves to the backend every three completed months', () => {
    expect(shouldSaveToBackend(3)).toBe(true)
    expect(shouldSaveToBackend(2)).toBe(false)
  })

  it('exposes the character creation and attribute limits', () => {
    expect(CREATION_POINTS).toBe(20)
    expect(ATTRIBUTE_MIN).toBe(5)
    expect(ATTRIBUTE_MAX).toBe(30)
  })

  it('decays decision profiles by the configured factor', () => {
    expect(DECISION_PROFILE_DECAY).toBe(0.9)
    expect(calculateDecayedProfileValue(50)).toBe(45)
  })

  it('exposes bounded factors, monthly tension, combat weights, and lethality', () => {
    expect(FACTOR_LIMITS).toEqual({ min: -100, max: 100 })
    expect(TENSION_BY_MONTH).toHaveLength(12)
    expect(COMBAT_WEIGHTS).toEqual({
      cursedEnergy: 0.35,
      control: 0.25,
      physicalStrength: 0.25,
      intelligence: 0.15,
    })
    expect(LETHALITY_THRESHOLD).toBe(0.75)
  })
})
