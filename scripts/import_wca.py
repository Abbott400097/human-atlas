"""Import top 25 plus cutoff ties, from official WCA v2.0.2 ZIP or pinned byte range."""
import argparse,csv,io,json,struct,zipfile,zlib
from pathlib import Path
P=argparse.ArgumentParser()
P.add_argument('archive',type=Path)
P.add_argument('--pinned-range',action='store_true')
a=P.parse_args()
date='2026-12-13T00:30:19Z'
release='https://exports.worldcubeassociation.org/results/WCA_export_v2_347_20261213T003019Z.tsv.zip'
if a.pinned_range:
    base=5191918
    offsets={'persons':base,'ranks_average':10081539,'ranks_single':19102233}
    lengths={'persons':4889541,'ranks_average':9020608,'ranks_single':10472294}
    data=a.archive.read_bytes()
    if len(data)!=29574612-base: raise ValueError('Unexpected range byte length')
    def table(name):
        p=offsets[name]-base
        rec=struct.unpack_from('<4s5H3I2H',data,p)
        assert rec[0]==b'PK\x03\x04' and rec[3]==8
        start=p+30+rec[-2]+rec[-1]
        assert data[p+30:p+30+rec[-2]]==('WCA_export_'+name+'.tsv').encode()
        raw=zlib.decompress(data[start:start+lengths[name]],-15)
        assert zlib.crc32(raw)==rec[6]
        return csv.DictReader(io.StringIO(raw.decode('utf-8')),delimiter='\t')
else:
    z=zipfile.ZipFile(a.archive)
    meta=json.loads(z.read('metadata.json'))
    assert str(meta['export_format_version']).lstrip('v')=='2.0.2'
    date=meta['export_date']
    release='https://www.worldcubeassociation.org/export/results'
    def table(name):
        return csv.DictReader(io.TextIOWrapper(z.open('WCA_export_'+name+'.tsv'),encoding='utf-8'),delimiter='\t')
events={'222':'二阶魔方','333':'三阶魔方','444':'四阶魔方','555':'五阶魔方','666':'六阶魔方','777':'七阶魔方',
 '333bf':'三阶盲拧','444bf':'四阶盲拧','555bf':'五阶盲拧','333oh':'三阶单手','333fm':'三阶最少步',
 'clock':'魔表','minx':'五魔方','pyram':'金字塔魔方','skewb':'斜转魔方','sq1':'Square-1'}
result=[]
for mode in ['single','average']:
    rows={}
    for r in table('ranks_'+mode):
        event=r['event_id']; raw=int(r['best']); rank=int(r['world_rank'])
        if event in events and raw>0 and 0<rank<=25:
            rows.setdefault(event,[]).append((raw,rank,r['person_id']))
    result.append((mode,rows))
ids={id for _,events_rows in result for rs in events_rows.values() for _,_,id in rs}
people={}
for r in table('persons'):
    if r['wca_id'] in ids and r['sub_id']=='1':
        assert r['wca_id'] not in people
        people[r['wca_id']]=r['name']
print('WCA names',len(people),flush=True)
notice='This information is based on competition results owned and maintained by the World Cube Association, published at https://worldcubeassociation.org/results as of '+date[:10]+'.'
out=[]
for mode,groups in result:
    for event,rs in sorted(groups.items()):
        rs.sort()
        assert len({x[2] for x in rs})==len(rs)
        prior=None
        for i,(value,rank,_) in enumerate(rs,1):
            if value!=prior: expected=i
            assert expected==rank,(mode,event,value,expected,rank)
            prior=value
        unit='步' if event=='333fm' else '秒'
        integer=event=='333fm' and mode=='single'
        label=('单次' if mode=='single' else ('平均步数' if event=='333fm' else '平均成绩'))
        url='https://www.worldcubeassociation.org/results/rankings/'+event+'/'+mode
        out.append(dict(id='wca-'+event+('-average' if mode=='average' else ''),name=events[event]+' · '+label,kind='ranked',
          group='体育与游戏',alias='WCA Speedcubing '+event+' '+mode,source='World Cube Association',url=url,metric=('步数' if unit=='步' else '用时'),
          unit=unit,direction='asc',version='WCA-v2.0.2',asOf=date,licenseUrl='https://www.worldcubeassociation.org/export/results',
          attribution=notice,rawSource=release,desc='官方比赛个人最佳成绩。数值越低越好，成绩相同并列。展示官方前 25 名及同分；不是近期实力预测。',
          rows=[dict(id=id,name=people[id],value=(raw if integer else raw/100),link='https://www.worldcubeassociation.org/persons/'+id,evidence=url) for raw,rank,id in rs]))
Path('snapshots/wca-boards.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(out),sum(len(b['rows']) for b in out),'standings')
