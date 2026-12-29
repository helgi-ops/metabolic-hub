-- Ferðaæfing: aðgangur fyrir prófunarhóp (docs/heimaaefing-lysing.md, kafli 2, nr. 4).
-- Þjálfarar og admin hafa alltaf aðgang (athugað í kóða). Iðkendur fá aðgang
-- þegar admin, eða þjálfari á sömu stöð, kveikir á rofanum á Stöðin-síðunni.
-- Sama mynstur og nutrition_coaching. Notendur geta ekki breytt dálkinum sjálfir
-- (authenticated hefur aðeins UPDATE á full_name í profiles).

alter table public.profiles
  add column if not exists can_use_travel boolean not null default false;

create or replace function public.set_travel_access(member uuid, enabled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (
    public.is_admin()
    or (public.current_user_role()::text = 'coach' and public.shares_my_station(member))
  ) then
    raise exception 'not authorized';
  end if;
  update public.profiles set can_use_travel = enabled where id = member;
end;
$$;

revoke all on function public.set_travel_access(uuid, boolean) from public, anon;
grant execute on function public.set_travel_access(uuid, boolean) to authenticated;
