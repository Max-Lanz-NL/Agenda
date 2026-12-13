-- Keep revision and ownership controlled by the database.
revoke insert, update on public.workspaces from authenticated;
grant insert (user_id, data), update (data) on public.workspaces to authenticated;
