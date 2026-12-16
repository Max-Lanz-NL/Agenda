create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null,
  keys jsonb not null,
  lead integer not null check (lead in (5,10,15,30,60)),
  details boolean not null default false,
  created_at timestamptz not null default now(),
  unique(endpoint)
);
create index on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;
grant select,insert,update,delete on public.push_subscriptions to service_role;
create table public.reminder_deliveries (
  subscription_id uuid not null references public.push_subscriptions on delete cascade,
  event_key text not null,
  status text not null default 'pending' check(status in ('pending','sent','failed')),
  claimed_at timestamptz not null default now(),
  primary key(subscription_id,event_key)
);
alter table public.reminder_deliveries enable row level security;
revoke all on public.reminder_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.reminder_deliveries to service_role;
create function public.agenda_claim_reminder(subscription uuid,event_key text) returns boolean language sql set search_path='' as $$
  with claimed as (
    insert into public.reminder_deliveries(subscription_id,event_key) values(subscription,event_key)
    on conflict(subscription_id,event_key) do update set status='pending',claimed_at=now()
    where public.reminder_deliveries.status='failed' or (public.reminder_deliveries.status='pending' and public.reminder_deliveries.claimed_at<now()-interval '5 minutes')
    returning 1
  ) select exists(select 1 from claimed);
$$;
revoke all on function public.agenda_claim_reminder(uuid,text) from public,anon,authenticated;
grant execute on function public.agenda_claim_reminder(uuid,text) to service_role;
