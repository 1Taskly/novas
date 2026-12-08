-- NodeTray: database setup. Paste into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run once on a fresh project. Review before running on a project that already has data.

-- 1) TABLES ---------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  guest_id uuid not null references public.profiles(id) on delete cascade,
  activity text not null default 'talk' check (activity in ('movies','games','questions','talk')),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (host_id <> guest_id)
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references public.profiles(id) on delete cascade,
  activity text not null default 'talk' check (activity in ('movies','games','questions','talk')),
  status text not null default 'pending' check (status in ('pending','used','cancelled')),
  expires_at timestamptz not null default (now() + interval '48 hours'),
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz,
  room_id uuid references public.rooms(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists invites_host_idx on public.invites(host_id, created_at desc);
create index if not exists rooms_host_idx on public.rooms(host_id);
create index if not exists rooms_guest_idx on public.rooms(guest_id);

-- 2) PROFILE CREATED AUTOMATICALLY AT SIGN-UP ------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) ROW LEVEL SECURITY ----------------------------------------------------

alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.invites  enable row level security;

-- Start from nothing, then grant only what the app needs.
revoke all on public.profiles, public.rooms, public.invites from anon, authenticated;
grant select on public.profiles, public.rooms, public.invites to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant update (activity, ended_at) on public.rooms to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (
  id = auth.uid()
  or exists (
    select 1 from public.rooms r
    where (r.host_id = auth.uid() and r.guest_id = profiles.id)
       or (r.guest_id = auth.uid() and r.host_id = profiles.id)
  )
);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists rooms_select on public.rooms;
create policy rooms_select on public.rooms for select to authenticated
using (auth.uid() in (host_id, guest_id));

drop policy if exists rooms_update on public.rooms;
create policy rooms_update on public.rooms for update to authenticated
using (auth.uid() in (host_id, guest_id)) with check (auth.uid() in (host_id, guest_id));

-- Hosts can see their own invitations. Nobody can insert/update/delete invites directly:
-- everything goes through the functions below.
drop policy if exists invites_select on public.invites;
create policy invites_select on public.invites for select to authenticated
using (host_id = auth.uid());

-- 4) INVITE FUNCTIONS (the one-time-use logic lives here) -------------------

-- Create an invitation: random 12-character code, expires in 48 hours, max 5 open at once.
create or replace function public.create_invite(p_activity text default 'talk')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_open int;
  v_code text;
  v_row public.invites;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_activity not in ('movies','games','questions','talk') then p_activity := 'talk'; end if;

  select count(*) into v_open from public.invites
   where host_id = v_uid and status = 'pending' and expires_at > now();
  if v_open >= 5 then raise exception 'too_many_pending'; end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    begin
      insert into public.invites (code, host_id, activity)
      values (v_code, v_uid, p_activity)
      returning * into v_row;
      exit;
    exception when unique_violation then
      null; -- extremely unlikely: try another code
    end;
  end loop;

  return jsonb_build_object('id', v_row.id, 'code', v_row.code,
                            'expires_at', v_row.expires_at, 'activity', v_row.activity);
end $$;

-- Look at an invitation without using it. Works before login so the invited person
-- can see who invited them. Reveals only the host's first name and photo.
create or replace function public.peek_invite(p_code text)
returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('valid', true,
                               'host_name', split_part(p.full_name, ' ', 1),
                               'host_avatar', p.avatar_url,
                               'activity', i.activity)
       from public.invites i
       join public.profiles p on p.id = i.host_id
      where i.code = upper(trim(p_code)) and i.status = 'pending' and i.expires_at > now()),
    jsonb_build_object('valid', false));
$$;

-- Use an invitation. The row is locked while it is checked, so if two people try the same
-- code at the same moment, only one can win. The code stops working immediately.
create or replace function public.redeem_invite(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.invites;
  v_room uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_inv from public.invites
   where code = upper(trim(p_code))
   for update;

  if not found or v_inv.status <> 'pending' or v_inv.expires_at <= now() then
    raise exception 'invalid_invite';
  end if;
  if v_inv.host_id = v_uid then raise exception 'own_invite'; end if;

  insert into public.rooms (host_id, guest_id, activity)
  values (v_inv.host_id, v_uid, v_inv.activity)
  returning id into v_room;

  update public.invites
     set status = 'used', used_by = v_uid, used_at = now(), room_id = v_room
   where id = v_inv.id;

  return v_room;
end $$;

-- Host cancels an invitation that has not been used yet.
create or replace function public.cancel_invite(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.invites set status = 'cancelled'
   where id = p_id and host_id = auth.uid() and status = 'pending';
$$;

-- Lock down who may call what.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.create_invite(text) from public, anon, authenticated;
revoke all on function public.redeem_invite(text) from public, anon, authenticated;
revoke all on function public.cancel_invite(uuid)  from public, anon, authenticated;
revoke all on function public.peek_invite(text)    from public, anon, authenticated;
grant execute on function public.create_invite(text) to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.cancel_invite(uuid)  to authenticated;
grant execute on function public.peek_invite(text)    to anon, authenticated;

-- 5) REALTIME (so the host sees the guest arrive, and activity changes sync) -

do $$ begin
  alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null; end $$;

-- 6) PROFILE PHOTOS ---------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists avatars_select on storage.objects;
create policy avatars_select on storage.objects for select to authenticated
using (bucket_id = 'avatars');

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
