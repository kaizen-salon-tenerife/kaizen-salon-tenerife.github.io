import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const code=ts.transpileModule(await readFile(new URL('../lib/nail-studio.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {DEFAULT_NAIL_DESIGN,decodeNailDesign,describeNailDesign,encodeNailDesign,presetNailDesign,referenceNailDesign,validNailDesign,nailPresets,realNailReferences}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('shared designs preserve per-finger styles, technique, XL length, finish and reference without hand customization',()=>{
 const d={...referenceNailDesign(3,'softgel'),length:'xl',nails:DEFAULT_NAIL_DESIGN.nails.map((n,i)=>({...n,color:i===1?'#123456':n.color}))};
 assert.deepEqual(decodeNailDesign(encodeNailDesign(d)),d);
 assert.equal(validNailDesign(d),true);assert.ok(!Object.hasOwn(d,'skin'));
 assert.match(describeNailDesign(d),/Softgel/);assert.match(describeNailDesign(d),/XL/);assert.match(describeNailDesign(d),/#123456/);assert.match(describeNailDesign(d),/trabajo real 4/);
 const note=`Idea de uñas: ${describeNailDesign(d).split('.')[0]}. Diseño: https://mb-beauty.leonforge.workers.dev/disena-tus-unas?d=${encodeNailDesign(d)}`;
 assert.ok(note.length<=400);assert.deepEqual(decodeNailDesign(new URL(note.split('Diseño: ')[1]).searchParams.get('d')),d);
});
test('invalid or unsafe URL/storage designs are rejected without rendering arbitrary styles',()=>{
 for(const value of [null,'','2.unknown','x'.repeat(241),'2.semi.almond.medium.gloss.url(evil)._.'+'123456-solid.'.repeat(5)])assert.equal(decodeNailDesign(value),null);
 for(const override of [{accent:'red'},{manicure:'fake'},{shape:'url(javascript:1)'},{length:'huge'},{reference:5},{finish:'fake'},{nails:[]},{nails:[...DEFAULT_NAIL_DESIGN.nails.slice(1),{color:'#123456',pattern:'<script>'}]}])assert.equal(validNailDesign({...DEFAULT_NAIL_DESIGN,...override}),false);
});
test('all inspiration presets and real-photo templates create distinct, editable five-nail designs',()=>{
 for(let i=0;i<nailPresets.length;i++){const d=presetNailDesign(i,'acrylic');assert.equal(d.manicure,'acrylic');assert.ok(validNailDesign(d));assert.deepEqual(decodeNailDesign(encodeNailDesign(d)),d);assert.equal(new Set(d.nails).size,5);}
 for(let i=0;i<realNailReferences.length;i++){const d=referenceNailDesign(i);assert.ok(validNailDesign(d));assert.equal(d.reference,i);assert.deepEqual(decodeNailDesign(encodeNailDesign(d)),d);}
 assert.notEqual(encodeNailDesign(referenceNailDesign(0)),encodeNailDesign(referenceNailDesign(1)));
});
