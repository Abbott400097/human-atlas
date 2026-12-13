import fs from 'node:fs';
import {rankBoard} from '../dist/scoring.mjs';
const [now,prior]=process.argv.slice(2);
if(!now){console.error('Usage: node scripts/rank.mjs current-board.json [prior-board.json]');process.exit(2)}
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
try{console.log(JSON.stringify(rankBoard(read(now),prior?read(prior):null),null,2))}
catch(e){console.error(e.message);process.exit(1)}
