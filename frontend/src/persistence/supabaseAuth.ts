import type { SupabaseClient } from '@supabase/supabase-js'

export type SupabaseAuth = {
  ensureAnonymousSession: () => Promise<void>
  sendMagicLink: (email: string, redirectTo?: string) => Promise<void>
  linkGoogle: (redirectTo?: string) => Promise<void>
}

export const createSupabaseAuth = (
  client: SupabaseClient,
): SupabaseAuth => ({
  ensureAnonymousSession: async () => {
    const { data, error } = await client.auth.getSession()
    if (error) {
      throw error
    }
    if (!data.session) {
      const result = await client.auth.signInAnonymously()
      if (result.error) {
        throw result.error
      }
    }
  },

  sendMagicLink: async (email, redirectTo = window.location.origin) => {
    await ensureAuthenticated(client)
    const { error } = await client.auth.updateUser(
      { email },
      { emailRedirectTo: redirectTo },
    )
    if (error) {
      throw error
    }
  },

  linkGoogle: async (redirectTo = window.location.origin) => {
    await ensureAuthenticated(client)
    const { error } = await client.auth.linkIdentity({
      provider: 'google',
      options: { redirectTo },
    })
    if (error) {
      throw error
    }
  },
})

const ensureAuthenticated = async (client: SupabaseClient): Promise<void> => {
  const { data, error } = await client.auth.getSession()
  if (error) {
    throw error
  }
  if (!data.session) {
    const result = await client.auth.signInAnonymously()
    if (result.error) {
      throw result.error
    }
  }
}
