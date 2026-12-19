create table if not exists site_settings (
  key text primary key,
  value text
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  tags text[] not null default '{}',
  media text,
  color text,
  url text,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  tags text[] not null default '{}',
  price text,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  project_type text,
  budget text,
  timeline text,
  message text,
  status text not null default 'unread',
  created_at timestamptz not null default now()
);

create table if not exists analytics (
  id bigint generated always as identity primary key,
  page text,
  created_at timestamptz not null default now()
);

alter table analytics add column if not exists ref text;
alter table analytics add column if not exists session text;
alter table projects add column if not exists url text;
alter table projects add column if not exists slug text;
alter table projects add column if not exists client text;
alter table projects add column if not exists year text;
alter table projects add column if not exists challenge text;
alter table projects add column if not exists solution text;
alter table projects add column if not exists results text[];
create unique index if not exists projects_slug_key on projects (slug) where slug is not null;
alter table projects drop constraint if exists projects_case_valid;
alter table projects add constraint projects_case_valid check (
  (slug is null or (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80))
  and (client is null or char_length(client) <= 100)
  and (year is null or char_length(year) <= 20)
  and (challenge is null or char_length(challenge) <= 2000)
  and (solution is null or char_length(solution) <= 2000)
  and (results is null or (cardinality(results) <= 10 and char_length(array_to_string(results, E'\n')) <= 1500))
) not valid;
alter table services add column if not exists price text;
alter table inquiries add column if not exists notes text;

alter table site_settings enable row level security;
alter table projects enable row level security;
alter table services enable row level security;
alter table inquiries enable row level security;
alter table analytics enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

drop policy if exists site_settings_anon_select on site_settings;
create policy site_settings_anon_select on site_settings for select to anon, authenticated using (true);
drop policy if exists site_settings_auth_all on site_settings;
create policy site_settings_auth_all on site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists projects_anon_select on projects;
create policy projects_anon_select on projects for select to anon, authenticated using (visible = true);
drop policy if exists projects_auth_all on projects;
create policy projects_auth_all on projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists services_anon_select on services;
create policy services_anon_select on services for select to anon, authenticated using (visible = true);
drop policy if exists services_auth_all on services;
create policy services_auth_all on services for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists inquiries_anon_insert on inquiries;
create policy inquiries_anon_insert on inquiries for insert to anon with check (
  status = 'unread'
  and char_length(name) between 1 and 100
  and char_length(email) between 1 and 254
  and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  and char_length(project_type) between 1 and 100
  and char_length(budget) between 1 and 100
  and char_length(timeline) between 1 and 100
  and char_length(message) between 1 and 5000
  and notes is null
);
drop policy if exists inquiries_auth_select on inquiries;
create policy inquiries_auth_select on inquiries for select to authenticated using (public.is_admin());
drop policy if exists inquiries_auth_update on inquiries;
create policy inquiries_auth_update on inquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists inquiries_auth_delete on inquiries;
create policy inquiries_auth_delete on inquiries for delete to authenticated using (public.is_admin());

drop policy if exists analytics_anon_insert on analytics;
create policy analytics_anon_insert on analytics for insert to anon with check (
  (page ~ '^(index|projects|services|about|contact|feedback|privacy)\.html$' or page ~ '^projects/[a-z0-9]+(-[a-z0-9]+)*\.html$')
  and created_at between now() - interval '1 day' and now() + interval '1 day'
);
drop policy if exists analytics_auth_select on analytics;
create policy analytics_auth_select on analytics for select to authenticated using (public.is_admin());

alter table inquiries alter column status set default 'unread';
alter table inquiries drop constraint if exists inquiries_name_len;
alter table inquiries add constraint inquiries_name_len check (char_length(name) <= 100) not valid;
alter table inquiries drop constraint if exists inquiries_email_len;
alter table inquiries add constraint inquiries_email_len check (char_length(email) <= 254) not valid;
alter table inquiries drop constraint if exists inquiries_message_len;
alter table inquiries add constraint inquiries_message_len check (char_length(message) <= 5000) not valid;
alter table inquiries drop constraint if exists inquiries_notes_len;
alter table inquiries add constraint inquiries_notes_len check (notes is null or char_length(notes) <= 2000) not valid;
alter table inquiries drop constraint if exists inquiries_status_valid;
alter table inquiries add constraint inquiries_status_valid check (status in ('unread','read','replied','won','lost')) not valid;
alter table inquiries drop constraint if exists inquiries_project_type_len;
alter table inquiries add constraint inquiries_project_type_len check (char_length(project_type) <= 100) not valid;
alter table inquiries drop constraint if exists inquiries_budget_len;
alter table inquiries add constraint inquiries_budget_len check (char_length(budget) <= 100) not valid;
alter table inquiries drop constraint if exists inquiries_timeline_len;
alter table inquiries add constraint inquiries_timeline_len check (char_length(timeline) <= 100) not valid;
alter table inquiries drop constraint if exists inquiries_email_format;
alter table inquiries add constraint inquiries_email_format check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') not valid;
alter table analytics drop constraint if exists analytics_page_len;
alter table analytics add constraint analytics_page_len check (char_length(page) <= 100) not valid;
alter table analytics drop constraint if exists analytics_page_valid;
alter table analytics add constraint analytics_page_valid check (page ~ '^(index|projects|services|about|contact|feedback|privacy)\.html$' or page ~ '^projects/[a-z0-9]+(-[a-z0-9]+)*\.html$') not valid;
alter table analytics drop constraint if exists analytics_ref_len;
alter table analytics add constraint analytics_ref_len check (ref is null or char_length(ref) <= 100) not valid;
alter table analytics drop constraint if exists analytics_session_len;
alter table analytics add constraint analytics_session_len check (session is null or char_length(session) <= 40) not valid;
create index if not exists analytics_created_at_idx on analytics (created_at);

create or replace function public.analytics_summary(days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(days, 365)));
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'views', (select count(*) from analytics where created_at >= since),
    'visits', (select count(distinct session) from analytics where created_at >= since and session is not null),
    'inquiries', (select count(*) from inquiries where created_at >= since),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', g.d::date, 'views', coalesce(c.n, 0)) order by g.d)
      from generate_series(since::date, now()::date, interval '1 day') as g(d)
      left join (select created_at::date as day, count(*) as n from analytics where created_at >= since group by 1) c on c.day = g.d::date
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('page', t.page, 'views', t.n))
      from (select page, count(*) as n from analytics where created_at >= since group by page order by n desc limit 8) t
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', t.ref, 'visits', t.n))
      from (select ref, count(*) as n from analytics where created_at >= since and ref is not null group by ref order by n desc limit 8) t
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.analytics_summary(integer) from public, anon;
grant execute on function public.analytics_summary(integer) to authenticated;

insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do update set public = true;

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'media');
drop policy if exists media_auth_insert on storage.objects;
create policy media_auth_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
drop policy if exists media_auth_update on storage.objects;
create policy media_auth_update on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists media_auth_delete on storage.objects;
create policy media_auth_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

alter table services add column if not exists icon_url text;
alter table services add column if not exists cinema_url text;

alter table projects add column if not exists featured boolean not null default false;

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  company text not null default '',
  quote text not null,
  rating smallint not null default 5,
  project text,
  status text not null default 'approved',
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table testimonials enable row level security;

alter table testimonials drop constraint if exists testimonials_rating_range;
alter table testimonials add constraint testimonials_rating_range check (rating between 1 and 5);
alter table testimonials drop constraint if exists testimonials_status_valid;
alter table testimonials add constraint testimonials_status_valid check (status in ('pending','approved','hidden'));
alter table testimonials drop constraint if exists testimonials_name_len;
alter table testimonials add constraint testimonials_name_len check (char_length(name) between 1 and 100);
alter table testimonials drop constraint if exists testimonials_role_len;
alter table testimonials add constraint testimonials_role_len check (char_length(role) <= 100);
alter table testimonials drop constraint if exists testimonials_company_len;
alter table testimonials add constraint testimonials_company_len check (char_length(company) <= 100);
alter table testimonials drop constraint if exists testimonials_quote_len;
alter table testimonials add constraint testimonials_quote_len check (char_length(quote) between 1 and 1000);
alter table testimonials drop constraint if exists testimonials_project_len;
alter table testimonials add constraint testimonials_project_len check (project is null or char_length(project) <= 100);

drop policy if exists testimonials_anon_select on testimonials;
create policy testimonials_anon_select on testimonials for select to anon, authenticated using (status = 'approved');
drop policy if exists testimonials_auth_all on testimonials;
create policy testimonials_auth_all on testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists testimonials_anon_insert on testimonials;
create policy testimonials_anon_insert on testimonials for insert to anon with check (
  status = 'pending'
  and featured = false
  and sort_order = 0
  and rating between 1 and 5
  and char_length(name) between 1 and 100
  and char_length(role) <= 100
  and char_length(company) <= 100
  and char_length(quote) between 1 and 1000
  and (project is null or char_length(project) <= 100)
);

notify pgrst, 'reload schema';
