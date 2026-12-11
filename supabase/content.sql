-- =====================================================================
--  Portfolio content you can edit from the admin page (videos + web projects)
--  Run once in the Supabase SQL editor, after schema.sql. Safe to re-run.
-- =====================================================================

-- ---------- tables ----------
create table if not exists public.videos (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    title       text not null check (char_length(title) between 1 and 120),
    descr       text not null default '' check (char_length(descr) <= 300),
    youtube_url text not null check (youtube_url ~* '^https://(www\.)?(youtube\.com|youtu\.be)/'),
    orient      text not null default 'portrait' check (orient in ('portrait', 'landscape')),
    thumb_url   text check (thumb_url is null or char_length(thumb_url) <= 500),
    featured    boolean not null default false,   -- shown on the home page
    published   boolean not null default true,
    sort        integer not null default 0
);

create table if not exists public.web_projects (
    id          uuid primary key default gen_random_uuid(),
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    kind        text not null default 'template' check (kind in ('system', 'template')),
    name        text not null check (char_length(name) between 1 and 100),
    niche       text not null default '' check (char_length(niche) <= 80),      -- small tag above the title
    blurb       text not null default '' check (char_length(blurb) <= 400),
    chips       text[] not null default '{}' check (cardinality(chips) <= 8),
    stack       text check (stack is null or char_length(stack) <= 80),         -- e.g. React · TypeScript · Vite
    live_url    text not null check (char_length(live_url) between 1 and 500),
    source_url  text check (source_url is null or char_length(source_url) <= 500),
    image_url   text check (image_url is null or char_length(image_url) <= 500),
    image_sm_url text check (image_sm_url is null or char_length(image_sm_url) <= 500),
    featured    boolean not null default false,   -- shown on the home page
    published   boolean not null default true,
    sort        integer not null default 0
);

create index if not exists videos_sort_idx on public.videos (sort);
create index if not exists web_projects_sort_idx on public.web_projects (sort);

drop trigger if exists videos_touch on public.videos;
create trigger videos_touch before update on public.videos for each row execute function public.touch_updated_at();
drop trigger if exists web_projects_touch on public.web_projects;
create trigger web_projects_touch before update on public.web_projects for each row execute function public.touch_updated_at();

-- ---------- row level security ----------
alter table public.videos enable row level security;
alter table public.web_projects enable row level security;

drop policy if exists "public reads published videos" on public.videos;
create policy "public reads published videos" on public.videos for select to anon, authenticated using (published);
drop policy if exists "admins manage videos" on public.videos;
create policy "admins manage videos" on public.videos for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public reads published web projects" on public.web_projects;
create policy "public reads published web projects" on public.web_projects for select to anon, authenticated using (published);
drop policy if exists "admins manage web projects" on public.web_projects;
create policy "admins manage web projects" on public.web_projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.videos, public.web_projects from anon, authenticated;
grant select on public.videos, public.web_projects to anon;
grant select, insert, update, delete on public.videos, public.web_projects to authenticated;

-- ---------- picture storage ----------
-- Public bucket (pictures are shown on the site); only admins may add, replace or delete files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins upload portfolio pictures" on storage.objects;
create policy "admins upload portfolio pictures" on storage.objects for insert to authenticated with check (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "admins replace portfolio pictures" on storage.objects;
create policy "admins replace portfolio pictures" on storage.objects for update to authenticated using (bucket_id = 'portfolio' and public.is_admin()) with check (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "admins delete portfolio pictures" on storage.objects;
create policy "admins delete portfolio pictures" on storage.objects for delete to authenticated using (bucket_id = 'portfolio' and public.is_admin());

-- live updates in the admin page
do $$ begin
    alter publication supabase_realtime add table public.videos;
exception when duplicate_object then null; end $$;
do $$ begin
    alter publication supabase_realtime add table public.web_projects;
exception when duplicate_object then null; end $$;
