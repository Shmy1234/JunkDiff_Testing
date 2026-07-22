create extension if not exists pgcrypto;

create type public.review_status as enum ('queued','analyzing','completed','skipped','failed');
create type public.risk_level as enum ('low','medium','high','critical');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  github_login text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.installations (
  id bigint primary key,
  account_login text not null,
  account_type text not null check (account_type in ('User','Organization')),
  repository_selection text not null check (repository_selection in ('all','selected')),
  suspended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.installation_members (
  installation_id bigint not null references public.installations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (installation_id, user_id)
);

create table public.repositories (
  id bigint primary key,
  installation_id bigint not null references public.installations(id) on delete cascade,
  owner text not null,
  name text not null,
  full_name text not null unique,
  is_private boolean not null,
  default_branch text not null,
  synced_at timestamptz not null default now()
);

create table public.pull_requests (
  id bigint primary key,
  repository_id bigint not null references public.repositories(id) on delete cascade,
  number integer not null,
  title text not null,
  author_login text not null,
  head_sha text not null,
  head_ref text not null,
  base_ref text not null,
  state text not null,
  html_url text not null,
  updated_at timestamptz not null,
  unique (repository_id, number)
);

create table public.webhook_deliveries (
  id text primary key,
  event text not null,
  received_at timestamptz not null default now()
);

create table public.review_jobs (
  id uuid primary key default gen_random_uuid(),
  pull_request_id bigint not null references public.pull_requests(id) on delete cascade,
  head_sha text not null,
  status public.review_status not null default 'queued',
  attempts integer not null default 0,
  safe_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pull_request_id, head_sha)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.review_jobs(id) on delete cascade,
  summary text not null,
  risk_level public.risk_level not null,
  files_changed integer not null,
  additions integer not null,
  deletions integer not null,
  tests_changed boolean not null,
  signal_count integer not null,
  github_summary_comment_id bigint,
  completed_at timestamptz not null default now()
);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  category text not null,
  severity text not null,
  confidence numeric not null check (confidence between 0 and 1),
  file_path text not null,
  line integer not null,
  title text not null,
  explanation text not null,
  impact text not null,
  suggestion text not null
);

create index repositories_installation_idx on public.repositories(installation_id);
create index pull_requests_repository_idx on public.pull_requests(repository_id, updated_at desc);
create index review_jobs_status_idx on public.review_jobs(status, created_at);
create index findings_review_idx on public.findings(review_id);

alter table public.profiles enable row level security;
alter table public.installations enable row level security;
alter table public.installation_members enable row level security;
alter table public.repositories enable row level security;
alter table public.pull_requests enable row level security;
alter table public.webhook_deliveries enable row level security;
alter table public.review_jobs enable row level security;
alter table public.reviews enable row level security;
alter table public.findings enable row level security;

create or replace function public.can_access_installation(target bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.installation_members m where m.installation_id = target and m.user_id = auth.uid());
$$;

create policy "profiles self" on public.profiles for select using (id = auth.uid());
create policy "members self" on public.installation_members for select using (user_id = auth.uid());
create policy "installations members" on public.installations for select using (public.can_access_installation(id));
create policy "repositories members" on public.repositories for select using (public.can_access_installation(installation_id));
create policy "prs members" on public.pull_requests for select using (exists(select 1 from public.repositories r where r.id = repository_id and public.can_access_installation(r.installation_id)));
create policy "jobs members" on public.review_jobs for select using (exists(select 1 from public.pull_requests p join public.repositories r on r.id=p.repository_id where p.id=pull_request_id and public.can_access_installation(r.installation_id)));
create policy "reviews members" on public.reviews for select using (exists(select 1 from public.review_jobs j join public.pull_requests p on p.id=j.pull_request_id join public.repositories r on r.id=p.repository_id where j.id=job_id and public.can_access_installation(r.installation_id)));
create policy "findings members" on public.findings for select using (exists(select 1 from public.reviews v join public.review_jobs j on j.id=v.job_id join public.pull_requests p on p.id=j.pull_request_id join public.repositories r on r.id=p.repository_id where v.id=review_id and public.can_access_installation(r.installation_id)));
