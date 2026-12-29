-- Times are wall-clock times in Atlantic/Canary, just like appointments.
create table public.schedule_rules (
  id uuid primary key default gen_random_uuid(),
  professional_key text not null references public.staff_profiles(professional_key),
  title text not null check (length(btrim(title)) between 1 and 80),
  first_day date not null,
  last_day date,
  weekdays smallint[] not null,
  from_time time not null,
  to_time time not null,
  excluded_dates date[] not null default '{}',
  created_by uuid not null default auth.uid() references public.staff_profiles(id),
  check (last_day is null or last_day >= first_day),
  check (cardinality(weekdays) between 1 and 5 and weekdays <@ array[1,2,3,4,5]::smallint[]),
  check (from_time >= time '09:00' and to_time <= time '19:00' and from_time < to_time
    and mod(extract(epoch from from_time),900)=0 and mod(extract(epoch from to_time),900)=0)
);
create index schedule_rules_staff_idx on public.schedule_rules(professional_key, first_day);
create index schedule_rules_creator_idx on public.schedule_rules(created_by);
alter table public.schedule_rules enable row level security;
revoke all on public.schedule_rules from public, anon, authenticated;
grant select,insert,delete,update(excluded_dates) on public.schedule_rules to authenticated;
grant select on public.schedule_rules to service_role;
create policy manage_schedule_rules on public.schedule_rules for all to authenticated
  using ((select public.is_management()) or professional_key = (select public.current_professional_key()))
  with check ((select public.is_management()) or professional_key = (select public.current_professional_key()));
create policy own_schedule_rule_author on public.schedule_rules as restrictive for insert to authenticated
  with check (created_by = (select auth.uid()));

-- One occurrence can be released without losing concurrent exceptions.
create function public.skip_schedule_date(p_id uuid, p_day date) returns boolean
language sql security invoker set search_path = '' as $$
  with changed as (
    update public.schedule_rules r set excluded_dates=array_append(r.excluded_dates,p_day)
    where r.id=p_id and p_day>=r.first_day and (r.last_day is null or p_day<=r.last_day)
      and extract(isodow from p_day)::smallint=any(r.weekdays) and not (p_day=any(r.excluded_dates))
    returning 1
  ) select exists (select from changed);
$$;
revoke all on function public.skip_schedule_date(uuid,date) from public,anon;
grant execute on function public.skip_schedule_date(uuid,date) to authenticated;

create function public.schedule_intervals(p_day date)
returns table(professional_key text, starts_at timestamp, ends_at timestamp)
language sql stable security invoker set search_path = '' as $$
  select b.professional_key,b.starts_at,b.ends_at from public.schedule_blocks b
    where b.starts_at < p_day+1 and b.ends_at > p_day
  union all
  select r.professional_key,p_day+r.from_time,p_day+r.to_time
    from public.schedule_rules r
    where p_day>=r.first_day and (r.last_day is null or p_day<=r.last_day)
      and extract(isodow from p_day)::smallint=any(r.weekdays) and not (p_day=any(r.excluded_dates));
$$;
revoke all on function public.schedule_intervals(date) from public,anon;
grant execute on function public.schedule_intervals(date) to authenticated,service_role;

-- Preserve the existing booking logic, locks, permissions and privacy checks.
do $$
declare src text; updated text; fn text;
begin
  foreach fn in array array['booking_busy_intervals','create_public_booking','manage_customer_booking'] loop
    select pg_get_functiondef(p.oid) into strict src from pg_proc p
      where p.pronamespace='public'::regnamespace and p.proname=fn;
    if fn='manage_customer_booking' then
      updated:=replace(src,'from public.schedule_blocks b where (b.professional_key is null or b.professional_key=''nurme'') and b.starts_at<slot',
        'from public.schedule_intervals(p_date) b where (b.professional_key is null or b.professional_key=''nurme'') and b.starts_at<slot');
      updated:=replace(updated,'from public.schedule_blocks b where','from public.schedule_intervals(p_starts_at::date) b where');
      if position('public.schedule_intervals(p_date)' in updated)=0 or position('public.schedule_intervals(p_starts_at::date)' in updated)=0 then
        raise exception 'Unexpected reschedule function';
      end if;
    else
      updated:=replace(src,'from public.schedule_blocks block',
        case when fn='booking_busy_intervals' then 'from public.schedule_intervals(p_date) block'
        else 'from public.schedule_intervals(p_starts_at::date) block' end);
    end if;
    if updated=src or updated ilike '%from public.schedule_blocks %' then raise exception 'Review % before migration',fn; end if;
    execute updated;
  end loop;
end $$;

-- Existing visits may still be confirmed, annotated, completed or cancelled.
-- Only a new occupancy or a changed time must pass the guard.
create function private.check_schedule_rule() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status not in ('pending','confirmed') then return new; end if;
  if tg_op='UPDATE' and old.status in ('pending','confirmed')
    and (old.professional_key,old.starts_at,old.ends_at)=(new.professional_key,new.starts_at,new.ends_at)
    then return new;
  end if;
  if exists (select from public.schedule_intervals(new.starts_at::date) b
    where (b.professional_key is null or b.professional_key=new.professional_key)
      and new.starts_at<b.ends_at and new.ends_at>b.starts_at) then
    raise exception 'slot_unavailable' using errcode='23P01';
  end if;
  return new;
end $$;
revoke all on function private.check_schedule_rule() from public, anon, authenticated;
create trigger check_schedule_rule before insert or update of starts_at,ends_at,professional_key,status
on public.appointments for each row execute function private.check_schedule_rule();

insert into public.schedule_rules(professional_key,title,first_day,weekdays,from_time,to_time,created_by)
select professional_key,'Almuerzo',date '2027-01-01','{1,2,3,4,5}',time '13:30',time '14:30',id
from public.staff_profiles where professional_key='nurme' and is_active;
notify pgrst,'reload schema';
