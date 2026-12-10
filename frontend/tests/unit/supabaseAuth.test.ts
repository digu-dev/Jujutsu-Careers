import { describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createSupabaseAuth } from '../../src/persistence/supabaseAuth'

describe('Supabase authentication', () => {
  it('creates an anonymous session automatically when none exists', async () => {
    const getSession = vi
      .fn()
      .mockResolvedValue({ data: { session: null }, error: null })
    const signInAnonymously = vi.fn().mockResolvedValue({ error: null })
    const client = {
      auth: { getSession, signInAnonymously },
    } as unknown as SupabaseClient

    await createSupabaseAuth(client).ensureAnonymousSession()

    expect(signInAnonymously).toHaveBeenCalledOnce()
  })

  it('uses the current session to link magic link email and Google identity', async () => {
    const updateUser = vi.fn().mockResolvedValue({ error: null })
    const linkIdentity = vi.fn().mockResolvedValue({ error: null })
    const client = {
      auth: {
        getSession: vi.fn().mockResolvedValue({
          data: { session: { user: { id: 'user' } } },
          error: null,
        }),
        updateUser,
        linkIdentity,
      },
    } as unknown as SupabaseClient
    const auth = createSupabaseAuth(client)

    await auth.sendMagicLink('player@example.com', 'https://app.test/callback')
    await auth.linkGoogle('https://app.test/callback')

    expect(updateUser).toHaveBeenCalledWith(
      { email: 'player@example.com' },
      { emailRedirectTo: 'https://app.test/callback' },
    )
    expect(linkIdentity).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://app.test/callback' },
    })
  })
})
