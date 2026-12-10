import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(
  new URL(
    '../../../backend/supabase/migrations/20261209100000_create_career_storage.sql',
    import.meta.url,
  ),
  'utf8',
)

describe('Supabase security migration', () => {
  it('enables ownership policies for every player-owned table', () => {
    expect(migration).toContain('alter table public.players enable row level security')
    expect(migration).toContain('alter table public.careers enable row level security')
    expect(migration).toContain('alter table public.unlocked_endings enable row level security')
    expect(migration).toContain('using (player_id = auth.uid())')
  })

  it('enforces revision, permadeath, payload size, and rate limits server-side', () => {
    expect(migration).toContain('p_revision <= current_career.revision')
    expect(migration).toContain('A closed career cannot become active')
    expect(migration).toContain('204800')
    expect(migration).toContain('Save rate limit exceeded')
    expect(migration).toContain('revoke insert, update, delete')
  })
})
