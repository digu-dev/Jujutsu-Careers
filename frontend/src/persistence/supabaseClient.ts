import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type SupabaseConfig = {
  url: string
  anonKey: string
}

export const readSupabaseConfig = (
  env: Record<string, string | undefined> = import.meta.env,
): SupabaseConfig | null => {
  const url = env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY
  return url && anonKey ? { url, anonKey } : null
}

export const createConfiguredSupabaseClient = (
  config: SupabaseConfig = readSupabaseConfig() ?? (() => {
    throw new Error('Supabase environment variables are not configured')
  })(),
): SupabaseClient => createClient(config.url, config.anonKey)
