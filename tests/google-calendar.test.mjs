import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
const source = await readFile(new URL('../lib/google-calendar/projection.ts',import.meta.url),'utf8');
const compiled = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const projectionUrl = 'data:text/javascript;base64,'+Buffer.from(compiled).toString('base64');
const {projectEvent,eventId,serviceColor,shouldPublish}=await import(projectionUrl);
const serverSource = (await readFile(new URL('../lib/google-calendar/server.ts',import.meta.url),'utf8')).replace('"./projection"',JSON.stringify(projectionUrl));
const serverCompiled = ts.transpileModule(serverSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {seal,unseal,calendarRoute,syncCalendar,auditCalendar,senderAddress}=await import('data:text/javascript;base64,'+Buffer.from(serverCompiled).toString('base64'));
const a={id:'b72c89b0-a89e-474b-b5c9-ce5fca525a20',professional_key:'nurme',service_name:'Manicura tradicional',starts_at:'2026-07-10T10:00:00+00:00',ends_at:'2026-07-10T10:30:00+00:00',status:'confirmed',updated_at:'2026-07-09T08:00:00Z'};
const env={GOOGLE_CALENDAR_ENABLED:'true',GOOGLE_CLIENT_ID:'test-id',GOOGLE_CLIENT_SECRET:'test-secret',SUPABASE_SECRET_KEY:'fake-key',GOOGLE_CALENDAR_ENCRYPTION_KEY:'ab'.repeat(32)};
test('projection includes client first and appointment notes while excluding unrelated private fields',()=>{
 const event=projectEvent({...a,notes:'Quiero un diseño verde',client:{name:'Ana',phone:'DO NOT EXPORT',notes:'DO NOT EXPORT'},phone:'DO NOT EXPORT'});
 assert.equal(event.summary,'Ana · Manicura tradicional');
 assert.equal(event.source.url,`https://mb-beauty.leonforge.workers.dev/panel?cita=${a.id}`);
 assert.ok(event.description.includes(event.source.url));
 assert.ok(event.description.includes('Notas de la cita:\nQuiero un diseño verde'));
 assert.ok(!projectEvent({...a,notes:'  '}).description.includes('Notas de la cita'));
 assert.equal(projectEvent(a).summary,'Clienta · Manicura tradicional');
 assert.equal(event.start.dateTime,'2026-07-10T10:00:00');assert.equal(event.start.timeZone,'Atlantic/Canary');
 assert.equal(event.end.dateTime,'2026-07-10T10:30:00');assert.equal(event.end.timeZone,'Atlantic/Canary');
 assert.equal(event.visibility,'private');assert.equal(event.colorId,'4');assert.ok(!JSON.stringify(event).includes('DO NOT EXPORT'));
 assert.equal(projectEvent({...a,starts_at:'2026-01-10T10:00:00Z'}).start.dateTime,'2026-01-10T10:00:00');
});
test('stable legal event IDs and classification',()=>{
 assert.match(eventId(a.id),/^[0-9a-v]+$/);assert.equal(eventId(a.id.toUpperCase()),eventId(a.id));assert.throws(()=>eventId('bad'));
 for(const [service,color] of [['Pedicura semipermanente','10'],['Higiene facial','9'],['Lifting de pestañas','3'],['Uñas acrílicas','4'],['Otro','8']]) assert.equal(serviceColor(service),color);
 for(const status of ['pending','cancelled','no_show']) assert.equal(shouldPublish({...a,status}),false);
 assert.equal(shouldPublish({...a,professional_key:'sarai'}),false);assert.equal(shouldPublish({...a,status:'completed'}),true);
});
test('AES-GCM uses unique IVs, detects tampering and wrong keys',async()=>{
 const encrypted=await seal('fake-refresh-token',env);assert.notEqual(encrypted,await seal('fake-refresh-token',env));assert.equal(await unseal(encrypted,env),'fake-refresh-token');
 await assert.rejects(unseal(encrypted,{...env,GOOGLE_CALENDAR_ENCRYPTION_KEY:'cd'.repeat(32)}));
 await assert.rejects(unseal(encrypted.slice(0,-4)+'AAAA',env));
});
test('unconfigured integration and historical hostname fail closed without network access',async()=>{
 assert.equal((await calendarRoute(new Request('https://mb-beauty.leonforge.workers.dev/api/google-calendar/status'),{})).status,503);
 assert.equal((await calendarRoute(new Request('https://old.invalid/api/google-calendar/status'),env)).status,403);
 assert.equal((await calendarRoute(new Request('https://mb-beauty.leonforge.workers.dev/api/google-calendar/status'),env)).status,403);
});
test('failed Google update retains cursor, records safe error and releases lease',async()=>{
 const original=globalThis.fetch;const writes=[];
 const refresh=await seal('fake-refresh',env);
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url); if(u.pathname.endsWith("/owner_alert_settings")) return Response.json([{calendar_configured_at:"2026-10-24T00:00:00Z"}]);const body=options.body ? JSON.parse(options.body instanceof URLSearchParams ? '{}' : options.body) : null;
  if(u.hostname==='oauth2.googleapis.com') return Response.json({access_token:'fake-access'});
  if(u.hostname==='www.googleapis.com') return Response.json({error:'unavailable'},{status:503});
  assert.equal(u.hostname,'gwndpaeebjtoowuzkywz.supabase.co');
  if(u.pathname.endsWith('/appointments')) return Response.json([a]);
  if(body?.lease_until && !body.last_error && body.lease_until!=='1970-01-01T00:00:00Z') return Response.json([{id:'nurme',refresh_token:refresh,calendar_id:'calendar',cursor:'1970-01-01T00:00:00Z',cursor_id:null}]);
  writes.push(body);return Response.json([]);
 };
 try {await assert.rejects(syncCalendar(env));assert.ok(writes.some(w=>w.last_error));assert.ok(!writes.some(w=>w.cursor));assert.ok(writes.some(w=>w.lease_until==='1970-01-01T00:00:00Z'));} finally {globalThis.fetch=original;}
});
test('forged or replayed callbacks cannot exchange a Google authorization code',async()=>{
 const original=globalThis.fetch; let calls=0;
 const cookie=await seal(JSON.stringify({nonce:'state',uid:a.id,verifier:'verifier',expires:Date.now()+60000}),env);
 globalThis.fetch=async(url)=>{ calls++; assert.ok(String(url).includes('/rest/v1/google_calendar_connection')); return Response.json([]); };
 try {
  const request=(state)=>new Request('https://mb-beauty.leonforge.workers.dev/api/google-calendar/callback?state='+state+'&code=fake',{headers:{cookie:'mb_google_connect='+cookie}});
  assert.match((await calendarRoute(request('wrong'),env)).headers.get('location'),/result=invalid$/); assert.equal(calls,0);
  assert.match((await calendarRoute(request('state'),env)).headers.get('location'),/result=invalid$/); assert.equal(calls,1);
 } finally {globalThis.fetch=original;}
});
test('successful writes checkpoint individually and retries recover an insert conflict',async()=>{
 const original=globalThis.fetch;const writes=[];const methods=[];
 const refresh=await seal('fake-refresh',env);
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url); if(u.pathname.endsWith("/owner_alert_settings")) return Response.json([{calendar_configured_at:"2026-10-24T00:00:00Z"}]);
  if(u.hostname==='oauth2.googleapis.com') return Response.json({access_token:'fake-access'});
  if(u.hostname==='www.googleapis.com') {
   if(options.method==='PATCH') {assert.equal(JSON.parse(options.body).summary,'Citas MB Nurme Beauty'); return Response.json({});}
   methods.push(options.method); const n=methods.length; return Response.json({}, {status:n===1 ? 404 : n===2 ? 409 : 200});
  }
  if(u.pathname.endsWith('/appointments')) {
   assert.equal(u.searchParams.get('select'),'id,professional_key,service_name,starts_at,ends_at,status,updated_at,notes,client:clients(name)');
   return Response.json([a]);
  }
  const body=options.body ? JSON.parse(options.body) : null;
  if(body?.lease_until && body.lease_until!=='1970-01-01T00:00:00Z') return Response.json([{id:'nurme',refresh_token:refresh,calendar_id:'calendar',cursor:'1970-01-01T00:00:00Z',cursor_id:null}]);
  writes.push(body);return Response.json([]);
 };
 try {await syncCalendar(env);assert.deepEqual(methods,['PUT','POST','PUT']);assert.ok(writes.some(w=>w?.cursor_id===a.id && w.cursor===a.updated_at));assert.ok(writes.some(w=>w?.last_synced_at));} finally {globalThis.fetch=original;}
});

test('automatic sync covers public bookings and panel writes, excluding failed or unrelated requests',async()=>{
 const triggerSource=await readFile(new URL('../lib/google-calendar/trigger.ts',import.meta.url),'utf8');
 const triggerCompiled=ts.transpileModule(triggerSource,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 const {shouldSyncAfterWrite}=await import('data:text/javascript;base64,'+Buffer.from(triggerCompiled).toString('base64'));
 const request=(path,method='POST',origin='https://mb-beauty.leonforge.workers.dev')=>new Request(origin+path,{method});
 for(const [path,method] of [['/api/booking-requests','POST'],['/api/appointments','POST'],['/api/appointments/'+a.id,'PATCH'],['/api/appointments/'+a.id+'/complete','POST']]) {
  assert.equal(shouldSyncAfterWrite(request(path,method),new Response(null,{status:201})),true);
  assert.equal(shouldSyncAfterWrite(request(path,method),new Response(null,{status:409})),false);
 }
 for(const r of [request('/api/booking-requests','GET'),request('/api/availability'),request('/api/appointments-extra'),request('/api/appointments','POST','https://old.invalid')]) assert.equal(shouldSyncAfterWrite(r,new Response()),false);
});

test('cancelled appointment deletes its Google event and checkpoints the change',async()=>{
 const original=globalThis.fetch, methods=[], writes=[];
 const refresh=await seal('fake-refresh',env);
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url); if(u.pathname.endsWith("/owner_alert_settings")) return Response.json([{calendar_configured_at:"2026-10-24T00:00:00Z"}]);
  if(u.hostname==='oauth2.googleapis.com') return Response.json({access_token:'fake-access'});
  if(u.hostname==='www.googleapis.com') {
   if(u.pathname.endsWith('/events/'+eventId(a.id))) { methods.push(options.method); return new Response(null,{status:204}); }
   return Response.json({});
  }
  if(u.pathname.endsWith('/appointments')) return Response.json([{...a,status:'cancelled'}]);
  const body=options.body ? JSON.parse(options.body) : null;
  if(body?.lease_until && body.lease_until!=='1970-01-01T00:00:00Z') return Response.json([{id:'nurme',refresh_token:refresh,calendar_id:'calendar',cursor:'1970-01-01T00:00:00Z',cursor_id:null}]);
  writes.push(body); return Response.json([]);
 };
 try {await syncCalendar(env);assert.deepEqual(methods,['DELETE']);assert.ok(writes.some(w=>w?.cursor_id===a.id));assert.ok(writes.some(w=>w?.last_synced_at));} finally {globalThis.fetch=original;}
});

test('calendar notification preferences preserve existing choices and configure only the app calendar',async()=>{
 const original=globalThis.fetch,writes=[];const refresh=await seal('fake-refresh',env);
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url),body=options.body&&!(options.body instanceof URLSearchParams)?JSON.parse(options.body):null;
  if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'token'});
  if(u.hostname==='www.googleapis.com'){
   if(u.pathname.includes('/calendarList/')){
    assert.ok(u.pathname.endsWith('/calendarList/calendar'));
    if(options.method==='GET')return Response.json({notificationSettings:{notifications:[{type:'agenda',method:'email'},{type:'eventCreation',method:'email'}]}});
    writes.push(body);return Response.json({});
   }
   return Response.json({});
  }
  if(u.pathname.endsWith('/owner_alert_settings')){
   if(options.method==='PATCH'){writes.push(body);return Response.json([]);}
   return Response.json([{calendar_configured_at:null}]);
  }
  if(u.pathname.endsWith('/appointments'))return Response.json([]);
  if(body?.lease_until&&body.lease_until!=='1970-01-01T00:00:00Z')return Response.json([{refresh_token:refresh,calendar_id:'calendar',cursor:'1970-01-01T00:00:00Z'}]);
  return Response.json([]);
 };
 try{
  await syncCalendar(env);
  assert.deepEqual(writes.find(w=>w.notificationSettings).notificationSettings.notifications,[{type:'agenda',method:'email'},{type:'eventCreation',method:'email'},{type:'eventChange',method:'email'},{type:'eventCancellation',method:'email'}]);
  assert.ok(writes.some(w=>w.calendar_configured_at));
 }finally{globalThis.fetch=original;}
});

test('Gmail callback stores an encrypted sending credential only for Nurme and rejects replay',async()=>{
 const original=globalThis.fetch;let exchanges=0,consumed=false;const writes=[];
 const cookie=await seal(JSON.stringify({nonce:'mail-state',uid:a.id,verifier:'verifier',expires:Date.now()+60000,purpose:'email'}),env);
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url);
  if(u.hostname==='oauth2.googleapis.com'){exchanges++;return Response.json({access_token:'token',refresh_token:'mail-refresh',scope:'openid email https://www.googleapis.com/auth/gmail.send'});}
  if(u.hostname==='openidconnect.googleapis.com')return Response.json({email:'MBNurmeBeauty@gmail.com',email_verified:true});
  if(u.pathname.endsWith('/staff_profiles'))return Response.json([{is_active:true,must_change_password:false,professional_key:'nurme',role:'owner'}]);
  assert.ok(u.pathname.endsWith('/owner_alert_settings'));
  if(u.searchParams.has('nonce')){if(consumed)return Response.json([]);consumed=true;return Response.json([{connected_by:a.id}]);}
  writes.push(JSON.parse(options.body));return Response.json([]);
 };
 try{
  const request=()=>new Request('https://mb-beauty.leonforge.workers.dev/api/google-calendar/callback?state=mail-state&code=test',{headers:{cookie:'mb_google_connect='+cookie}});
  assert.match((await calendarRoute(request(),env)).headers.get('location'),/\/panel\/avisos\?result=connected$/);
  const saved=writes.find(w=>w.email_refresh_token);assert.equal(saved.email_address,"mbnurmebeauty@gmail.com");assert.equal(await unseal(saved.email_refresh_token,env),'mail-refresh');assert.notEqual(saved.email_refresh_token,'mail-refresh');
  assert.match((await calendarRoute(request(),env)).headers.get('location'),/result=invalid$/);assert.equal(exchanges,1);
 }finally{globalThis.fetch=original;}
});

test('manual verification preserves the API diagnostic and does not block calendar sync',async()=>{
 const original=globalThis.fetch;const refresh=await seal('fake-refresh',env);const writes=[];
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url),body=options.body&&!(options.body instanceof URLSearchParams)?JSON.parse(options.body):null;
  if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'token'});
  if(u.hostname==='www.googleapis.com'){
   assert.ok(!u.pathname.includes('/calendarList/'),'manually verified preferences must not be overwritten');
   return Response.json({});
  }
  if(u.pathname.endsWith('/owner_alert_settings')){
   assert.notEqual(options.method,'PATCH','retain the original API error');
   return Response.json([{calendar_configured_at:null,calendar_manual_verified_at:'2026-10-24T22:13:00Z'}]);
  }
  if(u.pathname.endsWith('/appointments'))return Response.json([]);
  if(body?.lease_until&&body.lease_until!=='1970-01-01T00:00:00Z')return Response.json([{refresh_token:refresh,calendar_id:'calendar',cursor:'1970-01-01T00:00:00Z'}]);
  writes.push(body);return Response.json([]);
 };
 try{await syncCalendar(env);assert.ok(writes.some(w=>w?.last_synced_at));}finally{globalThis.fetch=original;}
});

test("Only the verified professional account can reconnect the same writable calendar", async () => {
  const original=globalThis.fetch;
  const cookie=await seal(JSON.stringify({nonce:"work",uid:a.id,verifier:"verifier",expires:Date.now()+60000}),env);
  const scope="openid email https://www.googleapis.com/auth/calendar.app.created";
  const request=()=>new Request("https://mb-beauty.leonforge.workers.dev/api/google-calendar/callback?state=work&code=test",{headers:{cookie:"mb_google_connect="+cookie}});
  let email="another@example.invalid", writable=false;
  const saved=[];
  globalThis.fetch=async (url,options={})=>{
    const u=new URL(url);
    if(u.hostname==="oauth2.googleapis.com")return Response.json({access_token:"token",refresh_token:"cal-refresh",scope});
    if(u.hostname==="openidconnect.googleapis.com")return Response.json({email,email_verified:true});
    if(u.pathname.endsWith("/staff_profiles"))return Response.json([{is_active:true,must_change_password:false,professional_key:"nurme",role:"owner"}]);
    if(u.hostname==="www.googleapis.com"){
      assert.equal(u.pathname,"/calendar/v3/calendars/original");
      if (options.method==="PATCH"&&!writable) return new Response(null,{status:403});
      return Response.json({summary:"Citas MB Nurme Beauty"});
    }
    if(u.searchParams.has("nonce"))return Response.json([{connected_by:a.id,calendar_id:"original"}]);
    saved.push(JSON.parse(options.body));return Response.json([]);
  };
  try {
    assert.match((await calendarRoute(request(),env)).headers.get("location"),/result=account$/);
    email="mbnurmebeauty@gmail.com";
    assert.match((await calendarRoute(request(),env)).headers.get("location"),/result=account$/);
    assert.equal(saved.length,0);
    writable=true;
    assert.match((await calendarRoute(request(),env)).headers.get("location"),/result=connected$/);
    assert.equal(saved[0].calendar_id,"original");
    assert.ok(!("cursor" in saved[0]));
    assert.equal(await unseal(saved[0].refresh_token,env),"cal-refresh");
    assert.equal(senderAddress("another@example.invalid"),email);
  } finally {globalThis.fetch=original;}
});

test("calendar audit compares all pages and does not expose client or event data",async()=>{
  const original=globalThis.fetch;
  const second={...a,id:"172c89b0-a89e-474b-b5c9-ce5fca525a20"};
  const third={...a,id:"272c89b0-a89e-474b-b5c9-ce5fca525a20"};
  globalThis.fetch=async (url,options={})=>{
    const u=new URL(url);
    if(u.hostname==="oauth2.googleapis.com")return Response.json({access_token:"token"});
    assert.equal(options.method,"GET");
    if(u.pathname.endsWith("/appointments"))return Response.json([a,second,third]);
    assert.equal(u.searchParams.get("timeZone"),"Atlantic/Canary");
    if(u.searchParams.has("pageToken"))return Response.json({items:[{id:eventId(second.id)},{id:"manual"},{id:"mb"+"a".repeat(32)}]});
    return Response.json({items:[projectEvent(a)],nextPageToken:"next"});
  };
  try {
    const {differences,...summary}=await auditCalendar(env,{calendar_id:"original",refresh_token:await seal("test",env)});
    assert.equal(differences.length,4);
    assert.ok(!JSON.stringify(differences).includes(a.id));
    assert.deepEqual(summary,{expected:3,found:3,missing:1,wrongTime:1,noReminder:1,extra:1});
  } finally {globalThis.fetch=original;}
});

test("calendar audit uses the current account defaults only when the event inherits them",async()=>{
  const original=globalThis.fetch;
  let defaults=[{method:"popup",minutes:30}];
  let reminders={useDefault:true};
  globalThis.fetch=async url=>{
    const u=new URL(url);
    if(u.hostname==="oauth2.googleapis.com")return Response.json({access_token:"token"});
    if(u.pathname.endsWith("/appointments"))return Response.json([a]);
    assert.match(u.searchParams.get("fields"),/defaultReminders/);
    return Response.json({defaultReminders:defaults,items:[{...projectEvent(a),reminders}]});
  };
  try {
    const connection={calendar_id:"original",refresh_token:await seal("test",env)};
    const missing=async()=> (await auditCalendar(env,connection)).noReminder;
    assert.equal(await missing(),0);
    reminders={useDefault:false};
    assert.equal(await missing(),1);
    reminders={useDefault:true};
    defaults=[{method:"email",minutes:30},{method:"popup",minutes:10}];
    assert.equal(await missing(),1);
    reminders={useDefault:false,overrides:[{method:"popup",minutes:30}]};
    assert.equal(await missing(),0);
  } finally {globalThis.fetch=original;}
});
