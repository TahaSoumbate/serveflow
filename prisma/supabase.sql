-- Run after migrations in a dedicated Supabase project. Keep private
-- Realtime channels denied to anon/authenticated clients. Server subscribes.
create or replace function public.serveflow_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare rowdata jsonb; prefix text;
begin
 rowdata := case when TG_OP = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
 prefix := 'sf:' || coalesce(rowdata->>'businessId',rowdata->>'id') || ':';
 perform realtime.send('{}'::jsonb,'change',prefix || 'staff',true);
 if TG_TABLE_NAME='orders' then
 perform realtime.send('{}'::jsonb,'change',prefix || 'order:' || (rowdata->>'id'),true);
 elsif TG_TABLE_NAME in ('products','product_images','product_options','categories','businesses','business_settings','promotions') then
 perform realtime.send('{}'::jsonb,'change',prefix || 'menu',true);
 end if;
 return null;
end; $$;
revoke all on function public.serveflow_change() from public;
do $$ declare tab text;
begin
 for tab in select tablename from pg_tables where schemaname='public' loop
 execute format('alter table public.%I enable row level security',tab);
 execute format('revoke all on table public.%I from anon, authenticated',tab);
 if tab in ('orders','products','product_images','product_options','categories','businesses','business_settings','promotions','ingredients','reservations','customers','user_roles','role_permissions') then
 execute format('create or replace trigger sf_change after insert or update or delete on public.%I for each row execute function public.serveflow_change()',tab);
 end if;
 end loop;
end; $$;
