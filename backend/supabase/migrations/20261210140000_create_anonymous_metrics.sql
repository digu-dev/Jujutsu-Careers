create table if not exists public.anonymous_metrics (
  metric text primary key check (metric in ('career_started', 'ending_reached')),
  total bigint not null default 0 check (total >= 0),
  updated_at timestamptz not null default now()
);

alter table public.anonymous_metrics enable row level security;
revoke all on public.anonymous_metrics from anon, authenticated;

create or replace function public.record_anonymous_metric(p_metric text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception using errcode = '28000', message = 'Authentication required';
  end if;

  if p_metric not in ('career_started', 'ending_reached') then
    raise exception using errcode = '22023', message = 'Invalid anonymous metric';
  end if;

  insert into public.anonymous_metrics (metric, total, updated_at)
  values (p_metric, 1, now())
  on conflict (metric) do update set
    total = public.anonymous_metrics.total + 1,
    updated_at = now();
end;
$$;

revoke all on function public.record_anonymous_metric(text) from public, anon;
grant execute on function public.record_anonymous_metric(text) to authenticated;
