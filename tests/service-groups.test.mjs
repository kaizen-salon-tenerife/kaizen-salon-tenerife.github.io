import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const code=ts.transpileModule(await readFile(new URL('../lib/service-groups.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {groupBookingServices}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('new categories are bookable alongside the established catalog, preserving service order',()=>{
 const items=[{id:'new-2',category:'Masajes',professionalKey:'nurme',sortOrder:30},{id:'old',category:'Manicura y uñas',professionalKey:'nurme',sortOrder:10},{id:'new-1',category:'Masajes',professionalKey:'nurme',sortOrder:20}];
 const groups=groupBookingServices(items);assert.deepEqual(groups.map(g=>g.name),['Manicura y uñas','Masajes']);assert.deepEqual(groups[1].items.map(s=>s.id),['new-1','new-2']);
});
test('hidden services and former staff do not appear in client reservations',()=>{
 assert.deepEqual(groupBookingServices([{category:'Masajes',professionalKey:'nurme',sortOrder:10,isActive:false},{category:'Tatuajes',professionalKey:'sarai',sortOrder:20,isActive:true}]),[]);
 assert.deepEqual(groupBookingServices([]),[]);
});
