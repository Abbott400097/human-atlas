"""English presentation fields for checked-in boards; never translate or recompute evidence."""
import re

_WCA = dict(zip('222 333 444 555 666 777 333bf 444bf 555bf 333oh 333fm clock minx pyram skewb sq1'.split(),
    ('2×2 Cube','3×3 Cube','4×4 Cube','5×5 Cube','6×6 Cube','7×7 Cube',
     '3×3 Blindfolded','4×4 Blindfolded','5×5 Blindfolded','3×3 One-Handed','3×3 Fewest Moves',
     'Clock','Megaminx','Pyraminx','Skewb','Square-1')))
_F1 = dict(zip('racewins podiums polepositions fastestlaps championshipwins racestarts grandslams'.split(),
    ('Grand Prix wins','Podium finishes','Pole positions','Fastest laps','Drivers’ championships','Race starts','Grand slams')))
_SE = dict(zip('mathoverflow physics robotics music cooking photo gis stackoverflow'.split(),
    ('MathOverflow','Physics','Robotics','Music: Practice & Theory','Seasoned Advice','Photography','Geographic Information Systems','Stack Overflow')))
_CHESS = {'ultraBullet':'UltraBullet','chess960':'Chess960','kingOfTheHill':'King of the Hill','racingKings':'Racing Kings','threeCheck':'Three-check'}
_EXT={'fide-open':'Chess · FIDE rankings','ath-100-men':'Athletics · Men’s 100 metres','ath-100-women':'Athletics · Women’s 100 metres','tennis-atp':'Tennis · ATP singles','tennis-wta':'Tennis · WTA singles'}
_MEDAL_DETAIL = re.compile(r'金 (\d+) · 银 (\d+) · 铜 (\d+)')
_MEDAL_SCOPE = re.compile(r'本榜纳入 (\d+) 个小项场次，(\d+) 位获奖者')

def localize(b):
    grid=b['id']
    kind=b['kind']
    b.setdefault('nameEn',b.get('alias') or b['name'])
    if b.get('attribution') and not b.get('attributionEn'):
        b['attributionEn']=b['attribution']
    if kind=='planned':
        b['descEn']= b['desc'] if grid.startswith('soc-') else 'Directory entry only. No verified ranking has been published for this field.'
    elif kind=='external':
        b['nameEn']=_EXT.get(grid,b['nameEn'])
        b['descEn']='Opens the original publisher’s ranking. No standings are imported here.'
    elif kind=='live':
        mode=b['mode']
        b.update(nameEn='Lichess · '+_CHESS.get(mode,mode.capitalize()),metricEn='Platform rating',
                 descEn='Ranks the sample returned by Lichess using its platform ratings. Equal ratings share a rank. These are active platform accounts, not a FIDE world ranking.')
    elif kind=='record' and grid.startswith('nobel-') and grid!='nobel-2023-attosecond-physics':
        b.update(nameEn=b['alias'].replace('Nobel ','Nobel Prize · ',1) if grid!='nobel-physiology-or-medicine' else 'Nobel Prize · Physiology or Medicine',
                 metricEn='Award year',descEn='Latest official laureates in reverse award-year order. Shared years are shown together; people are not ranked.')
    elif kind=='ranked' and grid.startswith('wca-'):
        code=grid.removeprefix('wca-').removesuffix('-average')
        variant='Average' if grid.endswith('-average') else 'Single'
        b.update(nameEn=_WCA[code]+' · '+variant,metricEn='Moves' if code=='333fm' else 'Time',
                 unitEn='moves' if code=='333fm' else 's',
                 descEn='Official competition personal bests. Lower is better; equal results share a rank. Includes the top 25 and anyone tied at the cutoff. Not a forecast of current form.')
        if grid=='wca-333-average':
            leader=next((r for r in b['rows'] if r.get('id')=='2019WANY36' and r['value']==3.51),None)
            if leader is not None:
                leader.update(evidence='https://www.worldcubeassociation.org/competitions/HefeiCubingLeague3x3III2026/results/by_person',
                    detail='合肥决赛：去掉最快 3.39 和最慢 4.61 秒，余下 (3.68 + 3.41 + 3.45) ÷ 3 ≈ 3.51 秒。',
                    detailEn='Hefei final: drop 3.39 s and 4.61 s; (3.68 + 3.41 + 3.45) ÷ 3 ≈ 3.51 s.')
    elif kind=='ranked' and grid.startswith('f1-'):
        metric=_F1[grid[3:]]
        release=b['url'].rsplit('/',1)[-1]
        b.update(nameEn='Formula 1 · '+metric,metricEn=metric,descEn=f'Career driver totals in F1DB {release}. Not adjusted for era, races entered, or differences in cars.')
    elif kind=='ranked' and grid.startswith('moma-'):
        medium=b['alias'].removeprefix('MoMA ')
        b.update(nameEn='MoMA · '+medium,metricEn='Collection entries',
                 descEn=f'Counts attributed works in MoMA’s {medium} category. Each work counts once per named credit. Eligible credits have a positive start year and may include collectives. This measures one museum’s holdings, not artistic skill.')
    elif kind=='ranked' and grid.startswith('se-'):
        community=_SE[grid[3:]]
        b.update(nameEn=community+' · Community reputation',metricEn='Reputation',
                 descEn=f'Ranks accounts in the {community} API sample by reputation. This reflects feedback earned in one Q&A community, not occupational skill. Accounts may be pseudonymous and are not identity-verified.')
    elif kind=='ranked' and grid.startswith(('paris24-','olympic-art-')):
        paris=grid.startswith('paris24-')
        context=('Paris 2024 · ' if paris else 'Historical Olympic art · ')
        discipline=b['alias'].split(' Paris 2024')[0].split(' Olympic Art Competitions')[0]
        rule='Atlas trial points: gold 3, silver 2, bronze 1. Equal totals share a rank. This is not an official ability ranking. '
        scope=('Only covered individual events with one recorded recipient of each medal. Relays, doubles and incomplete podiums are omitted. Coverage varies by sport. '
          if paris else 'Historical Olympic art competitions only. Co-awarded people keep their recorded credits; no adjustment by work or era. Not a present-day arts ranking. ')
        match=_MEDAL_SCOPE.search(b['desc'])
        if match:
            scope+=f'Sample: {match[1]} events and {match[2]} recipients; shows the top 25 and ties.'
        b.update(nameEn=context+discipline,metricEn='Medal points',unitEn='pts',descEn=rule+scope)
        for r in b['rows']:
            match=_MEDAL_DETAIL.fullmatch(r.get('detail',''))
            if match:
                r['detailEn']=f'Gold {match[1]} · Silver {match[2]} · Bronze {match[3]}'
    return b
