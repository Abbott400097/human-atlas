import { publicHttps, rankingType } from './provenance.mjs';
import { t, metric, unit } from './locale.js';
const esc = (s = '') => String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ext = (url,label) => publicHttps(url) ? '<a href="'+esc(publicHttps(url))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>' : esc(label);
const category = {
 prize:['主办方公布的奖次，不按分数重排','Official prize positions, not sorted by score'],
 archive:['成果档案，不参与排名','Achievement archive, not ranked'],
 external:['仅链接原站，不在本站重算','External results, not recalculated here'],
 planned:['待建立比较口径','Comparison criteria pending'],
 trial:['本站试行积分，非官方名次','Atlas trial points, not official standings'],
 official:['按主办方原始成绩表核对的名次','Ranks checked against the organizer’s published results'],
 liveSample:['本站按平台返回的样本排序','Atlas sorts the platform sample'],
 atlas:['本站按来源数据排序','Atlas sorts the source data']
};
const sourceName = {
 result:['单场成绩记录','Specific competition result'],
 dataset:['榜单原表／数据源','Source table or dataset'],
 context:['相关证据（不一定精确到该人）','Supporting evidence (not always person-specific)'],
 profile:['个人资料页（不等同成绩记录）','Profile (not a results record)']
};
export function sourceReceipt(board, rows, built) {
 const key = rankingType(board, rows), type = t(...category[key]);
 const date = board.asOf
   ? t('数据快照 ', 'Data snapshot ') + board.asOf.slice(0,10)
   : built ? t('目录编入 ', 'Catalog build ') + built.slice(0,10) : t('未标日期','Undated');
 const same = t('；相同指标并列（1、1、3）','; equal values tie (1, 1, 3)');
 const order = board.direction === 'asc' ? t('从低到高','low to high') : t('从高到低','high to low');
 const method = ['atlas','trial','liveSample'].includes(key) ?
    [metric(board),board.unit?unit(board):'',order].filter(Boolean).join(' · ') + same :
    key==='official'?metric(board)+t(' · 保留官方同分名次',' · Official ties preserved') : '';
 const notes = [
   [t('来源','Source'),ext(board.url,board.source??t('未列明','Not listed'))],
   [t('名次口径','Ranking'),esc(type)],
   [t('数据日期','Date'),esc(date)],
   ...(method ? [[t('比较指标','Measure'),esc(method)]] : []),
   ...(board.version ? [[t('数据／规则版本','Data or rule version'),esc(board.version)]] : []),
   ...(board.releasedAt ? [[t('原始版本发布','Source release'),esc(board.releasedAt.slice(0,10))]] : []),
   ...(board.sourceContext ? [[t('比赛范围','Event scope'),esc(t(board.sourceContext,board.sourceContextEn??board.sourceContext))]] : []),
   ...(board.sourceColumn ? [[t('原表字段','Source field'),esc(t(board.sourceColumn,board.sourceColumnEn??board.sourceColumn))]] : [])
 ];
 return '<dl class="data-receipt" aria-label="'+t('数据口径','Data provenance')+'">'+notes.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
}
export function numberedSources(ledger, board) {
 if(!ledger.sources.length)return '';
 return '<details class="source-ledger"><summary>'+t('原始出处','Source ledger')+' ('+ledger.sources.length+')</summary><ol>'+
  ledger.sources.map(entry=>'<li><b>['+entry.number+']</b> '+ext(entry.url,t(...sourceName[entry.type]))+
   ' <span>'+esc(new URL(entry.url).hostname)+' · '+entry.count+t(' 条记录',' rows')+'</span></li>').join('')+'</ol>'+
  (board?.rawSha256?'<p class="source-digest">SHA-256 <code>'+esc(board.rawSha256)+'</code></p>':'')+'</details>';
}
