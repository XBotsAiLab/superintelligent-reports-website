create or replace function public.sync_settings_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set
    email = new.email,
    full_name = left(coalesce(new.raw_user_meta_data->>'full_name', full_name), 120),
    company = left(coalesce(new.raw_user_meta_data->>'company', company), 160),
    title = left(coalesce(new.raw_user_meta_data->>'title', title), 120),
    country = left(coalesce(new.raw_user_meta_data->>'country', country), 100)
  where id = new.id;
  if old.email is distinct from new.email and old.email_confirmed_at is not null and new.email_confirmed_at is not null then
    update public.purchases set email = lower(new.email) where email = lower(old.email);
  end if;
  return new;
end;
$$;
revoke all on function public.sync_settings_profile() from public, anon, authenticated;
create or replace trigger sync_settings_profile after update of raw_user_meta_data, email on auth.users
for each row when (old.raw_user_meta_data is distinct from new.raw_user_meta_data or old.email is distinct from new.email)
execute function public.sync_settings_profile();
