'use strict';
const KB = (() => {
  const stop = new Set(('как кто что кому какие какую какая какими какой чем для если когда сколько откуда куда зачем почему где чего можно надо нужно может быть при или про без это эту эти его это его из на такой такая таким таких каком каких этот еще их чтобы что вам мне есть ли во до за со не по из под так чтобы через для чем них про между такое там вот кто том где ещё нужно это же вы мы мне мой найти покажи дай расскажи каких всю какой какие чем какой какому какая мне лучше будут при котором эта который которой который года и в к о у с а я').split(' '));
  const aliases = new Map();
  function norm(s){return s.toLowerCase().replace(/ё/g,'е').replace(/³/g,'3').replace(/²/g,'2').replace(/м\s*3\b/g,'м3').replace(/p\s*&\s*l/g,'pnl').replace(/[аa]2[аa]/g,'a2a').replace(/[аa](?=0\d+)/g,'а')}
  function tokens(s){return norm(s).match(/[a-zа-я0-9]+/g)||[]}
  const surnames=['доманицк','верховск','гуреев','кантор','клочко','макин','майтак','нейчев','петухов','себрант'];
  function surname(s){
    const name=surnames.find(p=>s.startsWith(p)&&/^(а|у|е|ом|ым|ий|ого|ому|им|ом|ой|ого)?$/.test(s.slice(p.length)));
    return name||'';
  }
  function stem(s){
    if(s.length>4){const name=surname(s);if(name)return name}

    if(!/[а-я]/.test(s)||s.length<=3)return s;
    let t=s.replace(/(иями|остью|енией|иями|ему|ому|его|ого|ыми|ими|ями|ами|иях|иям|ией|ия|ии|ию|ие|ий|ия|ов|ев|ей|ом|ем|ах|ях|ую|юю|ые|ые|ой|ый|ая|яя|ое|ее|ым|им|ам|ям|а|о|ы|у|ю|е|ь|и|я)$/,'');
    return t.length>=3?t:s;
  }
  for(const a of [
    ['ии','ai','иишный'],['агент','агенты','agent','agents','агентный'],['llm','ллм','языковаямодель'],
    ['rock','рок','рокпро','rockpro'],['зевс','zevs','zeus'],['partners','партнерс'],['light','лайт'],
    ['чатгпт','chatgpt'],['внедрение','внедрить'],['клиент','заказчик'],['онтология','онтологический','ontology'],
    ['доработка','доработок','доработки','правки','исправление','переделка','переделывать'],['прибыль','прибыльность'],['себестоимость','затраты','стоимость','издержки','стоит','цена'],
    ['передать','передача','передает','передают','передавать'],['метрики','показатели'],['поставки','поставка'],
    ['граф','графы','graph'],['проектировщик','проектировщиков','проектировщики'],['экспертиза','экспертизы','экспертизой','экспертизе','экспертизу'],['чертеж','чертежей','чертежи','чертежом'],['заявка','заявок','заявки'],['закупки','закупок','закупочная'],['поставщик','поставщиков'],['проверить','проверяет','проверяют','проверка','проверять','проверок'],['согласовать','согласование'],
    ['выгода','эффект','эффективность','польза'],['возвращает','возврат','вернуть'],['оплата','платеж'],['выбрать','выбор'],
    ['рекомендательный','рекомендательные','рекомендации'],['рассчитать','посчитать','расчет'],['аудит','аудитор'],
    ['модуль','модульный','модули','модулей'],['экземпляр','индивид'],['банковский','банк'],['логистический','логистика'],
    ['м3','кубометр','кубов','куб'],['слайд','слайда','слайды','страница'],['контроль','контролировать'],['связать','связь','связи'],
    ['диаграмма','схема'],['архитектор','архитектора'],['архитектура','архитектурный'],['регламент','правило']
  ])for(const w of a)aliases.set(stem(w),stem(a[0]));
  function token(w){let t=stem(w);return aliases.get(t)||t}
  function words(s){return [...new Set(tokens(s).filter(w=>(!stop.has(w)&&w.length>1)||/^\d+$/.test(w)).map(token))]}
  function compile(raw){
    let idx=Object.create(null);
    raw.docs.forEach((d,i)=>{
      const scores=new Map();
      for(const [s,b] of [[d.body,1],[d.meta,4],[d.author,5],[d.tags.join(' '),7],[d.title,d.kind===2?3:9],[d.sources.map(x=>x.label).join(' '),1]]){
        for(const w of words(s))scores.set(w,Math.max(scores.get(w)||0,b));
      }
      for(const [w,b] of scores)(idx[w]??=[]).push(i*10+b);
    });
    return {...raw,idx}
  }
  const repo='https://github.com/Sdgit77/light-and-partners/blob/main/';
  const site='https://sdgit77.github.io/light-and-partners/';
  function href(path){
    const area=path.startsWith('../')?path.slice(3):'skolkovo/'+path;
    return (/\.(pdf|docx|xlsx|pptx|zip|html|svg)(?:#|$)/.test(area)?site:repo)+area
  }
  function init(data){
    const {docs,idx,groups,kinds}=data;
    const dict=Object.keys(idx).sort(),ids=new Map(docs.map((d,i)=>[d.id,i]));
    const lookup=key=>Object.hasOwn(idx,key)?idx[key]:[];
    const titles=docs.map(d=>norm(d.title)),textCache=[];
    const text=i=>textCache[i]??(textCache[i]=norm(docs[i].body));
    const searchable=i=>[titles[i],text(i),norm(docs[i].meta),norm(docs[i].tags.join(' '))].join(' ');
    const teachers=new Map();
    function byTeacher(t){
      if(!teachers.has(t)){
        teachers.set(t,docs.map(d=>d.author.toLowerCase().split(' ').some(w=>token(w)===t)||
          d.sources.some(s=>tokens(s.label).some(w=>token(w)===t))));
      }
      return teachers.get(t);
    }
    const priorities=[5,2,.3,1.2,.6,2,1.5];
    function query(q='',opts={}){
      const terms=words(q.trim()).slice(0,20);
      const exact=Array.from(q.matchAll(/["«]([^"»]+)["»]/g),m=>norm(m[1]));
      const phrase=norm(q.trim().replace(/["«»]/g,'')).replace(/\s+/g,' ');
      const score=new Float64Array(docs.length), matched=new Uint8Array(docs.length);
      let known=0;
      for(const w of terms){
        const hits=lookup(w), listings=[[hits,1]];
        if(!hits.length&&w.length>=3){
          let l=0,h=dict.length;
          while(l<h){const m=(l+h)>>1;if(dict[m]<w)l=m+1;else h=m}
          for(let j=l;j<dict.length&&j<l+32&&dict[j].startsWith(w);j++)listings.push([idx[dict[j]],.66]);
        }
        const n=listings.reduce((a,v)=>a+v[0].length,0);
        if(!n)continue;
        known++;
        const idf=.7+Math.log(1+docs.length/n);
        const seen=listings.length>1?new Set():null;
        for(const [list,f] of listings)for(const val of list){
          const i=Math.floor(val/10), weight=val%10;
          if(seen&&seen.has(i))continue;
          if(seen)seen.add(i);
          score[i]+=f*idf*(1+weight*.15);matched[i]++;
        }
      }
      const filter=opts.saved?new Set(opts.saved):null;
      const by=opts.author?token(norm(opts.author).trim().split(/\s+/).at(-1)):'';
      const wantsDefinition=/что такое|что значит|определени|что означает/i.test(q);
      const includeTeacher=by?byTeacher(by):null;
      let best=0, rows=[];
      for(let i=0;i<docs.length;i++){
        const d=docs[i];
        if(opts.part&&d.part!==+opts.part||opts.kind!==undefined&&opts.kind!==''&&+opts.kind!==d.kind)continue;
        if(by&&!includeTeacher[i])continue;
        if(filter&&!filter.has(d.id))continue;
        if(terms.length&&(!known||matched[i]===0))continue;
        if(exact.length&&!exact.every(t=>searchable(i).includes(t)))continue;
        if(!terms.length&&phrase&&!searchable(i).includes(phrase))continue;
        let rank=0;
        if(terms.length||phrase){
          rank=score[i]+matched[i]*1.6+priorities[d.kind];
          if(phrase&&(titles[i].includes(phrase)||d.tags.some(t=>norm(t)===phrase)))rank+=8;
          if(matched[i]===known)rank+=4;
          if(d.meta==='Преподаватель'&&terms.includes(token(norm(d.author.split(' ').at(-1))))&&matched[i]===known)rank+=30;
          if((wantsDefinition||terms.length===1)&&d.kind===3&&matched[i]===known){
            const def=norm(d.body.slice(0,280)).match(/([а-яa-z0-9]+)\s+[–—-]\s+(?:это|модель|формальн|набор|систем|способ|метод|процесс)/);
            if(def&&terms.includes(token(def[1])))rank+=16;
          }
          if(titles[i]===phrase&&d.kind!==5)rank+=6;
          if(d.kind===5&&d.sources.length===1)rank-=9;
          if(d.kind===6&&d.meta.startsWith('Расписание')&&!phrase.includes('расписан'))rank-=7;
          if(phrase.includes(' ')&&text(i).includes(phrase))rank+=9.2;
          if(terms.length<4&&!phrase.includes('расписан')&&d.kind===3&&norm(d.body.slice(0,110)).includes(phrase))rank+=3;
        }
        if(matched[i]>best)best=matched[i];
        rows.push({i,rank,n:matched[i]});
      }
      const cutoff=best===0?0:Math.ceil(best*.65);
      if(terms.length>1&&!exact.length&&best===1&&known>=3)rows=[];
      if(terms.length>=2&&known*2<terms.length)rows=[];
      if(terms.length===2&&known===1&&!exact.length&&!/^(покаж|расскаж|сдела|ищ|проясн)/.test(terms[0]))rows=[];
      const list=rows.filter(r=>r.n>=cutoff).sort((a,b)=>b.rank-a.rank||a.i-b.i).map(r=>r.i);
      return {list,terms,partial:!!list.length&&best<terms.length,known,best};
    }
    function item(i){const d=docs[i];const {anchors,...item}=d;return {...item,section:groups[d.part-1],type:kinds[d.kind],sources:d.sources.map(s=>({...s,url:href(s.path)}))}}
    function asText(i){const d=item(i);return d.title+'\n'+d.meta+'\n\n'+d.body+'\n\n'+d.sources.map(s=>s.label+' — '+s.url).join('\n')}
    return {query,item,asText,ids,docs,groups,kinds,token,tokens,norm,href}
  }
  return {init,compile};
})();
if(typeof module!=='undefined'&&module.exports){
  module.exports=KB;
  if(require.main===module){
    const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    process.stdout.write(JSON.stringify(KB.compile(input)));
  }
}
