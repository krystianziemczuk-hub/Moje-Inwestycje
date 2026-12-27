create or replace function public.is_pro()
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'boreckikrystian78@gmail.com'
    or exists (
      select 1
        from public.profiles p
       where p.user_id = auth.uid()
         and p.plan = 'pro'
         and (p.pro_until is null or p.pro_until > pg_catalog.now())
    );
$$;

comment on function public.is_pro() is
  'Returns true for the designated app owner or an authenticated user with an active PRO plan.';
