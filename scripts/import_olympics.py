"""Rebuild the trial medal points boards from a pinned CC BY data snapshot."""
import argparse,json,re
from collections import Counter,defaultdict
from pathlib import Path
import pyreadr
P=argparse.ArgumentParser();P.add_argument('rda',type=Path);a=P.parse_args()
package='https://github.com/moderndive/olympicAthletes/tree/aa4e1b61718cb8c2e698d2b81ce75737e8c6d87a'
citation='Chester Ismay, olympicAthletes (CC BY 4.0); upstream R. Griffin / Olympic_history and OlyMADMen / Olympedia. Human Atlas filtered individual records and assigned 3/2/1 weights.'
d=pyreadr.read_r(str(a.rda))['olympic_athletes']
units={'Gold':3,'Silver':2,'Bronze':1}
sport_names={'Athletics':'田径','Swimming':'游泳','Gymnastics':'体操','Fencing':'击剑','Cycling':'自行车','Judo':'柔道','Boxing':'拳击','Diving':'跳水','Archery':'射箭','Badminton':'羽毛球','Tennis':'网球','Table Tennis':'乒乓球','Weightlifting':'举重','Wrestling':'摔跤','Taekwondo':'跆拳道','Shooting':'射击','Sport Climbing':'运动攀岩','Skateboarding':'滑板','Surfing':'冲浪','Breaking':'霹雳舞','Golf':'高尔夫','Triathlon':'铁人三项','Modern Pentathlon':'现代五项','Canoeing':'皮划艇','Sailing':'帆船','Equestrianism':'马术','Rowing':'赛艇'}
art_names={'Architecture':'建筑','Literature':'文学','Music':'音乐','Painting':'绘画','Sculpturing':'雕塑'}
selected=d[d.medal.isin(units)][['id','name','event','sport','year','medal']].drop_duplicates()
def board(key,title,alias,group,start,end,frame,context):
    cohorts=defaultdict(Counter); names={}
    for r in frame.itertuples(index=False):
        i=int(r.id)
        if i in names and names[i]!=r.name: raise ValueError(f'Conflicting names for {i}')
        names[i]=r.name
        cohorts[i][r.medal]+=1
    ranks=sorted([(sum(m[k]*v for k,v in units.items()),i,m) for i,m in cohorts.items()],key=lambda x:(-x[0],x[1]))
    if len(ranks)<5:return None
    cutoff=ranks[min(24,len(ranks)-1)][0]
    rows=[]
    for points,i,m in ranks:
        if points<cutoff:break
        url='https://www.olympedia.org/editions/63/medal' if start==2024 else 'https://www.olympedia.org/sports/ART'
        rows.append(dict(id='olympicAthletes:'+str(i),name=names[i],value=points,detail=f"金 {m['Gold']} · 银 {m['Silver']} · 铜 {m['Bronze']}",evidence=url))
    return dict(id=key,name=title,alias=alias,group=group,kind='ranked',source='olympicAthletes · CC BY 4.0',
       url=package,licenseUrl='https://creativecommons.org/licenses/by/4.0/',metric='奖牌积分',unit='分',
       attribution=citation,ruleStatus='trial',direction='desc',version='medal-points-3-2-1-v1',
       asOf='2026-12-13T17:45:00Z',window=f'{start}–{end}' if start!=end else str(end),
       desc=f'金牌 3 分、银牌 2 分、铜牌 1 分。同分并列；只衡量此样本的奖牌，不代表整体实力。{context}本榜纳入 {frame.groupby(["year","event"]).ngroups} 个小项场次，{len(ranks)} 位获奖者；展示前 25 名及同分。',
       rows=rows)
out=[]
paris=selected[selected.year==2024]
for sport,name in sport_names.items():
    s=paris[paris.sport==sport]
    def eligible(f):
        # A complete individual podium must not contain a multi-person gold/silver/bronze roster.
        # Skip two-bronze formats rather than guessing that duplicates are individuals.
        return len(f)==3 and (f.medal.value_counts()==1).all() and f.id.nunique()==3 and not re.search(r'team|relay|doubles|synchroni[sz]ed|pairs|coxed|sculls|4 ×|4 x',str(f.event.iloc[0]),re.I)
    eligible_events=[event for event,f in s.groupby('event') if eligible(f)]
    s=s[s.event.isin(eligible_events)]
    b=board('paris24-'+re.sub(r'[^a-z]+','-',sport.lower()),f'巴黎奥运 · {name}',sport+' Paris 2024 individual medals','体育与游戏',2024,2024,s,'仅纳入数据中完整、每种奖牌各一人的领奖台；接力、双打等和不符合该条件的小项不计。数据不保证覆盖该运动所有项目。')
    if b:out.append(b)
art=selected[(selected.sport=='Art Competitions') & selected.year.between(1912,1948)]
for en,zh in art_names.items():
    f=art[art.event.str.startswith('Art Competitions Mixed '+en)]
    # Historic names are transliterated by the source. Keep the source identity and credit; do not infer merges.
    b=board('olympic-art-'+en.lower(),f'历史奥运艺术竞赛 · {zh}',en+' Olympic Art Competitions historical medals','艺术与传播',1912,1948,f,'仅限当时的奥林匹克艺术竞赛；同一作品的共同获奖者各保留原始记录，未按作品或时代折算。不是当代艺术排名。')
    if b:out.append(b)
Path('snapshots/olympic-boards.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(out),sum(len(b['rows']) for b in out),[(b['id'],len(b['rows'])) for b in out])
