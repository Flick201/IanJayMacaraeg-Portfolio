-- =====================================================================
--  Portfolio inbox: database setup for Supabase (run once in the SQL editor)
--
--  What this creates
--    public.messages   every contact-form message (status: new / read / replied / archived)
--    public.admins     the people allowed to read the inbox
--    public.is_admin() helper used by the security rules
--
--  Security model
--    * Row Level Security is ON for both tables.
--    * The public (anon) role has NO access at all. Messages are written only by the
--      `submit-message` Edge Function, which checks Cloudflare Turnstile first and then
--      inserts with the service role.
--    * Only users listed in public.admins can read, update or delete messages.
--  Safe to re-run: every statement is idempotent.
-- =====================================================================

create table if not exists public.messages (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    name        text not null check (char_length(name)    between 1 and 100),
    email       text not null check (char_length(email)   between 3 and 150
                                     and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    subject     text check (char_length(subject) <= 150),
    message     text not null check (char_length(message) between 1 and 3000),
    status      text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
    source      text not null default 'contact-form',
    admin_note  text check (char_length(admin_note) <= 2000),
    ip_hash     text
);

create index if not exists messages_created_idx  on public.messages (created_at desc);
create index if not exists messages_status_idx   on public.messages (status);
create index if not exists messages_iphash_idx   on public.messages (ip_hash, created_at desc);

create table if not exists public.admins (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

alter table public.messages enable row level security;
alter table public.admins   enable row level security;

-- Is the signed-in user an admin?  (security definer so it can read public.admins)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists messages_touch_updated_at on public.messages;
create trigger messages_touch_updated_at
    before update on public.messages
    for each row execute function public.touch_updated_at();

-- ---------- policies (admins only) ----------
drop policy if exists "admins read messages"   on public.messages;
drop policy if exists "admins update messages" on public.messages;
drop policy if exists "admins delete messages" on public.messages;
drop policy if exists "admin reads own row"    on public.admins;

create policy "admins read messages"   on public.messages for select to authenticated using (public.is_admin());
create policy "admins update messages" on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete messages" on public.messages for delete to authenticated using (public.is_admin());
create policy "admin reads own row"    on public.admins   for select to authenticated using (user_id = auth.uid());

-- ---------- table privileges ----------
revoke all on public.messages from anon, authenticated;
revoke all on public.admins   from anon, authenticated;
grant select, update, delete on public.messages to authenticated;
grant select                 on public.admins   to authenticated;

-- ---------- live updates for the admin inbox ----------
do $$
begin
    alter publication supabase_realtime add table public.messages;
exception
    when duplicate_object then null;   -- already added
end
$$;

-- ---------- keep-awake ping ----------
-- Called twice a week by .github/workflows/keep-supabase-awake.yml so the free project is not paused.
create or replace function public.ping()
returns timestamptz
language sql
stable
as $$ select now(); $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

-- =====================================================================
--  AFTER you have created your admin user (Authentication > Users > Add user),
--  run this once, with your admin e-mail:
--
--    insert into public.admins (user_id)
--    select id from auth.users where email = 'YOUR-ADMIN-EMAIL'
--    on conflict do nothing;
-- =====================================================================
