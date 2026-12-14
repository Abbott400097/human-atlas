// A source link is not automatically a record-level proof.
export function publicHttps(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

export function sourceLedger(board, rows) {
  const boardURL = publicHttps(board.url), raw = publicHttps(board.rawSource);
  const sources = [], ids = new Map();
  const register = (url, type) => {
    if (!url) return null;
    if (!ids.has(url)) {
      const entry = { number: sources.length + 1, url, type, count: 0 };
      ids.set(url, entry); sources.push(entry);
    }
    const entry = ids.get(url); entry.count += 1;
    return entry;
  };
  const entries = rows.map(row => {
    const evidence = publicHttps(row.evidence), profile = publicHttps(row.link);
    const url = evidence || boardURL || raw || profile;
    const specificResult = url && /^https:\/\/www\.worldcubeassociation\.org\/competitions\//.test(url);
    const type = specificResult ? 'result' : url && (url === boardURL || url === raw) ? 'dataset' :
      url && ['trial'].includes(board.ruleStatus) ? 'context' : evidence ? 'context' : 'profile';
    return { source: register(url, type), profile: profile && profile !== url ? profile : null };
  });
  return { sources, entries };
}

export function rankingType(board, rows) {
  if (board.id === 'chopin-2025-jury') return 'prize';
  if (board.kind === 'record') return 'archive';
  if (board.kind === 'external') return 'external';
  if (board.kind === 'planned') return 'planned';
  if (board.ruleStatus === 'trial') return 'trial';
  if (rows.length && rows.every(r => Number.isInteger(r.officialRank) && r.officialRank === r.rank))
    return 'official';
  if (board.kind === 'live') return 'liveSample';
  return 'atlas';
}
