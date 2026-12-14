"""Preserve the full directory, replacing existing external shells by matching IDs."""
import json
from pathlib import Path
from localize_catalog import localize
root=Path(__file__).resolve().parents[1]
def expansion(boards):
    seen={b['id']:b for b in boards}
    for filename in ('wca-boards.json','olympic-boards.json'):
        rows=json.loads((root/'snapshots'/filename).read_text())
        for board in rows:
            assert board['kind']=='ranked' and board['rows'] and board.get('attribution')
            old=seen.get(board['id'])
            assert old is None or old['kind']=='external' or old.get('edition')=='2026-12-expansion',board['id']
            seen[board['id']]={**board,'edition':'2026-12-expansion'}
    for record in json.loads((root/'snapshots'/'editorial-records.json').read_text()):
        assert record['kind']=='record' and record['rows'] and record.get('attribution'),record['id']
        assert record['id'] not in seen or seen[record['id']].get('edition')=='editorial-2026-12',record['id']
        assert all('rank' not in row for row in record['rows']),record['id']
        seen[record['id']]={**record,'edition':'editorial-2026-12'}
    for board in json.loads((root/'snapshots'/'curated-provenance.json').read_text()):
        assert board['kind'] in {'ranked','record'} and board['rows'] and board.get('attribution'),board['id']
        old=seen.get(board['id'])
        assert old is None or old.get('url')==board['url'],board['id']
        seen[board['id']]=board
    return [localize(b) for b in seen.values()]
if __name__=='__main__':
    dest=root/'dist'/'catalog.json'
    data=json.loads(dest.read_text())
    data['boards']=expansion(data['boards'])
    dest.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
