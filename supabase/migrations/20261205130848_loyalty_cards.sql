-- Service-only ledger. Customer access is through a high-entropy private link.
create table public.loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  token_ciphertext text not null,
  first_name text not null default '',
  last_name text not null default '',
  activated_at timestamptz,
  cycle integer not null default 1 check (cycle > 0),
  created_by uuid not null references public.staff_profiles(id),
  created_at timestamptz not null default now(),
  constraint loyalty_names check (char_length(first_name) <= 60 and char_length(last_name) <= 100)
);
create table public.loyalty_stamps (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.loyalty_cards(id) on delete cascade,
  cycle integer not null check (cycle > 0),
  position integer not null check (position between 1 and 6),
  kind text not null check (kind in ('welcome','appointment')),
  appointment_id uuid references public.appointments(id) on delete set null,
  service_name text not null,
  created_by uuid not null references public.staff_profiles(id),
  created_at timestamptz not null default now(),
  unique(card_id, cycle, position),
  unique(appointment_id)
);
create unique index loyalty_one_welcome on public.loyalty_stamps(card_id) where kind='welcome';
create table public.loyalty_redemptions (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.loyalty_cards(id) on delete cascade,
  cycle integer not null,
  reward text not null check (char_length(trim(reward)) between 3 and 200),
  created_by uuid not null references public.staff_profiles(id),
  created_at timestamptz not null default now(),
  unique(card_id,cycle)
);
alter table public.loyalty_cards enable row level security;
alter table public.loyalty_stamps enable row level security;
alter table public.loyalty_redemptions enable row level security;
revoke all on public.loyalty_cards, public.loyalty_stamps, public.loyalty_redemptions from public, anon, authenticated;
grant all on public.loyalty_cards, public.loyalty_stamps, public.loyalty_redemptions to service_role;

-- Atomic row locks serialize double-clicks, retries and simultaneous staff actions.
-- No SECURITY DEFINER: only the server's service_role can invoke these functions.
create function public.loyalty_staff_action(p_client_id uuid, p_staff_id uuid, p_action text,
  p_token_hash text default null, p_token_ciphertext text default null,
  p_appointment_id uuid default null, p_reward text default null, p_cycle integer default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.loyalty_cards; a public.appointments; n integer;
begin
  if not exists(select 1 from public.staff_profiles where id=p_staff_id and is_active
    and not must_change_password and (professional_key='nurme' or role='admin')) then
    raise exception 'Personal no autorizado';
  end if;
  -- Also serialize invitations before a card exists.
  perform 1 from public.clients where id=p_client_id for update;
  if not found then raise exception 'Clienta no encontrada'; end if;
  select * into c from public.loyalty_cards where client_id=p_client_id for update;
  if p_action='invite' and c.id is null then
    if exists(select 1 from public.clients where id=p_client_id and is_blocked) then
      raise exception 'La clienta está bloqueada';
    end if;
    if p_appointment_id is not null then
      select * into a from public.appointments where id=p_appointment_id and client_id=p_client_id and status='completed' for update;
      if not found then raise exception 'El primer sello requiere una cita realizada de esta clienta'; end if;
    end if;
    insert into public.loyalty_cards(client_id,token_hash,token_ciphertext,created_by)
      values(p_client_id,p_token_hash,p_token_ciphertext,p_staff_id) returning * into c;
    insert into public.loyalty_stamps(card_id,cycle,position,kind,appointment_id,service_name,created_by)
      values(c.id,1,1,'welcome',p_appointment_id,coalesce(a.service_name,'Servicio realizado antes de la invitación'),p_staff_id);
  elsif p_action='invite' then
    null; -- Resending never awards another welcome stamp.
  elsif c.id is null then
    raise exception 'Invita primero a la clienta a su tarjeta';
  elsif p_action='stamp' then
    if exists(select 1 from public.loyalty_stamps where appointment_id=p_appointment_id and card_id=c.id) then
      return jsonb_build_object('ok',true,'alreadyStamped',true);
    end if;
    if exists(select 1 from public.clients where id=p_client_id and is_blocked) then raise exception 'La clienta está bloqueada'; end if;
    select * into a from public.appointments where id=p_appointment_id and client_id=p_client_id and status='completed' for update;
    if not found then raise exception 'Solo se pueden sellar citas realizadas de esta clienta'; end if;
    if coalesce(a.completed_at,a.ends_at at time zone 'Atlantic/Canary')<c.created_at then raise exception 'Elige una cita realizada después de la invitación'; end if;
    select count(*) into n from public.loyalty_stamps where card_id=c.id and cycle=c.cycle;
    if n>=6 then raise exception 'Canjea primero la recompensa disponible'; end if;
    insert into public.loyalty_stamps(card_id,cycle,position,kind,appointment_id,service_name,created_by)
      values(c.id,c.cycle,n+1,'appointment',a.id,a.service_name,p_staff_id);
  elsif p_action='redeem' then
    -- The expected cycle makes a delayed retry harmless, even after more visits.
    if p_cycle is distinct from c.cycle then
      if exists(select 1 from public.loyalty_redemptions where card_id=c.id and cycle=p_cycle) then return jsonb_build_object('ok',true,'alreadyRedeemed',true); end if;
      raise exception 'La tarjeta ha cambiado. Vuelve a abrirla';
    end if;
    select count(*) into n from public.loyalty_stamps where card_id=c.id and cycle=c.cycle;
    if n<>6 then raise exception 'La tarjeta todavía no tiene seis sellos'; end if;
    insert into public.loyalty_redemptions(card_id,cycle,reward,created_by) values(c.id,c.cycle,trim(p_reward),p_staff_id);
    update public.loyalty_cards set cycle=cycle+1 where id=c.id;
  elsif p_action<>'view' then
    raise exception 'Acción no válida';
  end if;
  return jsonb_build_object('ok',true);
end $$;

create function public.loyalty_customer_card(p_token_hash text, p_first_name text default null, p_last_name text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.loyalty_cards; result jsonb;
begin
  select * into c from public.loyalty_cards where token_hash=p_token_hash for update;
  if c.id is null then return null; end if;
  if p_first_name is not null and c.activated_at is null then
    if char_length(trim(p_first_name)) not between 2 and 60 or char_length(trim(coalesce(p_last_name,''))) not between 2 and 100 then
      raise exception 'Escribe tu nombre y apellidos';
    end if;
    update public.loyalty_cards set first_name=trim(p_first_name),last_name=trim(p_last_name),activated_at=now()
      where id=c.id returning * into c;
  end if;
  select jsonb_build_object('id',c.id,'name',trim(c.first_name||' '||c.last_name),'activated',c.activated_at is not null,
    'cycle',c.cycle,'createdAt',c.created_at,'stamps',coalesce((select jsonb_agg(jsonb_build_object('position',s.position,'date',s.created_at,'kind',s.kind) order by s.position)
      from public.loyalty_stamps s where s.card_id=c.id and s.cycle=c.cycle),'[]'::jsonb),
    'rewardsRedeemed',(select count(*) from public.loyalty_redemptions where card_id=c.id)) into result;
  return result;
end $$;
revoke all on function public.loyalty_staff_action(uuid,uuid,text,text,text,uuid,text,integer) from public, anon, authenticated;
revoke all on function public.loyalty_customer_card(text,text,text) from public, anon, authenticated;
grant execute on function public.loyalty_staff_action(uuid,uuid,text,text,text,uuid,text,integer) to service_role;
grant execute on function public.loyalty_customer_card(text,text,text) to service_role;
