"""Compile trusted local course files into an offline index. Python 3.9+ and Node 18+."""
import re, html, json, posixpath, hashlib, subprocess, base64, gzip, sys
from pathlib import Path
from collections import Counter
from functools import lru_cache

home = Path(__file__).resolve().parents[1]
root = home.parent
src = home/'src'
docs = []
ids = set()
groups = ['Стратегия и ИИ','Данные и онтологии','Практика']
kinds = ['Ответ','Занятие','Фрагмент','Слайд','Кадр','Термин','Справка']
@lru_cache(None)
def read(name):
    return (root/name).read_text(encoding='utf-8')
def plain(s):
    s = re.sub(r'<a name="[^"]+"></a>', '', s)
    s = re.sub(r'\[([^\n]*?)\]\([^\n()]+\)',r'\1',s)
    s = re.sub(r'(?m)^#{1,6} +', '',s)
    s = re.sub(r'[ \t]+',' ',s.replace('**','').replace(chr(96),''))
    return html.unescape(re.sub(r'\n{3,}','\n\n',s)).strip()
def ref(path,label):
    item,_,a=path.partition('#')
    f=(root/item).resolve()
    if root.parent.resolve() not in f.parents or not f.is_file() or re.search(r'[:\\?]',item):
        raise ValueError(path)
    if a and item.endswith('.md') and f'name="{a}"' not in read(item):
        raise ValueError('Anchor '+path)
    if a and item.endswith('.html') and f'id="{a}"' not in read(item):
        raise ValueError('Anchor '+path)
    return dict(path=path,label=label.strip())
def record(part,kind,title,body,sources,meta='',tags=None,author='',date='',key=None):
    key=key or sources[0]['path']+'|'+title
    ident=str(part)+'-'+hashlib.blake2s((str(kind)+'|'+key).encode(),digest_size=6).hexdigest()
    assert 1<=part<=3 and 0<=kind<len(kinds) and ident not in ids and title and body and sources, (ident,key)
    ids.add(ident)
    docs.append(dict(id=ident,part=part,kind=kind,title=title.strip(),body=body.strip(),sources=sources,
                     meta=meta,tags=tags or [],author=author,date=date))
def mdlinks(text,folder,limit=4):
    refs=[];seen=set()
    for label,path in re.findall(r'\[([^\n\]]+)\]\(([^()\s]+)\)',text):
        if path.startswith(('https:','http:','#','mailto:')):continue
        p=posixpath.normpath(posixpath.join(folder,path))
        if p not in seen and (root/p.split('#')[0]).is_file():
            refs.append(ref(p,plain(label)));seen.add(p)
        if len(refs)>=limit:break
    return refs
def data(s):return s.split('\n---\n')[0].strip()
def day(d):return '.'.join(d.split('-')[::-1])
def paths(pattern):
    return sorted(f.relative_to(root).as_posix() for f in root.glob(pattern) if f.is_file())
names = {Path(f).stem:plain(read(f).splitlines()[0]) for f in paths('speakers/*.md')}
lectures={}
summaries={}
for name,body in re.findall(r'<a name="s-([^"]+)"></a>(.*?)(?=<a name="s-|\Z)',read('summaries.md'),re.S):
    text=re.split(r'(?m)^#{2,3} ',body.strip())[0].strip()
    summaries[name]=plain(text.split('\n\n',2)[2])
def folded(s):return ' '.join(s.split())

for path in paths('m*/lectures/*.md'):
    t=data(read(path))
    name=Path(path).stem
    date=name[:10]
    author=names[name[16:]]
    title=plain(t.splitlines()[0])
    part=int(path[1])
    if re.match('Доклады|Разбор групповых|Проектное задание|Рефлексия дня. Логистика',title):part=3
    lectures[name]=(path,part,author,title,date)
    meta=author+' · '+day(date)
    start,transcript=t.split('## Расшифровка',1)
    summary=re.search(r'## Краткое содержание\n(.*?)(?=\n## |\Z)',start,re.S)
    summary=plain(summary[1]) if summary else ''
    extra=summaries.get(name,'')
    if folded(summary) in folded(extra):summary=extra
    elif folded(extra) not in folded(summary):
        summary+='\n\n'+'\n'.join(line for line in extra.splitlines() if line and folded(line) not in folded(summary))
    refs=[ref(path,'Конспект и расшифровка · '+meta)]
    if extra:refs.append(ref('summaries.md#s-'+name,'Краткое содержание · '+author))
    record(part,1,title,summary,refs,meta,author=author,date=date)
    for i,block in enumerate(re.split('(?m)^## ',start)[1:]):
        key,_,value=block.partition('\n')
        if key in ('Краткое содержание','Слайды по времени','Слайды презентации','Показ на экране','Схема по времени'):continue
        parts=[];n=0
        for line in value.splitlines()+['']:
            if (not line or sum(map(len,parts))+len(line)>1200) and parts:
                chunk='\n'.join(parts)
                record(part,2,key+' · '+title,plain(chunk),[ref(path,meta+' · '+key)]+mdlinks(chunk,posixpath.dirname(path),2),meta,
                       author=author,date=date,key=path+'-'+key+str(n))
                n+=1;parts=[]
            if line.strip():parts.append(line)
    # Keep speech turns intact, with a direct link to the first turn and its time.
    rows=[]
    for line in transcript.splitlines():
        if not line.strip():continue
        m=re.match(r'<a name="(t-[\d-]+)"',line)
        ts=re.search(r'\x60(\d\d:\d\d:\d\d)\x60',line)
        if m and ts:
            rows.append((m[1],ts[1],line))
        elif rows:rows[-1]=(rows[-1][0],rows[-1][1],rows[-1][2]+'\n'+line)
    assert rows,name
    first=0
    while first<len(rows):
        end=first+1;size=len(rows[first][2])
        while end<len(rows) and (size<600 or size+len(rows[end][2])<1140):
            size+=len(rows[end][2]);end+=1
        a,ts,_=rows[first]
        raw='\n'.join(r[2] for r in rows[first:end])
        body=plain(raw)
        links=mdlinks(raw,posixpath.dirname(path),2)
        record(part,2,title,body,[ref(path+'#'+a,author+' · '+day(date)+' · '+ts)]+links,
               meta+' · '+ts,author=author,date=date)
        docs[-1]['anchors']=re.findall(r'<a name="(t-[\d-]+)"',raw)
        first=end

for path in paths('m*/slides/*/*.md'):
    t=data(read(path)); deck=path.split('/')[2]; num=int(Path(path).stem)
    part=3 if deck in ('banks','production','workbook','rock-pro') else int(path[1])
    author=names.get(deck.split('-')[0],names['verkhovsky'] if deck=='opening' else '')
    if deck in ('production','banks','workbook','rock-pro'):author=''
    heading=plain(t.splitlines()[0]);title=re.sub(r'^(?:Слайд|Страница) \d+\s*[—–.-]\s*','',heading,flags=re.I) or heading
    desc,rest=t.split('## Что на слайде',1)[1].split('## Текст слайда',1)
    body,_,notes=rest.partition('## Где обсуждается')
    body=plain(re.split(r'\[Презентация · стр\.',body)[0]);desc=plain(desc)
    if len(title)>9 and body.startswith(title+' '+title):body=body[len(title):].strip()
    if desc and desc not in body:body=(body+'\n\n'+desc).strip()
    pdf=f'media/{path[:2]}/decks/{deck}.pdf#page={num}'
    meta=' · '.join(v for v in [author or 'Модуль '+path[1],'Слайд '+str(num)] if v)
    refs=[ref(path,'Карточка слайда · '+meta),ref(pdf,'PDF · страница '+str(num))]
    for ext in ['zip','pptx']:
        source=pdf.split('.pdf')[0]+'.'+ext
        if (root/source).is_file():refs.append(ref(source,'Оригинал · '+ext.upper()))
    refs.extend([r for r in mdlinks(notes,posixpath.dirname(path),4) if '/lectures/' in r['path']][:2])
    record(part,3,title,body or title,refs,meta,tags=[deck],author=author)
for path in paths('m*/frames/*/*.md'):
    folder=posixpath.dirname(path)
    lp,part,author,heading,date=lectures[Path(folder).name]
    t=data(read(path))
    title=plain(t.splitlines()[0]).removeprefix('Кадр — ')
    ts=Path(path).stem.replace('-',':')
    meta=author+' · '+day(date)+' · '+ts
    refs=[ref(path,'Описание кадра · '+meta)]+mdlinks(t,folder,3)
    record(part,4,title,plain(t.partition('\n')[2]) or title,refs,meta,author=author,date=date)
for block in re.split(r'(?m)^### ',data(read('glossary.md')))[1:]:
    title,_,content=block.partition('\n')
    links=mdlinks(content,'',30)
    body=re.sub(r' \[Лекция\]\([^)]+\)','',content)
    record(3,5,plain(title),plain(body) or 'В глоссарии указан только термин. Нажмите на него в поиске, чтобы найти упоминания.',[ref('glossary.md','Глоссарий · '+plain(title))]+[
        ref(x['path'],lectures[Path(x['path']).stem][3]) for x in links if '/lectures/' in x['path']], 'Глоссарий программы')
for path in paths('speakers/*.md')+paths('m*/schemas/*.md')+paths('schedule/*.md')+['projects.md']:
    t=data(read(path))
    title,_,rest=t.partition('\n')
    author=plain(title) if path.startswith('speakers/') else ''
    part=int(path[-4]) if path.startswith('schedule/m') else 3
    if 'klochko-26' in path:part=2;author=names['klochko']
    pieces=re.split(r'(?m)(?=^## )',rest) if not author else [rest]
    for i,chunk in enumerate(pieces):
        body=plain(chunk)
        if not body or (path=='projects.md' and i==0):continue
        label=plain(title) if not chunk.startswith('## ') else plain(chunk.splitlines()[0])
        record(part,6,label,body,[ref(path,plain(title))]+mdlinks(chunk,posixpath.dirname(path),4),
               'Преподаватель' if path.startswith('speakers/') else plain(title),author=author,key=path+':'+str(i))

cards=[]
for file in sorted((home/'curated').glob('0[123]-*.json')):
    part=int(file.name[:2])
    for item in json.loads(file.read_text(encoding='utf-8')):
        refs=[ref(**s) for s in item['sources']]
        record(part,0,item['title'],item['answer'],refs,groups[part-1],item['tags'],key=item['title'])
        cards.append(docs.pop())
if '--preview' not in sys.argv:
    assert {c['part'] for c in cards}=={1,2,3}
    covered={s['path'].split('#')[0] for c in cards for s in c['sources']}
    assert not set(paths('m*/lectures/*.md'))-covered, set(paths('m*/lectures/*.md'))-covered
ordered=[]
parts=[[d for d in cards if d['part']==i] for i in (1,2,3)]
for n in range(max(map(len,parts))):
    for part in parts:
        if len(part)>n:ordered.append(part[n])
docs=ordered+sorted(docs,key=lambda d:d['kind'])
print('Entries',len(docs),'by type',Counter(d['kind'] for d in docs),'cards',list(map(len,parts)))
raw=dict(docs=docs,groups=groups,kinds=kinds,date='26.12.2026',lectures=len(lectures))
indexed=subprocess.run(['node',src/'engine.cjs'],input=json.dumps(raw,ensure_ascii=False).encode(),stdout=subprocess.PIPE,check=True).stdout
payload=base64.b64encode(gzip.compress(indexed,compresslevel=7,mtime=0)).decode('ascii')
def readsrc(file):return (src/file).read_text(encoding='utf-8')
out=readsrc('template.html').replace('/*STYLE*/',readsrc('style.css')).replace('/*ENGINE*/',readsrc('engine.cjs')).replace('/*APP*/',readsrc('app.js')).replace('<!--DATA-->',payload)
(home/'index.html').write_text(out,encoding='utf-8')
print('HTML bytes',len(out.encode()))
