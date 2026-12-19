-- Keep-alive health check for anon callers (tables are revoked from anon),
-- plus atomic RPCs for saving month income/savings and reordering bills/categories.

create or replace function public.keep_alive()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select true
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

create or replace function public.save_month_meta(
  p_month_id uuid,
  p_savings numeric(12,2),
  p_income jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.months
  set savings = p_savings
  where id = p_month_id;

  if not found then
    raise exception 'Unknown month.';
  end if;

  delete from public.income_entries
  where month_id = p_month_id;

  insert into public.income_entries (month_id, label, amount, is_recurring, sort_order)
  select
    p_month_id,
    entry->>'label',
    (entry->>'amount')::numeric(12,2),
    (entry->>'is_recurring')::boolean,
    (ord - 1)::int
  from jsonb_array_elements(coalesce(p_income, '[]'::jsonb)) with ordinality as t(entry, ord);
end;
$$;

revoke all on function public.save_month_meta(uuid, numeric, jsonb) from public, anon;
grant execute on function public.save_month_meta(uuid, numeric, jsonb) to authenticated;

create or replace function public.reorder_bills(p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.bills b
  set sort_order = ord.pos::int
  from unnest(p_ids) with ordinality as ord(id, pos)
  where b.id = ord.id;
$$;

revoke all on function public.reorder_bills(uuid[]) from public, anon;
grant execute on function public.reorder_bills(uuid[]) to authenticated;

create or replace function public.reorder_categories(p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.categories c
  set sort_order = ord.pos::int
  from unnest(p_ids) with ordinality as ord(id, pos)
  where c.id = ord.id;
$$;

revoke all on function public.reorder_categories(uuid[]) from public, anon;
grant execute on function public.reorder_categories(uuid[]) to authenticated;
