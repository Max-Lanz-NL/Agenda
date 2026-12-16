create or replace function public.agenda_claim_reminder(subscription uuid,event_key text) returns boolean language sql set search_path='' as $$
  with claimed as (
    insert into public.reminder_deliveries(subscription_id,event_key) values(subscription,event_key)
    on conflict(subscription_id,event_key) do update set status='pending',claimed_at=now()
    where public.reminder_deliveries.status='failed' or (public.reminder_deliveries.status='pending' and public.reminder_deliveries.claimed_at<now()-interval '60 seconds')
    returning 1
  ) select exists(select 1 from claimed);
$$;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
-- Store REMINDER_DISPATCH_SECRET in Vault as morwin_reminder_dispatch before enabling this job.
select cron.schedule('morwin-reminders', '* * * * *', $job$
  select net.http_post(
    url := 'https://agenda-schoolpulse.vercel.app/api/reminders/dispatch',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name='morwin_reminder_dispatch' limit 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 50000
  );
  delete from public.reminder_deliveries where claimed_at < now() - interval '14 days';
$job$);
