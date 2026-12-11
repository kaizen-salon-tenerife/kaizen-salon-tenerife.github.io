import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const data=s=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const projection=data(await readFile(new URL('../lib/google-calendar/projection.ts',import.meta.url),'utf8'));
const calendar=data((await readFile(new URL('../lib/google-calendar/server.ts',import.meta.url),'utf8')).replace('"./projection"',JSON.stringify(projection)));
const validation=data(await readFile(new URL('../lib/customer-email.ts',import.meta.url),'utf8'));
const {validCustomerEmail}=await import(validation);
const source=(await readFile(new URL('../lib/customer-emails/server.ts',import.meta.url),'utf8')).replace('"../google-calendar/server"',JSON.stringify(calendar)).replace('"../customer-email"',JSON.stringify(validation));
const {customerEmailRaw,customerEmailContent,deliverCustomerEmails,customerEmailUnsubscribe}=await import(data(source));
const {seal}=await import(calendar);
const env={SUPABASE_SECRET_KEY:'test',GOOGLE_CALENDAR_ENCRYPTION_KEY:'ab'.repeat(32),GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test'};
const id='11111111-1111-4111-8111-111111111111';
const snap={name:'Ana <script>',reference:'KZ-ABC123',services:'Uñas & cejas',startsAt:'2027-07-12T09:15:00',endsAt:'2027-07-12T10:30:00'};
const unsubscribe='a'.repeat(64);
test('email validates optional recipient and rejects header injection',()=>{
 for(const email of ['ana@example.com','ana+reserva@gmail.com'])assert.equal(validCustomerEmail(email),true);
 for(const email of ['',null,'ana@local','a@example.com\r\nBcc: other@example.com','a @example.com','x'.repeat(255)+'@gmail.com'])assert.equal(validCustomerEmail(email),false);
 assert.throws(()=>customerEmailRaw('a@example.com\nBcc:b@example.com','confirmed',snap,unsubscribe,id));
});
test('personalized multipart template preserves Canary time, accents, escaping and all booking details',()=>{
 const raw=Buffer.from(customerEmailRaw('ana@example.com','confirmed',snap,unsubscribe,id),'base64url').toString();
 assert.match(raw,/To: ana@example.com\r\n/);assert.doesNotMatch(raw,/Bcc:|Cc:/);
 const parts=[...raw.matchAll(/Content-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n--/g)].map(m=>Buffer.from(m[1],'base64').toString());
 assert.equal(parts.length,2);for(const p of parts){assert.ok(p.includes('KZ-ABC123'));assert.ok(p.includes('09:15–10:30 h'));assert.ok(p.includes('/mi-cita'));assert.ok(p.includes('/avisos-cita#'+unsubscribe));assert.ok(!p.includes('\uFFFD'));assert.ok(p.includes('María Luisa'));}
 assert.ok(parts[1].includes('Ana &lt;script&gt;'));assert.ok(parts[1].includes('Uñas &amp; cejas'));assert.ok(!parts[1].includes('<script>'));
 assert.match(customerEmailContent('modified',snap,unsubscribe).html,/#32724f/);
 assert.match(customerEmailContent('cancelled',snap,unsubscribe).html,/#9d3037/);
 assert.match(customerEmailContent('reminder',snap,unsubscribe).title,/recordamos/);
});
test('claimed deliveries recheck consent and revision, send to one recipient, retry rejection but never ambiguous send',async()=>{
 for(const scenario of ['sent','disabled','stale','changed-during-refresh','network','rate-limit','bad-recipient','auth-error']){
  const original=globalThis.fetch,writes=[];let sends=0,reads=0;const refresh=await seal('refresh',env);
  globalThis.fetch=async(url,init={})=>{
   const u=new URL(url);
   if(u.hostname==='oauth2.googleapis.com'){if(scenario==='auth-error')return Response.json({}, {status:400});return Response.json({access_token:'token'});}
   if(u.hostname==='gmail.googleapis.com'){sends++;assert.equal(init.method,'POST');const mail=Buffer.from(JSON.parse(init.body).raw,'base64url').toString();assert.match(mail,/To: ana@example.com/);if(scenario==='network')throw new Error('timeout');return Response.json({}, {status:scenario==='rate-limit'?429:scenario==='bad-recipient'?400:200});}
   if(u.pathname.endsWith('/claim_customer_email_jobs'))return Response.json([{id,booking_id:id,claim_id:id,revision:1,kind:'reminder',snapshot:snap,attempts:1}]);
   if(u.pathname.endsWith('/owner_alert_settings'))return Response.json([{email_enabled:true,email_refresh_token:refresh}]);
   if(u.pathname.endsWith('/customer_email_subscriptions')){reads++;return Response.json([{email:'ana@example.com',unsubscribe_token:unsubscribe,disabled_at:scenario==='disabled'?'now':null,revision:scenario==='stale'||(scenario==='changed-during-refresh'&&reads>1)?2:1}]);}
   if(u.pathname.endsWith('/customer_email_jobs')){assert.equal(u.searchParams.get('claim_id'),'eq.'+id);writes.push(JSON.parse(init.body));return Response.json([]);}
   throw new Error('Unexpected request');
  };
  try{
   await deliverCustomerEmails(env);
   const expected={sent:'sent',disabled:'skipped',stale:'skipped','changed-during-refresh':'skipped',network:'uncertain','rate-limit':'pending','bad-recipient':'failed','auth-error':'pending'}[scenario];
   assert.equal(writes.at(-1)?.status,expected,scenario);assert.equal(sends,['disabled','stale','changed-during-refresh','auth-error'].includes(scenario)?0:1,scenario);
  }finally{globalThis.fetch=original;}
 }
});
test('unsubscribe needs explicit same-origin POST; GET does not change anything',async()=>{
 const url='https://mb-beauty.leonforge.workers.dev/api/customer-emails/unsubscribe';
 assert.equal((await customerEmailUnsubscribe(new Request(url),env)).status,405);
 assert.equal((await customerEmailUnsubscribe(new Request(url,{method:'POST',headers:{origin:'https://evil.example'}}),env)).status,403);
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async(u,i)=>{calls++;assert.ok(u.endsWith('/rpc/disable_customer_email'));assert.deepEqual(JSON.parse(i.body),{p_token:unsubscribe});return Response.json(null);};
 try{const response=await customerEmailUnsubscribe(new Request(url,{method:'POST',headers:{origin:'https://mb-beauty.leonforge.workers.dev','Content-Type':'application/json'},body:JSON.stringify({token:unsubscribe})}),env);assert.equal(response.status,200);assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
