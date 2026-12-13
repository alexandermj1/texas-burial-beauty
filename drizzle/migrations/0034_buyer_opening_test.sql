create table public.buyer_opening_events (visitor uuid not null, version text not null check(version in ('classic','3d')), milestone text not null check(milestone in ('view','answer','complete')), created_at timestamptz not null default now(), primary key(visitor,milestone));
grant select,insert on public.buyer_opening_events to service_role;
alter table public.buyer_opening_events enable row level security;
create policy service_results on public.buyer_opening_events for select to service_role using (true);
create function public.record_buyer_opening(p_visitor uuid,p_version text,p_milestone text) returns void language sql security definer set search_path = '' as $$
insert into public.buyer_opening_events(visitor,version,milestone) select p_visitor,p_version,m from unnest(array['view','answer','complete']) with ordinality as t(m,n) where n <= array_position(array['view','answer','complete'],p_milestone) on conflict do nothing;
$$;
revoke execute on function public.record_buyer_opening(uuid,text,text) from public;
grant execute on function public.record_buyer_opening(uuid,text,text) to anon, authenticated, service_role;
create view public.buyer_opening_results with (security_invoker=true) as select version,count(*) filter(where milestone='view') as visitors,count(*) filter(where milestone='answer') as answered,count(*) filter(where milestone='complete') as completed,round(100.0*count(*) filter(where milestone='complete')/nullif(count(*) filter(where milestone='view'),0),2) as completion_percent from public.buyer_opening_events group by version;
grant select on public.buyer_opening_results to service_role;