import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const source=await readFile(new URL('../lib/loyalty/animation.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {loyaltyAnimation,readLoyaltySeen}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const card=(count,cycle=1)=>({id:'demo',cycle,stamps:Array.from({length:count},(_,i)=>({position:i+1,date:`2026-12-${String(i+1).padStart(2,'0')}`,kind:i?'appointment':'welcome'}))});
test('welcome is shown once; polling and a persisted reload do not replay it',()=>{
 const first=loyaltyAnimation(card(1),null);assert.equal(first.animation.kind,'welcome');
 const restored=readLoyaltySeen(JSON.stringify(first.seen));
 assert.equal(loyaltyAnimation(card(1),restored).animation,null);
});
test('only new stamp positions animate, including stamps earned while the page was closed',()=>{
 const seen=loyaltyAnimation(card(2),null).seen;
 const result=loyaltyAnimation(card(4),seen);assert.equal(result.animation.kind,'stamp');assert.deepEqual(result.animation.positions,[3,4]);
 assert.equal(loyaltyAnimation(card(4),result.seen).animation,null);
});
test('sixth stamp announces the reward without replaying the previous five',()=>{
 const seen=loyaltyAnimation(card(5),null).seen;
 const result=loyaltyAnimation(card(6),seen);assert.equal(result.animation.reward,true);assert.deepEqual(result.animation.positions,[6]);
});
test('redemption starts a new cycle without a fake stamp; its first real stamp animates',()=>{
 const seen=loyaltyAnimation(card(6),null).seen;
 const empty=loyaltyAnimation(card(0,2),seen);assert.equal(empty.animation,null);
 const next=loyaltyAnimation(card(1,2),empty.seen);assert.equal(next.animation.kind,'stamp');assert.deepEqual(next.animation.positions,[1]);assert.equal(next.animation.reward,false);
});
test('transient missing stamps do not erase animation memory or create replay',()=>{
 const seen=loyaltyAnimation(card(3),null).seen;
 const transient=loyaltyAnimation(card(1),seen);
 assert.equal(loyaltyAnimation(card(3),transient.seen).animation,null);
});
test('malformed device memory is ignored safely',()=>{
 for(const value of [null,'bad','{}','{"welcome":true,"cycle":0,"stamps":[]}','{"welcome":true,"cycle":1,"stamps":[1]}'])assert.equal(readLoyaltySeen(value),null);
});
