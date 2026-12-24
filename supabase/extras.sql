-- =====================================================================
--  Gallery pictures, testimonials and visit statistics
--  Run once in the Supabase SQL editor, after schema.sql and content.sql. Safe to re-run.
-- =====================================================================

-- ---------- gallery pictures (2D art, photography, graphics, logos, certificates) ----------
create table if not exists public.gallery_items (
    id           uuid primary key default gen_random_uuid(),
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now(),
    category     text not null check (category in ('art', 'photo', 'graphic', 'logo', 'cert')),
    title        text not null check (char_length(title) between 1 and 100),
    alt          text not null default '' check (char_length(alt) <= 200),   -- picture description for screen readers
    image_url    text not null check (char_length(image_url) between 1 and 500),   -- large (opens in the viewer)
    image_md_url text not null check (char_length(image_md_url) between 1 and 500), -- card picture
    image_sm_url text not null check (char_length(image_sm_url) between 1 and 500), -- small screens
    width        integer not null default 900 check (width between 1 and 5000),    -- size of the card picture
    height       integer not null default 900 check (height between 1 and 5000),
    wide         boolean not null default false,   -- shown as a wide card
    published    boolean not null default true,
    sort         integer not null default 0
);
create index if not exists gallery_items_sort_idx on public.gallery_items (category, sort);

-- ---------- testimonials ----------
create table if not exists public.testimonials (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    name        text not null check (char_length(name) between 1 and 80),
    role        text not null default '' check (char_length(role) <= 100),
    quote       text not null check (char_length(quote) between 1 and 700),
    published   boolean not null default true,
    sort        integer not null default 0
);
create index if not exists testimonials_sort_idx on public.testimonials (sort);

drop trigger if exists gallery_items_touch on public.gallery_items;
create trigger gallery_items_touch before update on public.gallery_items for each row execute function public.touch_updated_at();
drop trigger if exists testimonials_touch on public.testimonials;
create trigger testimonials_touch before update on public.testimonials for each row execute function public.touch_updated_at();

alter table public.gallery_items enable row level security;
alter table public.testimonials enable row level security;

drop policy if exists "public reads published gallery" on public.gallery_items;
create policy "public reads published gallery" on public.gallery_items for select to anon, authenticated using (published);
drop policy if exists "admins manage gallery" on public.gallery_items;
create policy "admins manage gallery" on public.gallery_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public reads published testimonials" on public.testimonials;
create policy "public reads published testimonials" on public.testimonials for select to anon, authenticated using (published);
drop policy if exists "admins manage testimonials" on public.testimonials;
create policy "admins manage testimonials" on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.gallery_items, public.testimonials from anon, authenticated;
grant select on public.gallery_items, public.testimonials to anon;
grant select, insert, update, delete on public.gallery_items, public.testimonials to authenticated;

do $$ begin
    alter publication supabase_realtime add table public.gallery_items;
exception when duplicate_object then null; end $$;
do $$ begin
    alter publication supabase_realtime add table public.testimonials;
exception when duplicate_object then null; end $$;

-- ---------- visit statistics (no personal data: only a counter per day, kind and label) ----------
create table if not exists public.stats (
    day   date    not null,
    kind  text    not null check (kind in ('page', 'video', 'preview')),
    label text    not null check (char_length(label) between 1 and 120),
    n     integer not null default 0,
    primary key (day, kind, label)
);
alter table public.stats enable row level security;
drop policy if exists "admins read stats" on public.stats;
create policy "admins read stats" on public.stats for select to authenticated using (public.is_admin());
revoke all on public.stats from anon, authenticated;
grant select on public.stats to authenticated;

-- Called by the public site. Only known pages, videos and projects are counted, so nobody can fill the table with junk.
create or replace function public.track(p_kind text, p_label text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare ok boolean := false;
begin
    if p_kind is null or p_label is null or char_length(p_label) not between 1 and 120 then return; end if;
    if p_kind = 'page' then ok := p_label in ('home', 'projects', 'about', 'contact', 'work/trabahofinder', 'work/learnpath', 'work/inquiry-tracker', 'work/ascendyx');
    elsif p_kind = 'video' then ok := exists (select 1 from public.videos where title = p_label);
    elsif p_kind = 'preview' then ok := exists (select 1 from public.web_projects where name = p_label);
    end if;
    if not ok then return; end if;
    insert into public.stats (day, kind, label, n) values ((now() at time zone 'Asia/Manila')::date, p_kind, p_label, 1)
    on conflict (day, kind, label) do update set n = public.stats.n + 1;
end;
$$;
revoke all on function public.track(text, text) from public;
grant execute on function public.track(text, text) to anon, authenticated;
