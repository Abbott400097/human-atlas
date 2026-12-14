import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {sourceLedger, publicHttps, rankingType} from '../dist/provenance.mjs';
import {sourceReceipt, numberedSources} from '../dist/receipts.mjs';
import {rankBoard} from '../dist/scoring.mjs';
const {boards,built}=JSON.parse(readFileSync(new URL('../dist/catalog.json',import.meta.url),'utf8'));
const get=id=>boards.find(x=>x.id===id);
test('new receipts distinguish official verified ranks, derived results, trials and archives',()=>{
 for(const [id,kind] of [['imo-2026-individual','official'],['icho-2026-individual','official'],['chopin-2025-stage3','atlas'],['chopin-2025-jury','prize'],['paris24-swimming','trial'],['ieee-2025-electromagnetics','archive']]){
  const b=get(id);
  assert.equal(rankingType(b,b.kind==='ranked'?rankBoard(b).rows:b.rows),kind);
 }
});
test('deduplicated receipts preserve WCA exact result and F1 underlying dataset',()=>{
 const wca=get('wca-333-average'),s=sourceLedger(wca,wca.rows);
 assert.equal(s.entries[0].source.type,'result');
 assert.equal(s.entries[0].source.number,1);
 assert.match(s.entries[0].source.url,/Hefei/);
 assert.equal(s.sources.length,2);
 const f1=get('f1-racewins'), l=sourceLedger(f1,f1.rows);
 assert.equal(l.sources.length,1);assert.equal(l.sources[0].type,'dataset');
 assert.equal(l.sources[0].count,f1.rows.length);
 assert.match(l.sources[0].url,/f1db-csv.zip$/);
 assert.match(sourceReceipt(f1,f1.rows,built),/f1db-drivers.csv → totalRaceWins/);
 assert.match(numberedSources(l,f1),/SHA-256/);
 assert.ok(l.entries[0].profile?.endsWith('lewis-hamilton.yml'));
});
test('all receipts cover every source-bearing row without changing source count',()=>{
 for(const b of boards.filter(b=>b.rows?.length)){
  const l=sourceLedger(b,b.rows);
  assert.equal(l.sources.reduce((n,r)=>n+r.count,0),l.entries.filter(x=>x.source).length,b.id);
  assert.ok(l.sources.every(x=>publicHttps(x.url)));
 }
 assert.equal(publicHttps('https://user:pass@example.com/'),null);
 assert.equal(publicHttps('javascript:alert(1)'),null);
});
