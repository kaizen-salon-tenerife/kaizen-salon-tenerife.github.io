import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const moduleUrl=s=>'data:text/javascript;base64,'+Buffer.from(compile(s)).toString('base64');
const projection=moduleUrl(await readFile(new URL('../lib/google-calendar/projection.ts',import.meta.url),'utf8'));
const calendar=moduleUrl((await readFile(new URL('../lib/google-calendar/server.ts',import.meta.url),'utf8')).replace('"./projection"',JSON.stringify(projection)));
const {seal}=await import(calendar);
const {loyaltyRoute,loyaltyTokenHash}=await import(moduleUrl((await readFile(new URL('../lib/loyalty/server.ts',import.meta.url),'utf8')).replace('"../google-calendar/server"',JSON.stringify(calendar))));
const env={SUPABASE_SECRET_KEY:'fixture-only',GOOGLE_CALENDAR_ENCRYPTION_KEY:'ab'.repeat(32)};
const clientId='11111111-1111-4111-8111-111111111111',staffId='22222222-2222-4222-8222-222222222222',appointmentId='33333333-3333-4333-8333-333333333333';
const token='ac'.repeat(32);
let card=null, calls=[],active=true,dbError=null;
const view={id:clientId,name:'Ana Prueba',activated:true,cycle:1,stamps:[{position:1,kind:'welcome',date:'2026-12-05'}]};
globalThis.fetch=async (input,options={})=>{
 const url=new URL(input); assert.equal(url.hostname,'gwndpaeebjtoowuzkywz.supabase.co');
 const body=options.body?JSON.parse(options.body):null;calls.push({path:url.pathname,body,headers:options.headers});
 if(url.pathname==='/auth/v1/user')return Response.json({id:staffId,user_metadata:{role:'admin'}});
 if(url.pathname==='/rest/v1/staff_profiles')return Response.json([{id:staffId,professional_key:'nurme',role:'owner',is_active:active,must_change_password:false}]);
 if(url.pathname==='/rest/v1/loyalty_cards')return Response.json(card?[card]:[]);
 if(url.pathname==='/rest/v1/loyalty_stamps')return Response.json([{appointment_id:appointmentId,cycle:1,service_name:'Manicura',created_at:'2026-12-05'}]);
 if(url.pathname==='/rest/v1/loyalty_redemptions'||url.pathname==='/rest/v1/appointments')return Response.json([]);
 if(url.pathname==='/rest/v1/rpc/loyalty_customer_card')return Response.json(body.p_token_hash===await loyaltyTokenHash(token)?view:null);
 if(url.pathname==='/rest/v1/rpc/loyalty_staff_action'){
  if(dbError)return Response.json({message:dbError},{status:400});
  card={id:clientId,client_id:clientId,token_hash:body.p_token_hash,token_ciphertext:body.p_token_ciphertext,created_at:'2026-12-05',cycle:1};
  return Response.json({ok:true});
 }
 throw new Error('Unmocked network request');
};
const request=(path,body,{cookie='mb_beauty_access_token=fixture',origin='https://example.test',method='POST'}={})=>loyaltyRoute(new Request('https://example.test/api/loyalty/'+path,{method,headers:{origin,cookie,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(body)}:{})}),env);
test('private token is hashed with SHA-256, never used as a database URL filter',async()=>{
 const hash=await loyaltyTokenHash(token);assert.match(hash,/^[0-9a-f]{64}$/);assert.notEqual(hash,token);
 const response=await request('card',{token});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store, private');
 assert.deepEqual(await response.json(),{card:view});assert.ok(!JSON.stringify(calls).includes(token));
});
test('anonymous customers cannot add stamps or impersonate staff',async()=>{
 assert.equal((await request('staff',{clientId,action:'invite',staffId},{cookie:''})).status,401);
 active=false;assert.equal((await request('staff',{clientId,action:'stamp',appointmentId})).status,401);active=true;
});
test('cross-origin mutations, invalid links, large payloads and invalid names fail safely',async()=>{
 assert.equal((await request('card',{token},{origin:'https://evil.test'})).status,403);
 assert.equal((await request('card',{token:'bad'})).status,404);
 assert.equal((await request('card',{token:'ff'.repeat(32)})).status,404);
 assert.equal((await request('card',{token,action:'activate',firstName:'A',lastName:'Prueba'})).status,400);
 assert.equal((await request('card',{token,padding:'x'.repeat(5000)})).status,503);
 assert.equal((await request('card',{}, {method:'GET'})).status,405);
});
test('invitation requires confirmation and retries never create another welcome stamp',async()=>{
 card=null;calls=[];
 assert.equal((await request('staff',{clientId,action:'invite'})).status,400);
 assert.equal((await request('staff',{clientId,action:'invite',confirmService:true,staffId:'forged'})).status,200);
 const rpc=calls.find(c=>c.path.endsWith('loyalty_staff_action'));assert.equal(rpc.body.p_staff_id,staffId);assert.match(rpc.body.p_token_hash,/^[0-9a-f]{64}$/);assert.notEqual(rpc.body.p_token_hash,rpc.body.p_token_ciphertext);
 const before=calls.filter(c=>c.path.endsWith('loyalty_staff_action')).length;
 const repeat=await request('staff',{clientId,action:'invite',confirmService:true});assert.equal(repeat.status,200);
 assert.equal(calls.filter(c=>c.path.endsWith('loyalty_staff_action')).length,before);
 const result=await repeat.json();assert.match(result.link,/\/mi-tarjeta#t=[0-9a-f]{64}$/);assert.ok(!('token_hash' in result));
});
test('activation passes only card names and token hash, never modifies the client record',async()=>{
 calls=[];await request('card',{token,action:'activate',firstName:' Ana ',lastName:' Prueba ',clientId:'forged',stamps:6});
 const call=calls.find(c=>c.path.endsWith('loyalty_customer_card'));assert.deepEqual(call.body,{p_token_hash:await loyaltyTokenHash(token),p_first_name:'Ana',p_last_name:'Prueba'});
 assert.ok(!calls.some(c=>c.path==='/rest/v1/clients'));
});
test('staff receives useful duplicate/eligibility errors without leaking database internals',async()=>{
 card={id:clientId,client_id:clientId,token_hash:await loyaltyTokenHash(token),token_ciphertext:await seal(token,env),created_at:'2026-12-05',cycle:1};
 dbError='Solo se pueden sellar citas realizadas de esta clienta';
 const response=await request('staff',{clientId,action:'stamp',appointmentId});assert.equal(response.status,409);assert.match((await response.json()).error,/Solo se pueden sellar/);
 dbError='internal detail with credential';const hidden=await request('staff',{clientId,action:'stamp',appointmentId});assert.ok(!JSON.stringify(await hidden.json()).includes('credential'));dbError=null;
});
