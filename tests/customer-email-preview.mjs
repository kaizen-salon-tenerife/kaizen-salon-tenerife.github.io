// Local QA only: no external messages or production writes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import ts from 'typescript';
const data=s=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const validation=data(await readFile('lib/customer-email.ts','utf8'));
const calendar=data('export const db=()=>{}; export const token=()=>{}; export const unseal=()=>{};');
const src=(await readFile('lib/customer-emails/server.ts','utf8')).replace('"../customer-email"',JSON.stringify(validation)).replace('"../google-calendar/server"',JSON.stringify(calendar));
const {customerEmailContent}=await import(data(src));
const fixture=`
const originalFetch=globalThis.fetch;
globalThis.fetch=async(input,options={})=>{
 const u=new URL(input),b=options.body?JSON.parse(options.body):{};
 if(u.pathname==='/rest/v1/rpc/create_public_booking_with_email')return Response.json({ok:true,reference:'KZ-PRUEBA',emailRequested:b.p_email_consent});
 return originalFetch(input,options);
};
`;
await mkdir('outputs',{recursive:true});
const snapshot={name:'María Ejemplo',reference:'KZ-PRUEBA',services:'Manicura semipermanente, Pedicura',startsAt:'2026-12-15T10:15:00',endsAt:'2026-12-15T12:00:00'};
for(const kind of ['confirmed','reminder','modified','cancelled'])await writeFile('outputs/customer-email-'+kind+'.html',customerEmailContent(kind,snapshot,'a'.repeat(64)).html);
let server=await readFile('scripts/preview-server.mjs','utf8');
server=server.replace('const options = { method: req.method, headers: req.headers };',`if(url.pathname.startsWith('/__email/')){const kind=url.pathname.slice(9);if(['confirmed','reminder','modified','cancelled'].includes(kind)){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await readFile('outputs/customer-email-'+kind+'.html'));return;}}const options = { method: req.method, headers: req.headers };`);
await writeFile('outputs/customer-base-server.mjs',server);
let loyalty=await readFile('tests/loyalty-preview.mjs','utf8');
loyalty=loyalty.replace("await mkdir('outputs',{recursive:true});",fixture+"\nawait mkdir('outputs',{recursive:true});");
loyalty=loyalty.replace("readFile('scripts/preview-server.mjs'","readFile('outputs/customer-base-server.mjs'");
await writeFile('outputs/customer-loyalty-preview.mjs',loyalty);
let services=await readFile('tests/service-creation-preview.mjs','utf8');
services=services.replace("readFile('tests/loyalty-preview.mjs'","readFile('outputs/customer-loyalty-preview.mjs'");
await writeFile('outputs/customer-service-preview.mjs',services);
await import('../outputs/customer-service-preview.mjs');
