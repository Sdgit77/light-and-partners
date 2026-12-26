'use strict';
const assert=require('node:assert/strict');
const load=require('./search.cjs'),cases=require('./src/examples.json'),t0=performance.now(),e=load();
const find=(q,opts)=>e.query(q,opts).list.map(i=>e.docs[i]);
const elapsed=performance.now()-t0;
assert.equal(e.ids.size,e.docs.length);
const counts=e.kinds.map((_,k)=>find('',{kind:k}).length);
for(const part of [1,2,3]){
 const docs=find('',{part});
 assert(docs.length>0&&docs.every(d=>d.part===part));
 assert.ok(docs.some(x=>x.kind===0));
}
for(const d of find('',{kind:0}))assert.equal(find(d.title)[0].id,d.id);
assert.equal(find('Гуреев').length,find('Гуреева').length);
assert.equal(find('A007').length,find('А007').length);
assert.equal(find('',{author:'Нейчева'}).length,find('',{author:'нейчев'}).length);
assert(find('ЗЕВС').length>0);
assert(find('"Память компании хранит накопленный опыт"').length>0);
assert(find('возврат сюрпризззз111').length===0);
assert(find('Кто такой Майтак?')[0].title==='Олег Майтак');
assert(find('Что такое онтология?')[0].body.includes('Онтология — это'));
assert(find('реестр замечаний экспертизы')[0].title.includes('экспертиз'));
const practice=find('Light & Partners');
assert.equal(practice.length,6);
assert(practice.every(d=>d.part===3 && d.kind===0 && d.tags.includes('Light & Partners')));
let times=[],first=0;
for(const test of cases){
 let start=performance.now(),r=e.query(test.q);times.push(performance.now()-start);
 const n=r.list.findIndex(i=>e.docs[i].title===test.title);
 if(n===0)first++;
 assert(n>=0&&n<5,test.q);
}
times.sort((a,b)=>a-b);
console.log({counts,records:e.docs.length,examples:cases.length,first,loadMs:Math.round(elapsed),medianMs:times[Math.floor(times.length/2)].toFixed(2),maxMs:times.at(-1).toFixed(2)});
