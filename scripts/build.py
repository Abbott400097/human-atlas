from pathlib import Path
from merge_expansion import expansion
import datetime,json,re
root=Path(__file__).resolve().parents[1]
def load(name): return json.loads((root/'data'/name).read_text())
groups={
'管理与商业':'11 13', '计算与工程':'15 17', '科学与环境':'19', '教育与公共服务':'21 23 25 33', '艺术与传播':'27', '医疗与照护':'29 31', '餐饮与日常服务':'35 37 39 41 43', '农业与自然':'45', '建筑与手工艺':'47 49 51', '运输与探索':'53'}
out=[]
def entry(id,n,group,desc='',**k):
 out.append(dict(id=id,name=n,group=group,desc=desc,kind='planned',**{}));out[-1].update(k)
for r in load('onet-31.json')['row']:
 code=r['onetsoc_code']
 group=next((k for k,v in groups.items() if code[:2] in v.split()),'其他领域')
 entry('soc-'+code,r['title'],group,r['description'],directorySource='O*NET 31.0',directoryCode=code)
curated={
'历史与人文':'考古学 Archaeology|比较哲学 Comparative philosophy|翻译文学 Literary translation|口述历史 Oral history|档案保护 Archival preservation|古籍校勘 Textual criticism|史学 Historiography|宗教研究 Religious studies',
'艺术与传播':'电影剪辑 Film editing|动画分镜 Storyboarding|纪录片 Documentary film|电影摄影 Cinematography|视觉特效 Visual effects|声音设计 Sound design|现场摄影 Photojournalism|书法 Calligraphy|舞台魔术 Stage magic|爵士即兴 Jazz improvisation|电子音乐制作 Electronic music|现代舞 Contemporary dance|古典作曲 Classical composition|街头摄影 Street photography|像素艺术 Pixel art|独立漫画 Independent comics|装置艺术 Installation art|当代诗歌 Contemporary poetry',
'计算与工程':'机器人策略评测 Robot policy evaluation|灵巧操作 Dexterous manipulation|遥操作 Teleoperation|机器人仿真 Robot simulation|开源基础设施 Open-source infrastructure|编译器 Compiler engineering|芯片架构 Chip architecture|密码学 Cryptography|计算机图形学 Computer graphics|可访问性工程 Accessibility engineering|分布式系统 Distributed systems|人机交互 Human-computer interaction|数据可视化 Data visualization|操作系统 Operating systems',
'科学与环境':'数论 Number theory|拓扑学 Topology|凝聚态物理 Condensed matter physics|行星科学 Planetary science|合成化学 Synthetic chemistry|海洋生态 Marine ecology|古生物学 Paleontology|保护生物学 Conservation biology|地震学 Seismology|天体物理 Astrophysics|生态恢复 Ecological restoration|大气科学 Atmospheric science',
'建筑与手工艺':'古建修复 Architectural conservation|手工制琴 Luthiery|独立制表 Independent watchmaking|漆艺 Lacquerware|玻璃吹制 Glassblowing|陶瓷拉坯 Wheel-thrown ceramics|手工造纸 Papermaking|木结构营造 Timber framing|壁画修复 Mural conservation|珠宝雕刻 Jewelry engraving|传统织造 Traditional weaving|金属艺术 Metalworking',
'餐饮与日常服务':'中餐 Chinese cuisine|寿司技艺 Sushi craftsmanship|法式糕点 French pastry|烘焙面包 Bread baking|发酵技艺 Fermentation|咖啡冲煮 Coffee brewing|食品造型 Food styling',
'教育与公共服务':'科学传播 Science communication|救援协调 Emergency response coordination|课程创新 Curriculum design|公益法律 Public-interest law|无障碍倡导 Accessibility advocacy|社区组织 Community organizing',
'医疗与照护':'显微外科 Microsurgery|急诊医学 Emergency medicine|流行病学 Epidemiology|康复治疗 Rehabilitation|公共卫生 Public health|运动医学 Sports medicine',
'管理与商业':'工业设计创业 Industrial design entrepreneurship|科研成果转化 Research commercialization|社会企业 Social enterprise|独立出版 Independent publishing|供应链创新 Supply chain innovation',
'农业与自然':'农作物育种 Plant breeding|城市农业 Urban agriculture|种子保藏 Seed conservation|再生农业 Regenerative agriculture|树木攀爬 Arboriculture',
'运输与探索':'高海拔登山 High-altitude mountaineering|极地探险 Polar exploration|深海探索 Deep-sea exploration|帆船远航 Ocean sailing|洞穴探索 Cave exploration',
'体育与游戏':'篮球 Basketball|足球 Football|游泳 Swimming|体操 Gymnastics|花样滑冰 Figure skating|运动攀岩 Sport climbing|滑板 Skateboarding|网球 Tennis|乒乓球 Table tennis|马拉松 Marathon|射箭 Archery|围棋 Go|将棋 Shogi|桥牌 Bridge|星际争霸 StarCraft|游戏速通 Speedrunning|自由潜水 Freediving|公路自行车 Road cycling|举重 Weightlifting|山地自行车 Mountain biking'}
for g,ls in curated.items():
 for i,s in enumerate(ls.split('|')):
  zh,en=s.split(' ',1); entry('atlas-'+re.sub('[^a-z0-9]+','-',en.lower()).strip('-'),zh,g,alias=en,directorySource='Human Atlas')
modes={'bullet':'超快棋 Bullet','blitz':'快棋 Blitz','rapid':'快速棋 Rapid','classical':'慢棋 Classical','ultraBullet':'极速棋 UltraBullet','crazyhouse':'补子棋 Crazyhouse','chess960':'费舍尔随机棋 Chess960','kingOfTheHill':'登顶棋 King of the Hill','threeCheck':'三将棋 Three-check','antichess':'反棋 Antichess','atomic':'原子棋 Atomic','horde':'部落棋 Horde','racingKings':'竞速王棋 Racing Kings'}
for key,rows in load('lichess.json').items():
 if not rows: continue
 entry('chess-'+key,modes.get(key,key),'体育与游戏','取 Lichess 公开榜返回的样本，Human Atlas 按其官方等级分重算顺序；同分并列。只代表该平台在此赛制下的活跃账户，不等于国际棋联世界排名。',alias='国际象棋 Chess '+key,kind='live',mode=key,source='Lichess',url='https://lichess.org/player/top/200/'+key,metric='平台等级分',rows=[dict(name=r['username'],value=r['perfs'][key]['rating'],link='https://lichess.org/@/'+r['username'],rank=i) for i,r in enumerate(rows,1)])
nobel={'Physics':'诺贝尔物理学奖','Chemistry':'诺贝尔化学奖','Physiology or Medicine':'诺贝尔生理学或医学奖','Literature':'诺贝尔文学奖','Peace':'诺贝尔和平奖','Economic Sciences':'诺贝尔经济学奖'}
try:
 data=load('nobel.json')['nobelPrizes']
 for en,zh in nobel.items():
  prizes=sorted([p for p in data if p['category']['en']==en],key=lambda p:p['awardYear'],reverse=True)
  if not prizes: continue
  group='艺术与传播' if en=='Literature' else '教育与公共服务' if en=='Peace' else '管理与商业' if en=='Economic Sciences' else '科学与环境'
  entry('nobel-'+re.sub('[^a-z]+','-',en.lower()),zh,group,'近年官方得主，按获奖年份倒序。同年得主并列展示；这不是对科学家或作家的能力排名。',alias='Nobel '+en,kind='record',source='Nobel Prize API',url='https://www.nobelprize.org/prizes/lists/all-nobel-prizes/',metric='获奖年份',rows=[dict(name=a.get('knownName',a.get('orgName',a.get('fullName',{}))).get('en',''),value=p['awardYear'],link='https://www.nobelprize.org/prizes/'+{'Physics':'physics','Chemistry':'chemistry','Physiology or Medicine':'medicine','Literature':'literature','Peace':'peace','Economic Sciences':'economic-sciences'}[en]+'/'+p['awardYear']+'/summary/') for p in prizes for a in p.get('laureates',[]) if a.get('knownName') or a.get('fullName')])
except FileNotFoundError: pass
# Official outbound rankings are visibly distinct from imported data.
official=[
 ('fide-open','国际象棋 · 国际棋联官方榜单','FIDE world chess open','FIDE','https://ratings.fide.com/top_lists.phtml'),
 ('wca-333','三阶魔方 · 单次','Speedcubing 3x3 single','World Cube Association','https://www.worldcubeassociation.org/results/rankings/333/single'),
 ('wca-333-average','三阶魔方 · 平均','Speedcubing 3x3 average','World Cube Association','https://www.worldcubeassociation.org/results/rankings/333/average'),
 ('ath-100-men','田径 · 男子百米','Athletics 100m men','World Athletics','https://worldathletics.org/records/all-time-toplists/sprints/100-metres/all/men/senior'),
 ('ath-100-women','田径 · 女子百米','Athletics 100m women','World Athletics','https://worldathletics.org/records/all-time-toplists/sprints/100-metres/all/women/senior'),
 ('tennis-atp','男子网球 · ATP 单打','ATP singles tennis','ATP','https://www.atptour.com/en/rankings/singles'),
 ('tennis-wta','女子网球 · WTA 单打','WTA singles tennis','WTA','https://www.wtatennis.com/rankings/singles')]
for k,n,a,s,u in official: entry(k,n,'体育与游戏','本页链接到官方榜单，不镜像、不宣称已导入其排名。',kind='external',alias=a,source=s,url=u)
extra=root/'data'/'additional-boards.json'
if extra.exists():
 imported=load('additional-boards.json')
 assert isinstance(imported,list) and imported and all(b.get('kind')=='ranked' and b.get('rows') for b in imported)
 out.extend(imported)
out=expansion(out)
assert len(out)==len({b['id'] for b in out}) and len(out)>1100
(root/'dist'/'catalog.json').write_text(json.dumps(dict(boards=out,built=datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()),ensure_ascii=False,separators=(',',':')))
