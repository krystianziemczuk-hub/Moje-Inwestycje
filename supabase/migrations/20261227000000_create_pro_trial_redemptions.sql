create table if not exists public.pro_trial_redemptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_interval text not null check (plan_interval in ('monthly','yearly')),
  started_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint pro_trial_dates_valid check (ends_at > started_at)
);

alter table public.pro_trial_redemptions enable row level security;
revoke all on table public.pro_trial_redemptions from anon, authenticated;

create or replace function public.activate_pro_trial(p_plan_interval text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_started_at timestamptz := clock_timestamp();
  v_ends_at timestamptz;
  v_inserted integer;
  v_profile_plan text;
  v_profile_until timestamptz;
begin
  if v_user_id is null then
    raise exception 'Musisz być zalogowany, aby aktywować promocję.';
  end if;

  if p_plan_interval not in ('monthly', 'yearly') then
    raise exception 'Nieprawidłowy wariant PRO.';
  end if;

  select p.plan, p.pro_until
    into v_profile_plan, v_profile_until
    from public.profiles p
   where p.user_id = v_user_id
   for update;

  if not found then
    raise exception 'Nie znaleziono profilu użytkownika.';
  end if;

  if v_profile_plan = 'pro' and (v_profile_until is null or v_profile_until > v_started_at) then
    return jsonb_build_object('ok', false, 'code', 'already_pro');
  end if;

  v_ends_at := v_started_at + interval '14 days';

  insert into public.pro_trial_redemptions(user_id, plan_interval, started_at, ends_at)
  values (v_user_id, p_plan_interval, v_started_at, v_ends_at)
  on conflict (user_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return jsonb_build_object('ok', false, 'code', 'already_used');
  end if;

  update public.profiles
     set plan = 'pro', pro_until = v_ends_at
   where user_id = v_user_id;

  return jsonb_build_object(
    'ok', true,
    'plan_interval', p_plan_interval,
    'started_at', v_started_at,
    'ends_at', v_ends_at
  );
end;
$$;

revoke all on function public.activate_pro_trial(text) from public, anon;
grant execute on function public.activate_pro_trial(text) to authenticated;
