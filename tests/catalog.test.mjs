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
test('new human boards retain provenance and correctly separate official results from trial points',()=>{
 const newBoards=boards.filter(b=>b.edition==='2026-12-expansion');
 assert.equal(newBoards.length,59);
 const a=newBoards.find(b=>b.id==='wca-333-average');
 assert.equal(a.rows[0].value,3.51);
 assert.match(a.rows[0].name,/王艺衡/);
 assert.equal(a.direction,'asc');
 assert.match(a.attribution,/2026-12-13/);
 assert.equal(newBoards.find(b=>b.id==='wca-333fm-average').unit,'步');
 const art=newBoards.find(b=>b.id==='olympic-art-painting');
 assert.equal(art.ruleStatus,'trial');
 const r=rankBoard(art).rows;
 assert.deepEqual(r.slice(0,2).map(x=>[x.rank,x.score]),[[1,6],[1,6]]);
 for(const board of newBoards){
  assert.equal(new Set(board.rows.map(r=>r.id)).size,board.rows.length);
  assert.ok(board.attribution);
 }
});
