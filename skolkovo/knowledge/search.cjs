#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const KB=require('./src/engine.cjs');
function load(){
  const file=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  const payload=file.match(/<script id="data" type="application\/octet-stream">([A-Za-z0-9+/=]+)<\/script>/);
  if(!payload)throw new Error('Нет индекса. Запустите python3 src/build.py');
  return KB.init(JSON.parse(zlib.gunzipSync(Buffer.from(payload[1],'base64'))));
}
module.exports=load;
if(require.main===module){
 const args=process.argv.slice(2),opts={},term=[];
 let limit=5,asJSON=false,id='';
 function fail(s){console.error(s);process.exit(2)}
 for(let i=0;i<args.length;i++){
   let a=args[i];
   if(a==='--part'){opts.part=Number(args[++i]);if(![1,2,3].includes(opts.part))fail('Номер раздела от 1 до 3')}
   else if(a==='--limit'){limit=Number(args[++i]);if(!Number.isInteger(limit)||limit<1||limit>100)fail('Количество от 1 до 100')}
   else if(a==='--json')asJSON=true;
   else if(a==='--id')id=args[++i]||fail('Укажите код записи');
   else if(a==='--kind'){opts.kind=Number(args[++i]);if(!Number.isInteger(opts.kind)||opts.kind<0||opts.kind>6)fail('Тип от 0 до 6')}
   else if(a==='--author')opts.author=args[++i]||fail('Укажите фамилию');
   else if(a==='--help'||a==='-h'){console.log('node search.cjs "тема" [--part 1|2|3] [--kind 0..6] [--author Фамилия] [--limit 5] [--json]\nnode search.cjs --id КОД');process.exit(0)}
   else if(a.startsWith('--'))fail('Неизвестный параметр '+a);
   else term.push(a);
 }
 const e=load(),q=term.join(' ');
 const r=id?{list:e.ids.has(id)?[e.ids.get(id)]:[],partial:false}:e.query(q,opts);
 const chosen=r.list.slice(0,limit);
 if(asJSON)console.log(JSON.stringify({query:q,total:r.list.length,partial:r.partial,results:chosen.map(i=>e.item(i))},null,2));
 else{
   console.log('Найдено '+r.list.length+(r.partial?' · частичное совпадение':''));
   for(let i of chosen)console.log('\n['+e.docs[i].id+'] '+e.asText(i));
 }
}
