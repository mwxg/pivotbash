-- Check the account directly, including inserts made through the Data API.
create function public.require_confirmed_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from auth.users
    where id = new.id and email_confirmed_at is not null
  ) then
    raise exception 'Confirm your email before creating a profile'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.require_confirmed_profile_email()
from public, anon, authenticated;

create trigger profiles_require_confirmed_email
before insert on public.profiles
for each row execute function public.require_confirmed_profile_email();
