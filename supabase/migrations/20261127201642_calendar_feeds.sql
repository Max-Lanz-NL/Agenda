create table public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  calendar_id text not null,
  url_cipher text not null,
  last_synced_at timestamptz,
  unique(user_id,calendar_id)
);
alter table public.calendar_feeds enable row level security;
revoke all on public.calendar_feeds from public,anon,authenticated;
grant select,insert,update,delete on public.calendar_feeds to service_role;
