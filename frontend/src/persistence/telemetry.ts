import { createSupabaseAuth } from './supabaseAuth'
import { createConfiguredSupabaseClient, readSupabaseConfig } from './supabaseClient'

export const TELEMETRY_STORAGE_KEY = 'jujutsu-career.anonymous-metrics'
export type AnonymousMetric = 'career_started' | 'ending_reached'

type MetricTotals = Record<AnonymousMetric, number>

const emptyTotals = (): MetricTotals => ({
  career_started: 0,
  ending_reached: 0,
})

const readTotals = (): MetricTotals => {
  if (typeof window === 'undefined') {
    return emptyTotals()
  }
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(TELEMETRY_STORAGE_KEY) ?? '{}',
  ) as Partial<MetricTotals>
  return {
    career_started: Number.isFinite(parsed.career_started)
      ? Number(parsed.career_started)
      : 0,
    ending_reached: Number.isFinite(parsed.ending_reached)
      ? Number(parsed.ending_reached)
      : 0,
  }
  } catch {
    return emptyTotals()
  }
}

const writeTotals = (totals: MetricTotals): void => {
  window.localStorage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(totals))
}

export const recordAnonymousMetric = async (
  metric: AnonymousMetric,
): Promise<void> => {
  if (typeof window === 'undefined') {
    return
  }

  const totals = readTotals()
  totals[metric] += 1
  writeTotals(totals)

  const config = readSupabaseConfig()
  if (!config) {
    return
  }

  try {
    const client = createConfiguredSupabaseClient(config)
    await createSupabaseAuth(client).ensureAnonymousSession()
    const { error } = await client.rpc('record_anonymous_metric', {
      p_metric: metric,
    })
    if (error) {
      throw error
    }
  } catch (error: unknown) {
    console.warn('Anonymous telemetry unavailable', error)
  }
}
