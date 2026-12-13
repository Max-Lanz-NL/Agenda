alter table public.workspaces add column if not exists revision bigint not null default 1;
alter table public.workspaces add column if not exists updated_at timestamptz not null default now();

create or replace function public.agenda_workspace_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists workspace_revision on public.workspaces;
create trigger workspace_revision before update on public.workspaces
  for each row execute function public.agenda_workspace_revision();
revoke all on function public.agenda_workspace_revision() from public,anon,authenticated;
