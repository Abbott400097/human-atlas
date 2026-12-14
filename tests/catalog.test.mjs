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
test('editorial awards and contribution credits stay outside numeric ranking',()=>{
 const records=boards.filter(b=>b.edition==='editorial-2026-12');
 assert.equal(records.length,5);
 for(const b of records){
  assert.equal(b.kind,'record'); assert.ok(b.nameEn&&b.descEn&&b.metricEn&&b.attributionEn&&b.url.startsWith('https://'),b.id);
  assert.ok(b.rows.every(r=>r.rank===undefined&&r.link.startsWith('https://')&&r.detailEn),b.id);
 }
 const chopin=records.find(b=>b.id==='chopin-2025-jury');
 assert.deepEqual(chopin.rows.map(r=>[r.officialPrize,r.publishedScore]),[[1,22.43],[2,22.15],[3,21.45],[4,21.30],[4,21.30],[5,21.03],[5,21.01],[6,20.91],[null,20.84],[null,20.72],[null,20.63]]);
 assert.match(chopin.descEn,/shared fifth prize/);
 const cabinet=records.find(b=>b.id==='worldskills-lyon-2024-cabinetmaking');
 assert.match(cabinet.descEn,/740 all received silver/);
 const wca=boards.find(b=>b.id==='wca-333-average');
 assert.match(wca.rows[0].evidence,/HefeiCubingLeague3x3III2026/);
});
test('published records and rankings have English metadata without changing original names',()=>{
 const published=boards.filter(x=>x.kind!=='planned');
 for(const b of published){
  assert.ok(b.nameEn&&b.descEn,b.id);
  assert.doesNotMatch(b.descEn,/\p{Script=Han}/u,b.id);
 }
 const leader=boards.find(b=>b.id==='wca-333-average').rows[0];
 assert.match(leader.name,/王艺衡/);
 assert.match(leader.detailEn,/3\.68 \+ 3\.41 \+ 3\.45/);
});

test('Chopin stage shows all 20 entrants with true computed ties separate from jury prizes',()=>{
 const b=boards.find(b=>b.id==='chopin-2025-stage3');
 const {rows}=rankBoard(b);
 assert.equal(rows.length,20);
 assert.equal(rows.filter(r=>r.advanced).length,11);
 assert.deepEqual(rows.slice(0,5).map(r=>[r.rank,r.name]),[
  [1,'Eric Lu'],[2,'Kevin Chen'],[3,'Zitong Wang'],[4,'Tianyou Li'],[5,'Shiori Kuwahara']
 ]);
 assert.deepEqual(rows.slice(9,12).map(r=>r.rank),[10,10,12]);
 assert.ok(rows.every(r=>r.evidence.endsWith('#page=4')));
 assert.equal(rows.at(-1).rank,20);
 assert.match(b.descEn,/not final prizes or a worldwide ranking/);
});
test('Lyon cabinetmaking score ranks are distinct from awards and preserve displayed ties',()=>{
 const b=boards.find(b=>b.id==='worldskills-lyon-2024-cabinetmaking-score');
 const {rows}=rankBoard(b);
 assert.equal(rows.length,22);
 assert.equal(rows[0].score,750);
 assert.deepEqual(rows.slice(14,17).map(r=>r.rank),[15,15,17]);
 assert.ok(rows.every(r=>r.evidence.includes('#page=131')));
});
test('Olympiad standing slices match the published rank, retain ties, and cite organizers',()=>{
 for(const [id,n] of [['imo-2026-individual',33],['icho-2026-individual',30]]){
  const b=boards.find(b=>b.id===id), rows=rankBoard(b).rows;
  assert.equal(rows.length,n);
  assert.ok(rows.every(r=>r.rank===r.officialRank&&r.evidence===b.url),id);
 }
 const ieee=boards.find(b=>b.id==='ieee-2025-electromagnetics');
 assert.equal(ieee.kind,'record');
 assert.ok(ieee.rows.every(r=>!r.rank&&r.link.includes('ieeeaps.org')));
});
