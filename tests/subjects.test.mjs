import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const get=f=>JSON.parse(readFileSync(new URL('../dist/'+f,import.meta.url),'utf8'));
const {nodes}=get('subjects.json'), {boards}=get('catalog.json');
const ids=new Map(nodes.map(n=>[n.id,n])), boardIds=new Map(boards.map(b=>[b.id,b]));
test('subject tree has unique multilingual nodes, existing boards, and valid and acyclic parent links',()=>{
 assert.equal(ids.size,nodes.length);
 for(const n of nodes){
  assert.ok(/^[a-z0-9-]+$/.test(n.id)&&n.zh&&n.en,n.id);
  if(n.source) assert.equal(new URL(n.source.url).protocol,'https:');
  const seen=new Set([n.id]);let p=n.parent;
  while(p!==null){assert.ok(ids.has(p)&&!seen.has(p),n.id);seen.add(p);p=ids.get(p).parent;}
  for(const b of n.boards??[])assert.ok(boardIds.has(b)&&boardIds.get(b).kind!=='planned',b);
 }
});
test('top level sciences stay adjacent and Electromagnetism supports deep source-backed browsing',()=>{
 assert.deepEqual(nodes.filter(n=>n.parent===null).slice(0,3).map(n=>n.id),['physics','chemistry','mathematics']);
 const path=[];for(let n=ids.get('te10-mode');n;n=ids.get(n.parent)){assert.ok(n.source,n.id);path.unshift(n.id)}
 assert.deepEqual(path,['physics','electromagnetism','em-waves','waveguides','rectangular-waveguides','transverse-electric-modes','te10-mode']);
 assert.equal(ids.get('te10-mode').boards?.length??0,0);
 assert.ok(ids.get('em-awards').boards.includes('ieee-2025-electromagnetics'));
});
