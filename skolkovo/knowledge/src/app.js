'use strict';
const $=s=>document.getElementById(s);
const paths={
  bookmark:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5 A7.5 7.5 0 1 1 18 10.5M16 16L21 21',
  down:'M6 9l6 6 6-6',close:'M5 5l14 14M5 19L19 5',
  folder:'M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7ZM2 10h20',
  external:'M6 18L18 6M6 6h12v12',back:'M20 12H4M10 6l-6 6 6 6',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2q0-4 5-4h6q5 0 5 4v2',
  copy:'M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H10a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1ZM15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  link:'M10 14l4-4M13 6l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0M11 18l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0',
  download:'M12 3v12M6 10l6 6 6-6M3 16v4h18v-4',
  all:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  strategy:'M3 18l6-7 4 3 8-9M14 5h7v7',
  structure:'M9 2h6v6H9ZM2 16h6v6H2ZM16 16h6v6h-6ZM12 8v4M5 16v-4h14v4',
  practice:'M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V4h8v3M2 12q10 4 20 0M12 13v3'
};
function svg(n){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`}
const icon=n=>'<i>'+svg(n)+'</i>';
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=svg(n.dataset.icon));
function illustration(){
  let s='<defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".95" fill="#a8ead5" opacity=".32"/></pattern><linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".42" stop-color="white"/></linearGradient><mask id="m"><rect width="520" height="280" fill="url(#fade)"/></mask></defs><rect width="520" height="280" fill="url(#grid)" mask="url(#m)"/>';
  for(let i=0;i<3;i++){
    const ink=['#fac491','#9fd8c6','#bde9cf'][i], y=190-i*50;
    const pt=(u,v)=>[295+158*(u-v),y-66+66*(u+v)-Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*(i===2?48:14)];
    const edge=[pt(0,0),pt(1,0),pt(1,1),pt(0,1)];
    s+=`<polygon points="${edge.join(' ')}" fill="${['#9d4727','#216b5a','#0c453d'][i]}" fill-opacity=".86" stroke="${ink}" stroke-width="1.35"/>`;
    for(let k=1;k<15;k++){
      for(let a=0;a<2;a++){
        const points=Array.from({length:25},(_,j)=>pt(a?k/15:j/24,a?j/24:k/15));
        s+=`<polyline points="${points.join(' ')}" stroke="${ink}" opacity="${.3+i*.1}" stroke-width=".78"/>`
      }
    }
    edge.forEach(([x,v],j)=>{
      if(i&&j!==0)s+=`<path d="M${x} ${v}v50" stroke="${ink}" opacity=".72" stroke-width="1" stroke-dasharray="3 4"/>`;
      s+=`<circle cx="${x}" cy="${v}" r="3.1" fill="${ink}"/>`
    });
    if(i===2){
      const nodes=[[.133,.6],[.4,.733],[.533,.2],[.8,.33],[.73,.87]].map(p=>pt(...p));
      s+=`<polyline points="${nodes.join(' ')}" stroke="#fff6da" stroke-width="1.5"/>`;
      for(const [x,v] of nodes)s+=`<circle cx="${x}" cy="${v}" r="5" fill="#ff8852" stroke="#193d31" stroke-width="2"/>`
    }
  }
  $('art').innerHTML=s
}
illustration();
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt=n=>n.toLocaleString('ru-RU'), mobile=()=>matchMedia('(max-width:720px)').matches;
const site='https://sdgit77.github.io/light-and-partners/skolkovo/knowledge/';
const saveKey='lp-skolkovo-collection-v1';
let e,part=0,savedOnly=false,saved=new Set(),shown=[],current=-1,drawn=0,terms=[],timer,toastTimer,lastScroll=0;
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2300)}
async function copy(t){
  try{await Promise.race([navigator.clipboard.writeText(t),new Promise((_,err)=>setTimeout(err,1000))])}
  catch(_){
    const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.top='0';document.body.append(a);a.select();
    const ok=document.execCommand('copy');a.remove();if(!ok){toast('Выделите текст и скопируйте вручную');return}
  }
  toast('Скопировано')
}
function hi(s){
  if(!terms.length)return esc(s);
  return esc(s).replace(/[a-zа-яё0-9³²]+/gi,m=>{const t=e.token(e.norm(m));return terms.some(w=>w===t||w.length>=4&&t.startsWith(w))?'<mark>'+m+'</mark>':m})
}
function toggleButtons(){
  $('count').textContent=saved.size;
  $('collection').setAttribute('aria-pressed',savedOnly);
  $('export').hidden=!savedOnly||!saved.size;
  $('erase').hidden=!$('q').value;$('shortcut').hidden=!!$('q').value;
  $('reset').hidden=!($('q').value||part||$('kind').value||$('author').value||savedOnly);
  document.querySelectorAll('#parts button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.p===part))
}
function urlState(){
  const hash=new URLSearchParams();
  for(const [k,value] of [['q',$('q').value.trim()],['p',part],['k',$('kind').value],['a',$('author').value],['s',+savedOnly],['id',current>=0&&(!mobile()||$('panel').classList.contains('reading'))?e.docs[current].id:'']])if(value)hash.set(k,value);
  try{history.replaceState(null,'','#'+hash.toString())}catch(_){}
}
function excerpt(d){
  let t=d.body.replace(/\s+/g,' ');
  if(terms.length&&t.length>155){
    const m=Array.from(t.matchAll(/[a-zа-яё0-9³²]+/gi)).find(x=>terms.includes(e.token(e.norm(x[0]))));
    if(m&&m.index>68)t='…'+t.slice(m.index-40).replace(/^\S*\s/,'')
  }
  return t.slice(0,200)
}
function more(){
  const batch=shown.slice(drawn,drawn+40);
  $('list').insertAdjacentHTML('beforeend',batch.map(i=>{
    const d=e.docs[i];
    return `<button data-i="${i}" data-p="${d.part}" aria-current="${i===current}"><span class="by"><b></b><em>${e.kinds[d.kind]}</em> · <span>${esc(d.meta)}</span>${saved.has(d.id)?icon('bookmark'):''}</span><strong>${hi(d.title)}</strong><p>${hi(excerpt(d))}</p></button>`
  }).join(''));drawn+=batch.length;
  $('more').hidden=drawn>=shown.length;
}
function drawList(){
  $('list').innerHTML='';drawn=0;more();
  while(drawn<shown.length&&shown.indexOf(current)>=drawn)more();
  $('stream').scrollTop=0
}
const targets=new Map();
function indexSources(){
  e.docs.forEach((d,i)=>{
    const p=d.sources[0].path;
    if(d.kind===0||d.kind===5)return;
    if(!targets.has(p))targets.set(p,i);
    if(d.anchors)for(const a of d.anchors)targets.set(p.split('#')[0]+'#'+a,i);
    if(d.kind===1&&d.sources[1])targets.set(d.sources[1].path,i);
  })
}
function sourceRow(s,n,i){
  const label=esc(s.label);
  const row='<i>'+(n+1)+'</i><span>'+label+'</span>';
  const target=targets.get(s.path);
  const link='<a class="source" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">';
  if(target===undefined||target===i)return link+row+icon('external')+'</a>';
  const d=e.docs[target], clock=s.path.match(/#t-(\d\d)-(\d\d)-(\d\d)/);
  let excerpt=hi(d.body);
  if(clock){
    const stamp=clock.slice(1).join(':');
    if(d.body.includes(stamp)){
      excerpt=d.body.split('\n').map(line=>line.includes(stamp)?'<strong>'+hi(line)+'</strong>':hi(line)).join('\n')
    }
  }
  return '<details class="proof"><summary class="source">'+row+icon('down')+'</summary><div class="excerpt"><b>'+esc(d.title)+'</b><p>'+excerpt+'</p>'+link+'Открыть оригинал'+icon('external')+'</a></div></details>';
}
function read(i,open=false){
  current=i;
  const d=e.item(i);
  document.querySelectorAll('#list [aria-current=true]').forEach(b=>b.setAttribute('aria-current','false'));
  const active=document.querySelector('#list [data-i="'+i+'"]');
  if(active)active.setAttribute('aria-current','true');
  $('reader').dataset.p=d.part;
  $('reader').innerHTML=`<button id="back">${icon('back')}К результатам</button>
    <div class="headrow"><div class="heading"><span class="kind">${d.kind===0?'Короткий ответ':d.type}</span><span>${esc(d.meta)}</span></div>
    <button id="save" class="headbtn" aria-pressed="${saved.has(d.id)}" aria-label="${saved.has(d.id)?'Убрать из подборки':'В подборку'}" title="${saved.has(d.id)?'Убрать из подборки':'В подборку'}"><i class="saveicon">${svg('bookmark')}</i></button></div>
    <h2>${hi(d.title)}</h2>
    <div class="body ${d.body.length>590?'long':''}">${hi(d.body)}</div>
    ${d.tags.length&&d.kind===0?'<div class="tags">'+d.tags.map(t=>'<button data-tag="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div>':''}
    <div class="actions"><button id="copy">${icon('copy')}Скопировать с источниками</button><button id="share" title="Скопировать ссылку на материал" aria-label="Скопировать ссылку на материал">${icon('link')}</button></div>
    <h3>Источники · ${d.sources.length}</h3>
    ${d.sources.map((s,n)=>sourceRow(s,n,i)).join('')}`;
  $('reader').scrollTop=0;
  $('back').onclick=()=>{$('panel').classList.remove('reading');urlState();window.scrollTo(0,lastScroll)};
  $('copy').onclick=()=>copy(e.asText(i));
  $('share').onclick=()=>copy(site+'#id='+d.id);
  $('save').onclick=()=>{
    if(saved.has(d.id)){saved.delete(d.id);toast('Удалено из подборки')}else{saved.add(d.id);toast('Добавлено в подборку')}
    try{localStorage.setItem(saveKey,JSON.stringify([...saved]))}catch(_){toast('Подборка доступна до закрытия страницы')}
    if(savedOnly){refresh();return}
    const pos=$('stream').scrollTop;drawList();$('stream').scrollTop=pos;toggleButtons();read(i)
  };
  if(open&&mobile()){
    lastScroll=window.scrollY;$('panel').classList.add('reading');
    $('panel').scrollIntoView({block:'start'});$('reader').focus({preventScroll:true})
  }
  urlState()
}
function refresh(to=''){
  clearTimeout(timer);
  $('panel').classList.remove('reading');
  const r=e.query($('q').value,{part,kind:$('kind').value,author:$('author').value,saved:savedOnly?saved:null});
  shown=r.list;terms=r.terms;
  const wanted=e.ids.get(to);
  const selected=to&&shown.includes(wanted);
  current=selected?wanted:shown[0]??-1;
  const title=savedOnly?'Моя подборка':$('q').value.trim()?'Результаты поиска':'Материалы';
  $('summary').innerHTML=title+'<span>'+fmt(shown.length)+(r.partial?' · частичное совпадение':'')+'</span>';
  $('blank').hidden=!!shown.length;$('panel').hidden=!shown.length;
  toggleButtons();drawList();
  if(!shown.length){
    const empty=savedOnly&&!saved.size;
    $('blank').innerHTML='<h2>'+(empty?'Подборка пока пуста':'Совпадений нет')+'</h2><p>'+(empty?'Откройте материал и нажмите на закладку. Подборку можно скачать с источниками.':'Попробуйте другое слово или снимите фильтры.')+'</p><button class="primary" id="again">Ко всем материалам</button>';
    $('again').onclick=()=>clearAll();urlState();return
  }
  read(current,!!selected);
  if(selected&&!mobile()){
    let b=document.querySelector('#list [aria-current=true]');
    if(b)$('stream').scrollTop=b.getBoundingClientRect().top-$('stream').getBoundingClientRect().top
  }
}
function clearAll(q='',picked=false){
  part=0;savedOnly=picked;$('q').value=q;$('kind').value='';$('author').value='';refresh()
}
function restore(){
  const p=new URLSearchParams(location.hash.slice(1));
  $('q').value=(p.get('q')||'').slice(0,240);part=[1,2,3].includes(+p.get('p'))?+p.get('p'):0;
  $('author').value=p.get('a')||'';$('kind').value=p.get('k')||'';savedOnly=p.get('s')==='1';
  refresh(p.get('id'))
}
function start(data){
  e=KB.init(data);indexSources();
  try{saved=new Set(JSON.parse(localStorage.getItem(saveKey)||'[]').filter(v=>e.ids.has(v)))}catch(_){}
  const names=['Все разделы',...e.groups];
  $('parts').innerHTML=names.map((name,i)=>`<button data-p="${i}" aria-pressed="false">${icon(['all','strategy','structure','practice'][i])}<span>${name}</span><small>${fmt(i?e.docs.filter(d=>d.part===i).length:e.docs.length)}</small></button>`).join('');
  for(const [i,name] of ['Короткие ответы','Занятия','Фрагменты','Слайды','Кадры','Глоссарий','Справка'].entries())$('kind').add(new Option(name,String(i)));
  const people=[...new Set(e.docs.map(d=>d.author).filter(Boolean))].sort((a,b)=>a.split(' ').at(-1).localeCompare(b.split(' ').at(-1),'ru'));
  for(const a of people)$('author').add(new Option(a,a));
  const num=k=>e.docs.filter(d=>d.kind===k).length;
  $('stats').textContent=`${num(0)} ответа  ·  ${num(1)} занятия  ·  ${num(3)} слайда  ·  ${num(4)} кадров  ·  ${num(5)} терминов`;
  $('date').textContent='Материалы на '+data.date;
  $('parts').onclick=event=>{const b=event.target.closest('button');if(b){part=+b.dataset.p;refresh()}};
  $('list').onclick=event=>{const b=event.target.closest('button');if(b)read(+b.dataset.i,true)};
  $('reader').addEventListener('click',event=>{const b=event.target.closest('[data-tag]');if(b){clearAll(b.dataset.tag);if(mobile())$('search').scrollIntoView()}});
  $('q').oninput=()=>{clearTimeout(timer);toggleButtons();timer=setTimeout(()=>refresh(),65)};
  $('search').onsubmit=ev=>{ev.preventDefault();refresh();$('q').blur()};
  $('erase').onclick=()=>{$('q').value='';$('q').focus();refresh()};
  $('collection').onclick=()=>clearAll('',!savedOnly);
  $('export').onclick=()=>{
    const markdown=Array.from(saved).map(v=>e.asText(e.ids.get(v))).join('\n\n---\n\n');
    const a=document.createElement('a');a.download='Сколково — подборка.md';
    a.href=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  };
  $('reset').onclick=()=>clearAll();
  $('home').onclick=ev=>{ev.preventDefault();clearAll()};
  document.querySelectorAll('.suggest button').forEach(b=>b.onclick=()=>clearAll(b.textContent));
  $('more').onclick=more;
  for(const k of ['author','kind'])$(k).onchange=()=>refresh();
  document.addEventListener('keydown',ev=>{
    if(ev.metaKey||ev.altKey||ev.ctrlKey||ev.target.tagName==='SELECT')return;
    if(ev.key==='/'&&ev.target!==$('q')){ev.preventDefault();$('q').focus();$('q').select()}
    if(ev.key==='Escape'){if(mobile()&&$('panel').classList.contains('reading'))$('back').click();else clearAll()}
    if(!mobile()&&shown.length&&['ArrowUp','ArrowDown'].includes(ev.key)&&(ev.target===$('q')||ev.target.closest('#list'))){
      ev.preventDefault();const next=Math.max(0,Math.min(shown.length-1,shown.indexOf(current)+(ev.key==='ArrowDown'?1:-1)));
      if(next>=drawn)more();read(shown[next]);const b=document.querySelector('#list [aria-current=true]');b.scrollIntoView({block:'nearest'});if(ev.target!==$('q'))b.focus({preventScroll:true})
    }
  });
  if(mobile())$('q').placeholder='Поиск по базе знаний…';
  window.addEventListener('hashchange',restore);restore();
  document.body.dataset.ready='true'
}
async function boot(){
  const raw=Uint8Array.from(atob($('data').textContent),x=>x.charCodeAt(0));
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data=await new Response(stream).json();
  start(data)
}
boot().catch(err=>{$('summary').textContent='Не удалось открыть индекс. Используйте актуальную версию Chrome, Safari или Firefox.';console.error(err)});
