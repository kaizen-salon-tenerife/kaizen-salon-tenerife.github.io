-- Transactional permission check. No test services or profile changes remain.
begin;
do $$
declare nurme uuid; visible integer;
begin
  select id into nurme from public.staff_profiles where professional_key='nurme' and is_active limit 1;
  if nurme is null then raise exception 'Missing Nurme profile'; end if;
  update public.staff_profiles set role='professional' where id=nurme;
  perform set_config('request.jwt.claim.sub',nurme::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',nurme,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  insert into public.services(id,name,category,price_label,duration_minutes,duration_label,professional_key,is_active,sort_order)
    values('__qa_service_creation_rollback','Servicio de prueba transaccional','Pruebas','25 €',45,'45 min aprox.','nurme',false,9999);
  select count(*) into visible from public.services where id='__qa_service_creation_rollback';
  if visible<>1 then raise exception 'Nurme cannot see her newly created service'; end if;
  begin
    insert into public.services(id,name,category,price_label,duration_minutes,professional_key,is_active,sort_order)
      values('__qa_other_catalog_rollback','No permitido','Pruebas','25 €',30,'sarai',false,9999);
    raise exception 'TEST FAILED: professional Nurme can insert another catalog';
  exception when insufficient_privilege then null; end;
  execute 'set local role anon';
  select count(*) into visible from public.services where id='__qa_service_creation_rollback';
  if visible<>0 then raise exception 'Hidden service is publicly visible'; end if;
  begin
    insert into public.services(id,name,category,price_label,duration_minutes,professional_key,is_active,sort_order)
      values('__qa_public_insert_rollback','No permitido','Pruebas','25 €',30,'nurme',true,9999);
    raise exception 'TEST FAILED: anonymous service creation allowed';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
end $$;
select 'service creation permissions passed; fixtures rolled back' as result;
rollback;
