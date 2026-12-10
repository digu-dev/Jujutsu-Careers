create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_save_at timestamptz,
  save_count integer not null default 0
);

create table if not exists public.careers (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  revision bigint not null check (revision >= 1),
  device_id text not null check (length(device_id) between 1 and 200),
  updated_at timestamptz not null,
  closed boolean not null default false,
  state jsonb not null,
  created_at timestamptz not null default now(),
  unique (player_id, slot)
);

create table if not exists public.unlocked_endings (
  player_id uuid not null references public.players (id) on delete cascade,
  career_id uuid not null references public.careers (id) on delete cascade,
  ending_id text not null check (length(ending_id) between 1 and 100),
  unlocked_at timestamptz not null default now(),
  primary key (player_id, ending_id)
);

create index if not exists careers_player_id_idx
  on public.careers (player_id);

create index if not exists unlocked_endings_player_id_idx
  on public.unlocked_endings (player_id);

alter table public.players enable row level security;
alter table public.careers enable row level security;
alter table public.unlocked_endings enable row level security;

create policy "players read own row"
  on public.players for select
  to authenticated
  using (id = auth.uid());

create policy "careers read own rows"
  on public.careers for select
  to authenticated
  using (player_id = auth.uid());

create policy "endings read own rows"
  on public.unlocked_endings for select
  to authenticated
  using (player_id = auth.uid());

grant select on public.players, public.careers, public.unlocked_endings to authenticated;
revoke insert, update, delete on public.players from anon, authenticated;
revoke insert, update, delete on public.careers from anon, authenticated;
revoke insert, update, delete on public.unlocked_endings from anon, authenticated;

create or replace function public.save_career(
  p_slot smallint,
  p_revision bigint,
  p_device_id text,
  p_updated_at timestamptz,
  p_state jsonb,
  p_closed boolean default false,
  p_ending_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_player public.players%rowtype;
  current_career public.careers%rowtype;
  saved_career public.careers%rowtype;
  incoming_closed boolean;
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Authentication required';
  end if;

  if p_slot not between 1 and 3 then
    raise exception using errcode = '22023', message = 'Invalid career slot';
  end if;

  if p_revision < 1 or p_device_id is null or length(p_device_id) = 0 then
    raise exception using errcode = '22023', message = 'Invalid save metadata';
  end if;

  if p_state is null
     or octet_length(convert_to(p_state::text, 'UTF8')) > 204800 then
    raise exception using errcode = '22001', message = 'Career save exceeds 200 KB';
  end if;

  incoming_closed := p_closed
    or coalesce(p_state ->> 'status' in ('dead', 'ended'), false)
    or coalesce((p_state -> 'character' -> 'vitals' ->> 'isDead')::boolean, false);

  insert into public.players (id)
  values (auth.uid())
  on conflict (id) do nothing;

  select *
    into current_player
    from public.players
   where id = auth.uid()
   for update;

  select *
    into current_career
    from public.careers
   where player_id = auth.uid()
     and slot = p_slot
   for update;

  if current_career.id is not null and p_revision <= current_career.revision then
    return jsonb_build_object(
      'status', 'conflito',
      'career', to_jsonb(current_career)
    );
  end if;

  if current_career.id is not null and (
    current_career.closed
    or current_career.state ->> 'status' in ('dead', 'ended')
    or coalesce((current_career.state -> 'character' -> 'vitals' ->> 'isDead')::boolean, false)
  ) and not incoming_closed then
    raise exception using errcode = 'P0001', message = 'A closed career cannot become active';
  end if;

  if current_player.last_save_at is not null
     and current_player.last_save_at > now() - interval '5 seconds' then
    raise exception using errcode = 'P0001', message = 'Save rate limit exceeded';
  end if;

  insert into public.careers (
    player_id, slot, revision, device_id, updated_at, closed, state
  )
  values (
    auth.uid(), p_slot, p_revision, p_device_id, p_updated_at,
    incoming_closed, p_state
  )
  on conflict (player_id, slot) do update set
    revision = excluded.revision,
    device_id = excluded.device_id,
    updated_at = excluded.updated_at,
    closed = excluded.closed,
    state = excluded.state
  returning * into saved_career;

  update public.players
     set updated_at = now(),
         last_save_at = now(),
         save_count = save_count + 1
   where id = auth.uid();

  if p_ending_id is not null and incoming_closed then
    insert into public.unlocked_endings (player_id, career_id, ending_id)
    values (auth.uid(), saved_career.id, p_ending_id)
    on conflict (player_id, ending_id) do nothing;
  end if;

  return jsonb_build_object(
    'status', 'sincronizado',
    'career', to_jsonb(saved_career)
  );
end;
$$;

revoke execute on function public.save_career(
  smallint, bigint, text, timestamptz, jsonb, boolean, text
) from public, anon;
grant execute on function public.save_career(
  smallint, bigint, text, timestamptz, jsonb, boolean, text
) to authenticated;
