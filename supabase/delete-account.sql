begin;

create schema if not exists private;

create or replace function private.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null or not exists (
    select 1 from auth.sessions
    where user_id = current_user_id
      and id = nullif(auth.jwt() ->> 'session_id', '')::uuid
  ) then
    raise exception 'Sign in before deleting your account.' using errcode = '42501';
  end if;

  delete from auth.users where id = current_user_id;
end;
$$;

revoke all on function private.delete_own_account() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.delete_own_account() to authenticated;

create or replace function public.delete_account()
returns void
language sql
security invoker
set search_path = ''
as $$ select private.delete_own_account(); $$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

notify pgrst, 'reload schema';

commit;
