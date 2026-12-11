// Interactive local QA: fake staff, fake catalog, no production requests or writes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const source=await readFile('tests/loyalty-preview.mjs','utf8');
const serviceFixture=`
const fixtureFetch=globalThis.fetch;
const fixtureServices=[{id:'qa-manicura',category:'Manicura y uñas',name:'Manicura de ejemplo',duration_minutes:60,duration_label:'1 h aprox.',price_label:'25 €',professional_key:'nurme',is_active:true,sort_order:10},{id:'qa-masaje',category:'Masajes',name:'Masaje de categoría nueva',duration_minutes:45,duration_label:'45 min aprox.',price_label:'30 €',professional_key:'nurme',is_active:true,sort_order:20}];
globalThis.fetch=async(input,options={})=>{
 const u=new URL(input);
 if(u.hostname==='gwndpaeebjtoowuzkywz.supabase.co'&&u.pathname==='/rest/v1/services'){
  if(options.method==='POST'){
   const body=JSON.parse(options.body);if(fixtureServices.some(s=>s.id===body.id))return Response.json([]);
   const saved={...body,created_at:new Date().toISOString(),updated_at:new Date().toISOString()};fixtureServices.push(saved);return Response.json([saved]);
  }
  let rows=fixtureServices;const filter=u.searchParams.get('id');
  if(filter?.startsWith('eq.'))rows=rows.filter(s=>s.id===filter.slice(3));
  if(options.method==='PATCH'){for(const row of rows)Object.assign(row,JSON.parse(options.body));return Response.json(rows);}
  if(u.searchParams.get('is_active')==='eq.true')rows=rows.filter(s=>s.is_active);
  if(u.searchParams.get('select')==='sort_order')rows=[...rows].sort((a,b)=>b.sort_order-a.sort_order).slice(0,1);
  return Response.json(rows);
 }
 return fixtureFetch(input,options);
};
`;
await mkdir('outputs',{recursive:true});
await writeFile('outputs/services-fixture.mjs',source.replace("await mkdir('outputs',{recursive:true});",serviceFixture+"\nawait mkdir('outputs',{recursive:true});"));
await import('../outputs/services-fixture.mjs');
