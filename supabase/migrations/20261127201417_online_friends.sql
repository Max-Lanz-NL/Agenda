create table public.friend_invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  expires_at timestamptz not null default now() + interval '7 days'
);
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  first_id uuid not null references auth.users on delete cascade,
  second_id uuid not null references auth.users on delete cascade,
  first_name text not null,
  second_name text not null,
  first_paused boolean not null default true,
  second_paused boolean not null default true,
  first_calendars jsonb not null default '[]',
  second_calendars jsonb not null default '[]',
  check (first_id < second_id),
  unique(first_id, second_id)
);
alter table public.friend_invitations enable row level security;
alter table public.friendships enable row level security;
revoke all on public.friend_invitations, public.friendships from public, anon, authenticated;
grant select, insert, update, delete on public.friend_invitations, public.friendships to service_role;

create function public.agenda_friend_action(actor uuid, action text, target uuid, label text, paused boolean, calendars jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  invitation public.friend_invitations%rowtype;
  friend public.friendships%rowtype;
  result uuid;
begin
  perform pg_advisory_xact_lock(781426902);
  if action = 'invite' then
    if char_length(label) not between 1 and 60 then raise exception 'Invalid name'; end if;
    delete from public.friend_invitations where owner_id = actor and expires_at <= now();
    insert into public.friend_invitations(owner_id,name) values(actor,label)
      on conflict(owner_id) do update set name=excluded.name returning id into result;
    return jsonb_build_object('id',result);
  end if;
  if action = 'accept' then
    select * into invitation from public.friend_invitations where id=target and owner_id<>actor and expires_at>now();
    if not found then raise exception 'Invitation unavailable'; end if;
    if char_length(label) not between 1 and 60 then raise exception 'Invalid name'; end if;
    insert into public.friendships(first_id,second_id,first_name,second_name)
    values(least(actor,invitation.owner_id),greatest(actor,invitation.owner_id),
      case when actor<invitation.owner_id then label else invitation.name end,
      case when actor<invitation.owner_id then invitation.name else label end)
    on conflict(first_id,second_id) do update set first_id=excluded.first_id returning id into result;
    delete from public.friend_invitations where id=target;
    return jsonb_build_object('id',result);
  end if;
  if action = 'revoke' then
    delete from public.friend_invitations where id=target and owner_id=actor;
    return '{}'::jsonb;
  end if;
  select * into friend from public.friendships where id=target and actor in (first_id,second_id);
  if not found then raise exception 'Friend unavailable'; end if;
  if action='remove' then delete from public.friendships where id=target; return '{}'::jsonb; end if;
  if action='share' and paused is not null and jsonb_typeof(calendars)='array' and jsonb_array_length(calendars)<=100 then
    if friend.first_id=actor then
      update public.friendships set first_paused=paused,first_calendars=calendars where id=target;
    else
      update public.friendships set second_paused=paused,second_calendars=calendars where id=target;
    end if;
    return '{}'::jsonb;
  end if;
  raise exception 'Invalid action';
end $$;
revoke all on function public.agenda_friend_action(uuid,text,uuid,text,boolean,jsonb) from public,anon,authenticated;
grant execute on function public.agenda_friend_action(uuid,text,uuid,text,boolean,jsonb) to service_role;
create function public.agenda_friend_propose(actor uuid, friendship uuid, requested_day date, requested_start time, requested_end time, note text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  edge public.friendships%rowtype;
  owner uuid;
  own_calendars jsonb;
  other_calendars jsonb;
  payload jsonb;
  share_token uuid;
  result text;
  label text;
begin
  perform pg_advisory_xact_lock(781426902);
  select * into edge from public.friendships where id=friendship and actor in (first_id,second_id);
  if not found or edge.first_paused or edge.second_paused then return 'unavailable'; end if;
  owner := case when edge.first_id=actor then edge.second_id else edge.first_id end;
  own_calendars := case when edge.first_id=actor then edge.first_calendars else edge.second_calendars end;
  other_calendars := case when edge.first_id=actor then edge.second_calendars else edge.first_calendars end;
  if requested_day < current_date or requested_day >= current_date + 35 then return 'unavailable'; end if;
  if not exists(select 1 from public.workspaces where user_id=owner)
     or not exists(select 1 from public.workspaces where user_id=actor) then return 'unavailable'; end if;
  select coalesce(jsonb_agg((event->>'start') || ' – ' || (event->>'end')), '[]'::jsonb) into payload
    from public.workspaces w cross join lateral jsonb_array_elements(w.data->'events') event
    where w.user_id in (actor,owner) and event->>'day'=requested_day::text
      and (case when w.user_id=actor then own_calendars else other_calendars end) ? (event->>'calendar')
      and event->>'start' ~ '^[0-9]{2}:[0-9]{2}$' and event->>'end' ~ '^[0-9]{2}:[0-9]{2}$';
  label := case when edge.first_id=actor then edge.first_name else edge.second_name end;
  insert into public.availability_links(user_id,name,expires_at,slots)
    values(owner,'Vriendenvoorstel',now()+interval '1 minute',jsonb_build_array(
      jsonb_build_object('day',requested_day::text,'busy',true,'slots',payload))) returning token into share_token;
  result := public.agenda_propose(actor,label,share_token,requested_day,requested_start,requested_end,note);
  delete from public.availability_links where token=share_token;
  return result;
end $$;
revoke all on function public.agenda_friend_propose(uuid,uuid,date,time,time,text) from public,anon,authenticated;
grant execute on function public.agenda_friend_propose(uuid,uuid,date,time,time,text) to service_role;
grant select, insert, delete on public.availability_links to service_role;
