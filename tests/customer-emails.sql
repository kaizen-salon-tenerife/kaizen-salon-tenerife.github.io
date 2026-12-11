-- Disposable fixtures only; everything (including generated owner alerts) rolls back.
begin;
do $$
declare req uuid:=gen_random_uuid(); without_email uuid:=gen_random_uuid(); service text;
  start_time timestamp:=date_trunc('week',timestamp '2099-12-15')+interval '10 hours';
  result jsonb; old_revision integer; jobs integer; t text;
begin
  select id into service from public.services where is_active and professional_key='nurme' order by duration_minutes,id limit 1;
  result:=public.create_public_booking_with_email(req,array[service],'nurme',start_time,'Prueba correo rollback','+34900000031','',false,'2026-12-11',true,'Fixture+Email@example.invalid');
  if result->>'emailRequested'<>'true' then raise exception 'Missing email consent'; end if;
  if (select email from public.customer_email_subscriptions where booking_id=req)<>'fixture+email@example.invalid' then raise exception 'Email normalization failed'; end if;
  if (select count(*) from public.customer_email_jobs where booking_id=req)<>2 then raise exception 'Expected confirmation and reminder'; end if;
  if (select due_at from public.customer_email_jobs where booking_id=req and kind='reminder')<>(start_time at time zone 'Atlantic/Canary')-interval '24 hours' then raise exception 'Wrong reminder schedule'; end if;
  result:=public.create_public_booking_with_email(req,array[service],'nurme',start_time,'Prueba correo rollback','+34900000031','',false,'2026-12-11',true,'different@example.invalid');
  if result->>'alreadySaved'<>'true' or (select count(*) from public.customer_email_jobs where booking_id=req)<>2 then raise exception 'Retry duplicated messages'; end if;
  if (select email from public.customer_email_subscriptions where booking_id=req)<>'fixture+email@example.invalid' then raise exception 'Retry overwrote recipient'; end if;
  begin
    perform public.create_public_booking_with_email(req,array[service],'nurme',start_time,'Another person','+34900000032','',false,'2026-12-11',true,'stolen@example.invalid');
    raise exception 'Identity bypass';
  exception when others then if sqlerrm<>'invalid_booking_identity' then raise; end if; end;
  result:=public.create_public_booking_with_email(without_email,array[service],'nurme',start_time+interval '2 hours','Sin correo rollback','+34900000032','',false,'2026-12-11',false,'ignored@example.invalid');
  if exists(select 1 from public.customer_email_subscriptions where booking_id=without_email) then raise exception 'Unconsented subscription'; end if;
  select revision into old_revision from public.customer_email_subscriptions where booking_id=req;
  update public.appointments set starts_at=starts_at+interval '1 hour',ends_at=ends_at+interval '1 hour' where booking_request_id=req;
  if exists(select 1 from public.customer_email_jobs where booking_id=req and revision=old_revision and status='pending') then raise exception 'Old reminder remains active'; end if;
  if (select count(*) from public.customer_email_jobs where booking_id=req and status='pending')<>2 then raise exception 'Missing changed notification/reminder'; end if;
  if (select due_at from public.customer_email_jobs where booking_id=req and status='pending' and kind='reminder')<>((start_time+interval '1 hour') at time zone 'Atlantic/Canary')-interval '24 hours' then raise exception 'Reminder not rescheduled'; end if;
  -- Drive due jobs through the actual claim RPC. No email sender runs in SQL.
  update public.owner_alert_settings set email_enabled=true,email_refresh_token=coalesce(email_refresh_token,'fixture') where id='nurme';
  update public.customer_email_jobs set due_at=now()-interval '1 minute' where booking_id=req and status='pending';
  select count(*) into jobs from public.claim_customer_email_jobs() where booking_id=req;
  if jobs<>2 then raise exception 'Claim should include due confirmation and reminder: %',jobs; end if;
  select count(*) into jobs from public.claim_customer_email_jobs() where booking_id=req;
  if jobs<>0 then raise exception 'Concurrent claim duplicated jobs'; end if;
  update public.customer_email_jobs set lease_until=now()-interval '1 second' where booking_id=req and status='sending';
  perform public.claim_customer_email_jobs();
  if exists(select 1 from public.customer_email_jobs where booking_id=req and status='sending') then raise exception 'Expired ambiguous jobs were not retired'; end if;
  update public.appointments set status='cancelled',status_reason='Prueba rollback' where booking_request_id=req;
  if (select count(*) from public.customer_email_jobs where booking_id=req and status='pending' and kind='cancelled')<>1 then raise exception 'Cancellation missing'; end if;
  if exists(select 1 from public.customer_email_jobs where booking_id=req and status='pending' and kind='reminder') then raise exception 'Cancelled appointment has reminder'; end if;
  select unsubscribe_token into t from public.customer_email_subscriptions where booking_id=req;
  perform public.disable_customer_email(t);
  if exists(select 1 from public.customer_email_jobs where booking_id=req and status='pending') then raise exception 'Unsubscribe left queued emails'; end if;
  if (select disabled_at from public.customer_email_subscriptions where booking_id=req) is null then raise exception 'Unsubscribe did not persist'; end if;
  -- Less than 24h: confirmation only, using an isolated rollback fixture.
  update public.appointments set starts_at=timezone('Atlantic/Canary',now())+interval '12 hours',ends_at=timezone('Atlantic/Canary',now())+interval '12 hours 15 minutes' where booking_request_id=without_email;
  insert into public.customer_email_subscriptions(booking_id,email) values(without_email,'short-notice@example.invalid');
  perform private.enqueue_customer_email(without_email,true);
  if (select count(*) from public.customer_email_jobs where booking_id=without_email)<>1 or exists(select 1 from public.customer_email_jobs where booking_id=without_email and kind='reminder') then raise exception 'Short-notice duplicate reminder'; end if;
  -- Reassigning to someone else suppresses the old recipient's pending email.
  update public.appointments set client_id=(select client_id from public.booking_requests where id=req) where booking_request_id=without_email;
  if exists(select 1 from public.customer_email_jobs where booking_id=without_email and status='pending') then raise exception 'Reassignment leaks another client'; end if;
  if ((timestamp '2027-07-12 09:00' at time zone 'Atlantic/Canary')-interval '24 hours')<>timestamptz '2027-07-11 08:00Z' then raise exception 'Summer timezone wrong'; end if;
  if ((timestamp '2027-01-11 09:00' at time zone 'Atlantic/Canary')-interval '24 hours')<>timestamptz '2027-01-10 09:00Z' then raise exception 'Winter timezone wrong'; end if;
end $$;
set local role anon;
do $$ begin
  begin perform 1 from public.customer_email_subscriptions; raise exception 'Public email leak'; exception when insufficient_privilege then null; end;
  begin perform public.claim_customer_email_jobs(); raise exception 'Public sender access'; exception when insufficient_privilege then null; end;
  begin perform public.disable_customer_email(repeat('a',64)); raise exception 'Public private RPC access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
