// Human Atlas scoring v1 · MIT. Use trusted adapters only, never arbitrary form input.
const text = s => typeof s === 'string' && s.trim().length > 0;
function https(s) {
  try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password; }
  catch { return false; }
}
const norm = s => String(s).normalize('NFC').trim();
const key = r => norm(r.id ?? r.name);
const signature = b => JSON.stringify([b.id,b.metric,b.direction,b.source,b.version??'1',b.scope??'',b.unit??'',b.window??'']);
const decimal = x => typeof x === 'string' && /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(x.trim()) ? Number(x) : x;

function prepare(b) {
  if (!text(b.id) || !text(b.metric) || !text(b.source) || !['asc','desc'].includes(b.direction) ||
      !Array.isArray(b.rows) || ['planned','record','external'].includes(b.kind))
    throw new TypeError('Only rank a defined numeric metric on one eligible board');
  if (b.asOf != null && !Number.isFinite(Date.parse(b.asOf))) throw new TypeError('Invalid asOf');
  const excluded = [], valid = [], counts = new Map();
  for (const r of b.rows) {
    const score = decimal(r.score ?? r.value);
    const evidence = r.evidence ?? (https(b.url) ? b.url : r.link);
    let reason = null;
    if (!text(r.name) || !key(r)) reason = '缺少公开署名或标识';
    else if (r.boardId != null && r.boardId !== b.id) reason = '不属于本榜';
    else if (r.verified === false || (r.state != null && !['verified','approved'].includes(r.state))
        || (r.origin === 'community' && !(r.verified === true && r.state === 'approved')))
      reason = '证据待复核';
    else if (!https(evidence)) reason = '缺少有效 HTTPS 来源';
    else if (!Number.isFinite(score)) reason = '指标不是有效数值';
    else if (score < (b.min ?? -Infinity) || score > (b.max ?? Infinity)) reason = '指标超出范围';
    if (reason) { excluded.push({name:r.name??'',reason}); continue; }
    valid.push({...r, score, evidence, value:r.value??score});
    counts.set(key(r), (counts.get(key(r))??0)+1);
  }
  const rows = valid.filter(r => {
    if (counts.get(key(r)) === 1) return true;
    excluded.push({name:r.name, reason:'身份重复，待消歧'}); return false;
  }).sort((a,z) => a.score === z.score ? (key(a)<key(z)?-1:1) :
      (b.direction === 'asc' ? a.score-z.score : z.score-a.score));
  let rank = 0;
  for (let i=0; i<rows.length; i++) {
    if (!i || rows[i-1].score !== rows[i].score) rank=i+1;
    rows[i].rank=rank;
    rows[i].tied = rows[i-1]?.score===rows[i].score || rows[i+1]?.score===rows[i].score;
  }
  return {rows,excluded};
}

export function rankBoard(board, previousBoard=null) {
  const {rows,excluded}=prepare(board);
  const prior = new Map();
  if (previousBoard) {
    if (signature(board)!==signature(previousBoard)) throw new TypeError('Board or rule mismatch');
    if (previousBoard.asOf && board.asOf && Date.parse(previousBoard.asOf) >= Date.parse(board.asOf))
      throw new RangeError('Previous snapshot must predate this one');
    for (const r of prepare(previousBoard).rows) prior.set(key(r),r);
  }
  const order = board.direction==='asc'?'越低越好':'越高越好';
  for (const r of rows) {
    const p=prior.get(key(r));
    r.delta=p?p.rank-r.rank:null;
    r.previousRank=p?.rank??null;
    r.previousScore=p?.score??null;
    r.explanation=board.metric+'：'+r.value+'，'+order+'。样本内有 '+(r.rank-1)+' 人领先，'+
      (r.tied?'并列':'')+'第 '+r.rank+'。';
    if (p) r.explanation+='上期第 '+p.rank+'（'+p.value+'）；领先人数从 '+(p.rank-1)+' 变为 '+(r.rank-1)+'。';
    else if (previousBoard) r.explanation+='未出现在上期样本中。';
  }
  return {...board,rows,excluded};
}

// Optional peer panel; acceptance, independence and evidence are checked OFFLINE by reviewers.
// Scores a single attributed work, not a lifetime, identity or occupation. No production votes included.
export function scorePanel(reviews, weights={craft:40,originality:30,impact:30}) {
  const dims=Object.keys(weights);
  if (!dims.length || dims.some(d=>!Number.isFinite(weights[d])||weights[d]<=0) ||
      Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-100)>1e-9) throw new RangeError('Weights must total 100');
  const panel=reviews.filter(r=>text(r.reviewer)&&r.independent===true&&r.conflict===false&&r.verified===true&&
      https(r.evidence)&&dims.every(d=>Number.isInteger(r.scores?.[d])&&r.scores[d]>=0&&r.scores[d]<=4));
  if (new Set(panel.map(r=>norm(r.reviewer))).size!==panel.length)
    return {state:'hold',reason:'重复评审员'};
  if (panel.length<5) return {state:'hold',reason:'至少需要五名独立合格评审'};
  const medians={},spreads={};
  for(const d of dims) {
    const a=panel.map(r=>r.scores[d]).sort((x,y)=>x-y),n=a.length;
    medians[d]=(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2;
    spreads[d]=a[Math.ceil(.75*n)-1]-a[Math.ceil(.25*n)-1];
  }
  if (Object.values(spreads).some(x=>x>=2))
    return {state:'hold',reason:'评审分歧过大，需复核',medians,spreads};
  const score=dims.reduce((s,d)=>s+weights[d]*medians[d]/4,0);
  return {state:'scored',score,medians,spreads,reviewers:panel.length};
}
