// Explicit local-only interactive fixture. No production network, credentials or writes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const id='11111111-1111-4111-8111-111111111111',staff='22222222-2222-4222-8222-222222222222';
const profile={id:staff,professional_key:'nurme',role:'owner',display_name:'Nurme',email:'qa@example.invalid',is_active:true,must_change_password:false};
const client={id,name:'María Ejemplo',phone:'',email:'qa@example.invalid',notes:'Solo prueba local',primary_professional_key:'nurme',is_test:true,is_blocked:false,block_reason:'',blocked_at:null};
const visits=Array.from({length:6},(_,i)=>({id:`33333333-3333-4333-8333-${String(i+1).padStart(12,'0')}`,client_id:id,professional_key:'nurme',service_name:'Manicura de prueba '+(i+1),status:'completed',starts_at:`2026-12-0${i+1}T09:00:00`,ends_at:`2026-12-0${i+1}T10:00:00`,completed_at:'2099-12-01T10:00:00Z',booking_request_id:null,notes:'',status_reason:'',hold_expires_at:null}));
let card=null,stamps=[],redemptions=[];
globalThis.fetch=async (input,options={})=>{
 const u=new URL(input);if(u.hostname!=='gwndpaeebjtoowuzkywz.supabase.co')throw new Error('External requests disabled in fixture');
 const p=u.pathname,b=options.body?JSON.parse(options.body):null;
 if(p==='/auth/v1/user')return Response.json({id:staff});
 if(p==='/auth/v1/token')return Response.json({access_token:'fixture',refresh_token:'fixture',expires_in:3600,user:{id:staff}});
 if(p==='/rest/v1/staff_profiles')return Response.json([profile]);
 if(p==='/rest/v1/clients')return Response.json([client]);
 if(p==='/rest/v1/appointments')return Response.json(visits);
 if(p==='/rest/v1/loyalty_cards')return Response.json(card?[card]:[]);
 if(p==='/rest/v1/loyalty_stamps')return Response.json(stamps);
 if(p==='/rest/v1/loyalty_redemptions')return Response.json(redemptions);
 if(p==='/rest/v1/rpc/loyalty_customer_card'){
  if(!card||b.p_token_hash!==card.token_hash)return Response.json(null);
  if(b.p_first_name&&!card.activated){card.name=b.p_first_name+' '+b.p_last_name;card.activated=true;}
  return Response.json({id:card.id,name:card.name,activated:card.activated,createdAt:card.created_at,cycle:card.cycle,rewardsRedeemed:redemptions.length,stamps:stamps.filter(s=>s.cycle===card.cycle).map((s,i)=>({position:i+1,date:s.created_at,kind:i?'appointment':'welcome'}))});
 }
 if(p==='/rest/v1/rpc/loyalty_staff_action'){
  if(b.p_action==='invite'&&!card){card={id,client_id:id,token_hash:b.p_token_hash,token_ciphertext:b.p_token_ciphertext,cycle:1,created_at:'2026-12-05T00:00:00Z',name:'',activated:false};stamps.push({appointment_id:b.p_appointment_id,created_at:new Date().toISOString(),cycle:1,service_name:'Primer servicio'});}
  if(b.p_action==='stamp'&&!stamps.some(s=>s.appointment_id===b.p_appointment_id))stamps.push({appointment_id:b.p_appointment_id,created_at:new Date().toISOString(),cycle:card.cycle,service_name:visits.find(v=>v.id===b.p_appointment_id).service_name});
  if(b.p_action==='redeem'){redemptions.push({cycle:card.cycle,reward:b.p_reward,created_at:new Date().toISOString()});card.cycle++;}
  return Response.json({ok:true});
 }
 return Response.json([]);
};
await mkdir('outputs',{recursive:true});
let script=await readFile('scripts/preview-server.mjs','utf8');
script=script.replace('import worker from "../dist/server/index.js";','const {default:worker}=await import("../dist/server/index.js");');
script=script.replace('const options = { method: req.method, headers: req.headers };','req.headers.cookie = "mb_beauty_access_token=fixture"; const options = { method: req.method, headers: req.headers };');
script=script.replace('{ ASSETS: { fetch: asset } }','{ ASSETS: { fetch: asset }, SUPABASE_SECRET_KEY:"fixture", GOOGLE_CALENDAR_ENCRYPTION_KEY:"ab".repeat(32) }');
await writeFile('outputs/loyalty-fixture-server.mjs',script);
await import('../outputs/loyalty-fixture-server.mjs');
