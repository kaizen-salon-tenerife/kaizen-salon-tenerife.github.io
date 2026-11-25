-- Deploy the Worker that understands 'modified' before applying this migration.
alter table public.owner_booking_alerts drop constraint owner_booking_alerts_kind_check;
alter table public.owner_booking_alerts add constraint owner_booking_alerts_kind_check
  check(kind in ('confirmed','cancelled','modified'));

create or replace function private.enqueue_owner_booking_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare alert uuid; event_kind text; v_event_key text; saved jsonb;
begin
  if new.professional_key <> 'nurme' then return new; end if;
  if tg_op='UPDATE' and new.status='cancelled' and old.status in ('pending','confirmed') then
    event_kind:='cancelled';
  elsif tg_op='UPDATE' and new.status='confirmed' and old.status='confirmed'
    and row(new.starts_at,new.ends_at,new.service_name,new.client_id,new.professional_key)
      is distinct from row(old.starts_at,old.ends_at,old.service_name,old.client_id,old.professional_key) then
    event_kind:='modified';
  elsif new.booking_request_id is not null and new.status='confirmed' then
    if tg_op='UPDATE' and old.status='confirmed' then return new; end if;
    event_kind:='confirmed';
  else
    return new;
  end if;
  v_event_key:=case when event_kind='confirmed' then 'confirmed' else event_kind||':'||new.updated_at::text end;
  if event_kind<>'confirmed' then
    saved:=jsonb_build_object('id',new.id,'status',new.status,'starts_at',new.starts_at,
      'service_name',new.service_name,'client',
      (select jsonb_build_object('name',c.name) from public.clients c where c.id=new.client_id));
  end if;
  insert into public.owner_booking_alerts(appointment_id,kind,event_key,snapshot)
    values(new.id,event_kind,v_event_key,saved)
    on conflict(appointment_id,event_key) do nothing returning id into alert;
  if alert is null then return new; end if;
  insert into public.owner_alert_deliveries(alert_id,channel,target) values(alert,'email','nurme');
  insert into public.owner_alert_deliveries(alert_id,channel,target)
    select alert,'push',s.id::text from public.owner_push_subscriptions s
    join public.staff_profiles p on p.id=s.user_id
    where s.active and p.is_active and not p.must_change_password and (p.professional_key='nurme' or p.role='admin');
  return new;
end $$;
revoke all on function private.enqueue_owner_booking_alert() from public,anon,authenticated;
drop trigger owner_booking_alert on public.appointments;
create trigger owner_booking_alert after insert or update of status,starts_at,ends_at,service_name,client_id,professional_key
  on public.appointments for each row execute function private.enqueue_owner_booking_alert();
-- No replay of historical edits, no new public grants, and no outbound requests
-- inside the transaction. The existing outbox/cron handles delivery and retries.
