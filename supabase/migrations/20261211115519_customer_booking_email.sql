-- Per-reservation consent, never inferred from the client address book.
create table public.customer_email_subscriptions (
  booking_id uuid primary key references public.booking_requests(id) on delete cascade,
  email text not null check (length(email)<=254 and email ~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$'),
  consent_at timestamptz not null default now(),
  consent_version text not null default '2026-12-11',
  disabled_at timestamptz,
  unsubscribe_token text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
  revision integer not null default 0
);
create table public.customer_email_jobs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.customer_email_subscriptions(booking_id) on delete cascade,
  revision integer not null,
  kind text not null check(kind in ('confirmed','reminder','modified','cancelled')),
  snapshot jsonb not null,
  due_at timestamptz not null,
  expires_at timestamptz not null,
  status text not null default 'pending' check(status in ('pending','sending','sent','failed','uncertain','skipped')),
  attempts integer not null default 0,
  claim_id uuid,
  lease_until timestamptz,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique(booking_id,revision,kind)
);
create index customer_email_due on public.customer_email_jobs(due_at,next_attempt_at) where status='pending';
alter table public.customer_email_subscriptions enable row level security;
alter table public.customer_email_jobs enable row level security;
revoke all on public.customer_email_subscriptions,public.customer_email_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.customer_email_subscriptions,public.customer_email_jobs to service_role;

create function private.enqueue_customer_email(p_booking uuid,p_initial boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare s public.customer_email_subscriptions%rowtype; snap jsonb; first_start timestamp; last_end timestamp;
  active_count integer; total_count integer; cancelled_count integer; rev integer; event text;
begin
  select * into s from public.customer_email_subscriptions where booking_id=p_booking for update;
  if not found or s.disabled_at is not null then return; end if;
  update public.customer_email_jobs set status='skipped',last_error='La cita ha cambiado o ya no está activa.'
    where booking_id=p_booking and status='pending';
  select min(a.starts_at),max(a.ends_at),count(*),count(*) filter(where a.status='confirmed'),count(*) filter(where a.status='cancelled'),
    jsonb_build_object('name',min(c.name),'reference',min(b.reference),'services',string_agg(a.service_name,', ' order by a.starts_at,a.id),
      'startsAt',min(a.starts_at),'endsAt',max(a.ends_at))
    into first_start,last_end,total_count,active_count,cancelled_count,snap
    from public.appointments a join public.booking_requests b on b.id=a.booking_request_id join public.clients c on c.id=b.client_id
    where b.id=p_booking;
  update public.customer_email_subscriptions set revision=revision+1 where booking_id=p_booking returning revision into rev;
  -- Reassigning an appointment must never disclose another client's details.
  if exists(select 1 from public.appointments a join public.booking_requests b on b.id=a.booking_request_id where b.id=p_booking and a.client_id<>b.client_id) then return; end if;
  if total_count=0 or (active_count<>total_count and cancelled_count<>total_count) then return; end if;
  event:=case when cancelled_count=total_count then 'cancelled' when p_initial then 'confirmed' else 'modified' end;
  if event<>'cancelled' and (first_start at time zone 'Atlantic/Canary')<=now() then return; end if;
  insert into public.customer_email_jobs(booking_id,revision,kind,snapshot,due_at,expires_at)
    values(p_booking,rev,event,snap,now(),case when event='cancelled' then now()+interval '1 day' else first_start at time zone 'Atlantic/Canary' end);
  -- Bookings made inside the 24-hour window get confirmation only.
  if event<>'cancelled' and (first_start at time zone 'Atlantic/Canary')>now()+interval '24 hours' then
    insert into public.customer_email_jobs(booking_id,revision,kind,snapshot,due_at,expires_at)
      values(p_booking,rev,'reminder',snap,(first_start at time zone 'Atlantic/Canary')-interval '24 hours',first_start at time zone 'Atlantic/Canary');
  end if;
end; $$;
revoke all on function private.enqueue_customer_email(uuid,boolean) from public,anon,authenticated;

create function private.customer_email_appointment_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.booking_request_id is not null and old.booking_request_id is distinct from new.booking_request_id then
    perform private.enqueue_customer_email(old.booking_request_id);
  end if;
  if new.booking_request_id is not null and (new.starts_at,new.ends_at,new.service_name,new.status,new.client_id,new.booking_request_id) is distinct from (old.starts_at,old.ends_at,old.service_name,old.status,old.client_id,old.booking_request_id) then
    perform private.enqueue_customer_email(new.booking_request_id);
  end if;
  return new;
end; $$;
revoke all on function private.customer_email_appointment_change() from public,anon,authenticated;
create trigger customer_email_appointment_change after update of starts_at,ends_at,service_name,status,client_id,booking_request_id on public.appointments
for each row execute function private.customer_email_appointment_change();

-- Existing booking validation/overlap protections are preserved in the original RPC.
create function public.create_public_booking_with_email(
 p_request_id uuid,p_service_ids text[],p_preferred_professional text,p_starts_at timestamp,
 p_name text,p_phone text,p_notes text default '',p_waitlist boolean default false,
 p_privacy_version text default '2026-12-11',p_email_consent boolean default false,p_email text default ''
) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; addr text:=lower(trim(coalesce(p_email,''))); existing record;
begin
  -- Serialize retries of the same request, including the consent insert.
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select c.name,c.phone into existing from public.booking_requests b join public.clients c on c.id=b.client_id where b.id=p_request_id;
  if found and (lower(trim(existing.name))<>lower(trim(p_name)) or existing.phone<>trim(p_phone)) then raise exception 'invalid_booking_identity'; end if;
  if p_email_consent and (length(addr)>254 or addr !~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$') then raise exception 'invalid_email'; end if;
  result:=public.create_public_booking(p_request_id,p_service_ids,p_preferred_professional,p_starts_at,p_name,p_phone,p_notes,p_waitlist,p_privacy_version);
  if p_email_consent and not coalesce((result->>'alreadySaved')::boolean,false) then
    insert into public.customer_email_subscriptions(booking_id,email) values(p_request_id,addr);
    perform private.enqueue_customer_email(p_request_id,true);
  end if;
  return result||jsonb_build_object('emailRequested',exists(select 1 from public.customer_email_subscriptions where booking_id=p_request_id and disabled_at is null));
end; $$;
revoke all on function public.create_public_booking_with_email(uuid,text[],text,timestamp,text,text,text,boolean,text,boolean,text) from public;
grant execute on function public.create_public_booking_with_email(uuid,text[],text,timestamp,text,text,text,boolean,text,boolean,text) to anon,authenticated;

-- Only the server can claim/send jobs or access email addresses and private tokens.
create function public.claim_customer_email_jobs() returns setof public.customer_email_jobs
language plpgsql security definer set search_path='' as $$
begin
  update public.customer_email_jobs set status='uncertain',last_error='El envío no confirmó el resultado; no se reenvía para evitar duplicados.' where status='sending' and lease_until<now();
  update public.customer_email_jobs j set status='skipped',last_error='Aviso caducado o desactivado.' from public.customer_email_subscriptions s
    where s.booking_id=j.booking_id and j.status='pending' and (s.disabled_at is not null or j.revision<>s.revision or j.expires_at<=now());
  return query with chosen as (
    select j.id from public.customer_email_jobs j join public.customer_email_subscriptions s on s.booking_id=j.booking_id
    where j.status='pending' and j.due_at<=now() and j.next_attempt_at<=now() and j.expires_at>now() and j.revision=s.revision and s.disabled_at is null
      and exists(select 1 from public.owner_alert_settings where id='nurme' and email_enabled and email_refresh_token is not null)
    order by j.due_at,j.created_at limit 10 for update of j skip locked
  ) update public.customer_email_jobs j set status='sending',attempts=attempts+1,claim_id=gen_random_uuid(),lease_until=now()+interval '2 minutes'
    from chosen where j.id=chosen.id returning j.*;
end; $$;
revoke all on function public.claim_customer_email_jobs() from public,anon,authenticated;
grant execute on function public.claim_customer_email_jobs() to service_role;

create function public.disable_customer_email(p_token text) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
  if p_token !~ '^[a-f0-9]{64}$' then return; end if;
  update public.customer_email_subscriptions set disabled_at=coalesce(disabled_at,now()) where unsubscribe_token=p_token returning booking_id into target;
  update public.customer_email_jobs set status='skipped',last_error='Avisos desactivados por la clienta.' where booking_id=target and status='pending';
end; $$;
revoke all on function public.disable_customer_email(text) from public,anon,authenticated;
grant execute on function public.disable_customer_email(text) to service_role;
