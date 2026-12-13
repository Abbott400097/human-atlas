import assert from 'node:assert/strict';
import test from 'node:test';
import {rankBoard,scorePanel} from '../dist/scoring.mjs';
const b={id:'example',metric:'测试分',direction:'desc',source:'test-only',url:'https://example.org/results',
 rows:[{name:'B',value:'17'},{name:'C',value:5},{name:'A',value:17}]};
test('competition ties are stable, no incoming mutation',()=>{
 const rows=rankBoard(b).rows;
 assert.deepEqual(rows.map(r=>[r.name,r.rank,r.tied]),[['A',1,true],['B',1,true],['C',3,false]]);
 assert.equal(b.rows[0].rank,undefined); assert.equal(rows[0].delta,null);
});
test('seconds ascending, with formatted values',()=>{
 const result=rankBoard({...b,direction:'asc',rows:[{name:'X',value:'1:01',score:61},{name:'Y',value:'0:52',score:52}]});
 assert.deepEqual(result.rows.map(r=>r.value),['0:52','1:01']);
});
test('unusable sources and unapproved claims do not get low ranks',()=>{
 const res=rankBoard({...b,min:0,rows:[{name:'ok',value:0},{name:'a',value:Infinity},{name:'b',value:null},{name:'c',value:1,verified:false},{name:'d',value:1,state:'unreviewed'},{name:'e',value:1,origin:'community'},{name:'f',value:2,evidence:'javascript:bad'},{name:'g',value:-1},{name:'h',value:2,boardId:'other'},{name:'i',value:''},{name:'j',value:'1e999'}]});
 assert.equal(res.excluded.length,10);assert.deepEqual(res.rows.map(r=>r.name),['ok']);
});
test('duplicate identities quarantined, not double-counted',()=>{
 const res=rankBoard({...b,rows:[...b.rows,{name:' B ',value:4}]});
 assert.deepEqual(res.rows.map(r=>r.name),['A','C']); assert.equal(res.excluded.length,2);
});
test('change reports prior peer count without causal speculation',()=>{
 const old={...b,rows:[{name:'B',value:19},{name:'C',value:6},{name:'D',value:10}]};
 const next=rankBoard(b,old);assert.deepEqual(next.rows.map(r=>r.delta),[null,0,0]);
 const moved=rankBoard({...b,rows:[{name:'C',value:18},...b.rows.slice(0,1)]},old);
 assert.equal(moved.rows[0].delta,2);assert.match(moved.rows[0].explanation,/领先人数从 2 变为 0/);
});
test('never compare across boards, source versions, or reversed dates',()=>{
 for(const p of [{id:'other'},{scope:'other'},{direction:'asc'},{version:'2'},{metric:'other'},{source:'new'}]) assert.throws(()=>rankBoard(b,{...b,...p}));
 assert.throws(()=>rankBoard({...b,asOf:'2026-07-01'},{...b,asOf:'2026-08-01'}));
 assert.throws(()=>rankBoard({...b,kind:'record'}));
});
const panel=[1,2,3,4,5].map(i=>({reviewer:String(i),verified:true,conflict:false,independent:true,evidence:b.url,scores:{craft:4,originality:3,impact:2}}));
test('panel uses weighted medians; no single-outlier inflation',()=>{
 const p=scorePanel(panel);assert.equal(p.score,77.5);
 const swap=structuredClone(panel);swap[0].scores.impact=4;
 assert.equal(scorePanel(swap).score,p.score);
});
test('withhold for conflicts, duplicates or high disagreement',()=>{
 assert.equal(scorePanel(panel.slice(0,4)).state,'hold');
 assert.equal(scorePanel([...panel,panel[0]]).state,'hold');
 assert.equal(scorePanel([...panel.slice(0,4),{...panel[4],conflict:true}]).state,'hold');
 const disagree=structuredClone(panel);disagree[0].scores.craft=0;disagree[1].scores.craft=1;
 assert.equal(scorePanel(disagree).state,'hold');
 assert.throws(()=>scorePanel(panel,{craft:50}));
});
