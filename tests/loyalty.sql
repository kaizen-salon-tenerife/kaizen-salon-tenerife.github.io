-- Run against the migrated schema. All fixtures and actions roll back.
begin;
do $$
declare staff uuid; client uuid; other_client uuid; first_visit uuid; visit uuid;
  card uuid; h text:=repeat('a',64); payload jsonb; n integer;
begin
  select id into staff from public.staff_profiles where is_active and not must_change_password and professional_key='nurme' limit 1;
  if staff is null then raise exception 'Missing active Nurme fixture owner'; end if;
  insert into public.clients(name,primary_professional_key,is_test) values('Prueba fidelidad transaccional','nurme',true) returning id into client;
  insert into public.clients(name,primary_professional_key,is_test) values('Otra prueba fidelidad','nurme',true) returning id into other_client;
  insert into public.appointments(client_id,professional_key,service_name,starts_at,ends_at,status,completed_at)
    values(client,'nurme','Manicura de prueba','2026-01-05 09:00','2026-01-05 09:30','completed',now()) returning id into first_visit;
  perform public.loyalty_staff_action(client,staff,'invite',h,'fixture-encrypted',first_visit);
  perform public.loyalty_staff_action(client,staff,'invite',h,'fixture-encrypted',first_visit);
  select id into card from public.loyalty_cards where client_id=client;
  if (select count(*) from public.loyalty_stamps where card_id=card)<>1 then raise exception 'Repeated invitation adds stamps'; end if;
  payload:=public.loyalty_customer_card(h,'Ana','Prueba');
  if payload->>'name'<>'Ana Prueba' or payload->>'activated'<>'true' then raise exception 'Activation failed'; end if;
  payload:=public.loyalty_customer_card(h,'Otra','Persona');
  if payload->>'name'<>'Ana Prueba' then raise exception 'Activation overwrites identity'; end if;
  if (select name from public.clients where id=client)<>'Prueba fidelidad transaccional' then raise exception 'Master client identity changed'; end if;
  if public.loyalty_customer_card(repeat('b',64)) is not null then raise exception 'Invalid token exposes card'; end if;
  for i in 1..5 loop
    insert into public.appointments(client_id,professional_key,service_name,starts_at,ends_at,status,completed_at)
      values(client,'nurme','Servicio de prueba','2026-01-05 10:00','2026-01-05 10:30','completed',clock_timestamp()) returning id into visit;
    perform public.loyalty_staff_action(client,staff,'stamp',p_appointment_id=>visit);
    perform public.loyalty_staff_action(client,staff,'stamp',p_appointment_id=>visit);
  end loop;
  if (select count(*) from public.loyalty_stamps where card_id=card)<>6 then raise exception 'Duplicate appointment stamps or missing stamps'; end if;
  insert into public.appointments(client_id,professional_key,service_name,starts_at,ends_at,status,completed_at)
    values(client,'nurme','Servicio extra','2026-01-05 11:00','2026-01-05 11:30','completed',clock_timestamp()) returning id into visit;
  begin
    perform public.loyalty_staff_action(client,staff,'stamp',p_appointment_id=>visit);
    raise exception 'TEST FAILED: seventh stamp accepted';
  exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
  perform public.loyalty_staff_action(client,staff,'redeem',p_reward=>'Servicio de regalo de prueba',p_cycle=>1);
  perform public.loyalty_staff_action(client,staff,'redeem',p_reward=>'Servicio de regalo de prueba',p_cycle=>1);
  if (select cycle from public.loyalty_cards where id=card)<>2 or (select count(*) from public.loyalty_redemptions where card_id=card)<>1 then raise exception 'Redemption retry is not idempotent'; end if;
  perform public.loyalty_staff_action(client,staff,'stamp',p_appointment_id=>visit);
  if (public.loyalty_customer_card(h)->'stamps'->0->>'position')<>'1' then raise exception 'New cycle failed'; end if;
  for n in 1..3 loop
    insert into public.appointments(client_id,professional_key,service_name,starts_at,ends_at,status,completed_at)
      values(case when n=3 then other_client else client end,'nurme','No debe sellar','2026-01-06 09:00','2026-01-06 09:30',case when n=1 then 'cancelled' when n=2 then 'pending' else 'completed' end,clock_timestamp()) returning id into visit;
    begin
      perform public.loyalty_staff_action(client,staff,'stamp',p_appointment_id=>visit);
      raise exception 'TEST FAILED: ineligible appointment accepted';
    exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
  end loop;
  if has_table_privilege('anon','public.loyalty_cards','SELECT') or has_table_privilege('authenticated','public.loyalty_stamps','INSERT') then raise exception 'Ledger is exposed'; end if;
  if has_function_privilege('anon','public.loyalty_customer_card(text,text,text)','EXECUTE') or has_function_privilege('authenticated','public.loyalty_staff_action(uuid,uuid,text,text,text,uuid,text,integer)','EXECUTE') then raise exception 'Privileged RPC exposed'; end if;
end $$;
select 'loyalty checks passed; all fixtures rolled back' as result;
rollback;
