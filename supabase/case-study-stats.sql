-- Lets Insights count visits to the case study pages. Run once in the Supabase SQL Editor. Safe to run again.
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
