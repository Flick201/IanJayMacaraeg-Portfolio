-- Apply after schema.sql. Intentionally adds no rows or public files.
begin;
create table if not exists public.credentials (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  issuer text not null check (char_length(btrim(issuer)) between 1 and 100),
  issued_on date,
  verify_url text check (verify_url is null or (length(verify_url) <= 1500 and verify_url ~ '^https://[^[:space:]]+$')),
  file_path text unique check (file_path is null or file_path ~ '^[0-9a-f-]{36}\.(pdf|jpg|png)$'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check (file_path is not null or verify_url is not null)
);
alter table public.credentials enable row level security;
revoke all privileges on table public.credentials from anon, authenticated;
grant select on public.credentials to anon, authenticated;
grant insert, update on public.credentials to authenticated;
drop policy if exists credentials_public_read on public.credentials;
create policy credentials_public_read on public.credentials for select to anon, authenticated using (published);
drop policy if exists credentials_admin_read on public.credentials;
create policy credentials_admin_read on public.credentials for select to authenticated using (public.is_admin());
drop policy if exists credentials_admin_insert on public.credentials;
create policy credentials_admin_insert on public.credentials for insert to authenticated with check (public.is_admin() and not published);
drop policy if exists credentials_admin_update on public.credentials;
create policy credentials_admin_update on public.credentials for update to authenticated using (public.is_admin()) with check (public.is_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-credentials','portfolio-credentials',false,5242880,array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists credentials_published_files on storage.objects;
create policy credentials_published_files on storage.objects for select to anon, authenticated using
  (bucket_id='portfolio-credentials' and exists(select 1 from public.credentials as c where c.published and c.file_path=storage.objects.name));
drop policy if exists credentials_admin_read_files on storage.objects;
create policy credentials_admin_read_files on storage.objects for select to authenticated using (bucket_id='portfolio-credentials' and public.is_admin());
drop policy if exists credentials_admin_upload_files on storage.objects;
create policy credentials_admin_upload_files on storage.objects for insert to authenticated with check
  (bucket_id='portfolio-credentials' and public.is_admin() and name ~ '^[0-9a-f-]{36}\.(pdf|jpg|png)$');
drop policy if exists credentials_admin_clean_upload on storage.objects;
create policy credentials_admin_clean_upload on storage.objects for delete to authenticated using
  (bucket_id='portfolio-credentials' and public.is_admin() and not exists (select 1 from public.credentials c where c.file_path=storage.objects.name));
commit;