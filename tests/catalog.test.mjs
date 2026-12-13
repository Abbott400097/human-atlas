import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {rankBoard} from '../dist/scoring.mjs';
const {boards,built}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url),'utf8'));
test('1000+ unique fields; no fictitious rows in unranked fields',()=>{
 assert.ok(boards.length>1000);
 assert.equal(new Set(boards.map(x=>x.id)).size,boards.length);
 for(const b of boards.filter(x=>['planned','external'].includes(x.kind))) assert.equal(b.rows?.length??0,0);
});
test('each live or ranked board is reproducible without a third-party browser call',()=>{
 for(const b of boards.filter(x=>['live','ranked'].includes(x.kind))){
  const result=rankBoard({...b,direction:b.direction??'desc',asOf:b.asOf??built});
  assert.ok(result.rows.length,b.id);
  assert.equal(result.excluded.length,0,b.id);
  assert.equal(result.rows[0].rank,1,b.id);
 }
});
