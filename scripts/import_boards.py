"""Fetch public metrics with stdlib; publish all or retain the previous snapshot.
Usage: python import_boards.py [output.json]. No API keys or personal contact data.
"""
import csv, datetime, gzip, hashlib, html, io, json, re, sys, time, zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent':'HumanAtlas/1.0 (public data importer)'}),timeout=75) as response:
                data=response.read()
                return gzip.decompress(data) if data.startswith(b'\x1f\x8b') else data
        except OSError as exc:
            if attempt==2 or getattr(exc,'code',0) in (400,401,403,429):
                raise
            time.sleep(2**attempt)

def records(data):
    return csv.DictReader(io.TextIOWrapper(io.BytesIO(data), encoding='utf-8-sig',newline=''))

def board(key,name,group,desc,alias,source,url,metric,license_url,rows):
    rows=sorted(rows,key=lambda r:(-r['value'],r['id']))
    if len(rows)<10 or len({r['id'] for r in rows})!=len(rows):
        raise ValueError(f'Incomplete or duplicate IDs: {key}')
    cutoff=rows[min(19,len(rows)-1)]['value']
    rows=[r for r in rows if r['value']>=cutoff]
    for r in rows:
        if not r['name'].strip() or not r['link'].startswith('https://'):
            raise ValueError(f'Invalid name or profile: {key}')
        r['evidence']=url if key.startswith('f1-') else r['link']
    print(key,len(rows),rows[0]['name'],rows[0]['value'],flush=True)
    return dict(id=key,name=name,group=group,desc=desc,alias=alias,kind='ranked',source=source,
                url=url,metric=metric,direction='desc',asOf=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
                licenseUrl=license_url,rows=rows)

def racing():
    release=json.loads(fetch('https://api.github.com/repos/f1db/f1db/releases/latest'))
    tag=release['tag_name']
    if not re.fullmatch(r'v[0-9.]+',tag):
        raise ValueError(tag)
    repo='https://github.com/f1db/f1db'
    url=repo+'/releases/tag/'+tag
    raw=repo+'/releases/download/'+tag+'/f1db-csv.zip'
    blob=fetch(raw)
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        drivers=list(records(z.read('f1db-drivers.csv')))
    if len(drivers)<700:
        raise ValueError('Incomplete driver data')
    fields={'RaceWins':'大奖赛胜场','Podiums':'登台次数','PolePositions':'杆位次数','FastestLaps':'最快圈次数',
            'ChampionshipWins':'世界冠军次数','RaceStarts':'正赛发车次数','GrandSlams':'大满贯次数'}
    for key,label in fields.items():
        rows=[dict(id='f1:'+d['id'],name=d['name'],value=int(d['total'+key]),
                   link=f"{repo}/blob/{tag}/src/data/drivers/{d['id']}.yml")
              for d in drivers if int(d['total'+key] or 0)>0]
        b=board('f1-'+key.lower(),'F1 · '+label,'体育与游戏',
            f'按 F1DB {tag} 收录的车手生涯{label}（total{key}）重新排序。未校正年代、参赛场数或赛车差异。',
            'Formula 1 '+key,'F1DB · CC BY 4.0',url,label,'https://creativecommons.org/licenses/by/4.0/',rows)
        b.update(version=tag,releasedAt=release.get('published_at'),rawSource=raw,sourceColumn='f1db-drivers.csv → total'+key,rawSha256=hashlib.sha256(blob).hexdigest())
        for r in b['rows']: r['evidence']=raw
        yield b

def art():
    base='https://media.githubusercontent.com/media/MuseumofModernArt/collection/main/'
    artists={a['ConstituentID']:a['DisplayName'] for a in records(fetch(base+'Artists.csv'))
             if a['BeginDate'].isdigit() and int(a['BeginDate'])>0
             and not re.search('anonymous|unknown|unidentified|various artists',a['DisplayName'],re.I)}
    labels={'Photograph':'摄影','Sculpture':'雕塑','Print':'版画','Painting':'绘画','Drawing':'素描',
            'Video':'录像','Architecture':'建筑','Design':'设计','Installation':'装置','Collage':'拼贴'}
    counts=defaultdict(lambda:defaultdict(set))
    for index,row in enumerate(records(fetch(base+'Artworks.csv')),1):
        if row['Classification'] in labels and row['ObjectID']:
            for author in re.findall(r'\d+',row['ConstituentID']):
                if author in artists:
                    counts[row['Classification']][author].add(row['ObjectID'])
    if index<130000:
        raise ValueError('Incomplete MoMA collection')
    for key,label in labels.items():
        rows=[dict(id='moma:'+aid,name=artists[aid],value=len(objects),link='https://www.moma.org/artists/'+aid)
              for aid,objects in counts[key].items()]
        yield board('moma-'+key.lower(),'MoMA · '+label,'艺术与传播',
          f'按纽约现代艺术博物馆 {key} 分类下的馆藏记录数排序；每件作品向每位署名者各计一次。仅纳入有正数起始年份的具名记录，仍可能包含团体或遗漏个人。仅衡量单馆收录，不代表艺术水平。',
          'MoMA '+key,'The Museum of Modern Art · CC0','https://github.com/MuseumofModernArt/collection','馆藏记录数',
          'https://creativecommons.org/publicdomain/zero/1.0/',rows)

def community():
    sites={'mathoverflow':('数学研究','科学与环境'),'physics':('物理','科学与环境'),'robotics':('机器人','计算与工程'),
           'music':('音乐实践与理论','艺术与传播'),'cooking':('烹饪','餐饮与日常服务'),'photo':('摄影','艺术与传播'),
           'gis':('地理信息','科学与环境'),'stackoverflow':('程序开发','计算与工程')}
    for site,(name,group) in sites.items():
        url='https://api.stackexchange.com/2.3/users?order=desc&sort=reputation&site='+site+'&pagesize=40'
        result=json.loads(fetch(url))
        rows=[dict(id=f"se:{site}:{u['user_id']}",name=html.unescape(u['display_name']),value=u['reputation'],link=u['link'])
              for u in result['items'] if u['user_id']>0]
        yield board('se-'+site,name+' · 社区声望',group,
            f'按 {site} 站点 API 返回的用户声望值排序；仅反映该问答社区的累积贡献反馈。账号可用化名，未经真人身份验证。',
            'Stack Exchange '+site,'Stack Exchange Network · '+site,url,'声望值','https://stackoverflow.com/legal/api-terms-of-use',rows)
        time.sleep(max(0.4,result.get('backoff',0)))

if __name__=='__main__':
    out=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('boards.json')
    with ThreadPoolExecutor(max_workers=3) as pool:
        boards=[b for group in pool.map(lambda fn:list(fn()),[racing,art,community]) for b in group]
    tmp=out.with_suffix('.tmp')
    tmp.write_text(json.dumps(boards,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    tmp.replace(out)
