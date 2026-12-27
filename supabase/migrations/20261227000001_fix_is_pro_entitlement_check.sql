create or replace function public.is_pro()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
     where p.user_id = auth.uid()
       and p.plan = 'pro'
       and (p.pro_until is null or p.pro_until > pg_catalog.now())
  );
$$;

comment on function public.is_pro() is
  'Returns true only when the authenticated user has an active PRO plan in their own profile.';
