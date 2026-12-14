import {sourceLedger} from './provenance.mjs';
import {sourceReceipt, numberedSources} from './receipts.mjs';
import {rankBoard} from './scoring.mjs';
import {t,toggle,group,name,english,metric,unit,description} from './locale.js';
const $=s=>document.querySelector(s),main=$('main');
const data=await fetch('./catalog.json?v=proof-1').then(r=>r.ok?r.json():null).catch(()=>null);
if(!data){main.innerHTML='<a href="">加载失败，点击重试。 / Load failed. Retry</a>';throw Error('Catalog unavailable')}
const list=data.boards.filter(b=>b.kind!=='planned');
const cat=new Map(list.map(b=>[b.id,b]));
const featured=['f1-racewins','wca-333-average','paris24-swimming','chopin-2025-stage3','nobel-2023-attosecond-physics','rss-rbo-hand-2','worldskills-lyon-2024-cabinetmaking-score','worldskills-lyon-2024-cabinetmaking','india-national-film-editing-2024'];
const groups=[...new Set(list.map(b=>b.group))].sort((a,b)=>list.filter(x=>x.group===b).length-list.filter(x=>x.group===a).length);
const e=(x='')=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ext=(url,label,hint='')=>/^https:\/\//i.test(url)?`<a href="${e(url)}" target="_blank" rel="noopener noreferrer" ${hint?'aria-label="'+e(hint)+'"':''}>${e(label)}<span aria-hidden="true"> ↗</span></a>`:e(label);
const fold=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
const section=g=>'#index/'+encodeURIComponent(g);
const boardLink=(b,current=false)=>`<a href="#board/${e(b.id)}"${current?' aria-current="page"':''}>${e(name(b))}</a>`;
const type=b=>b.ruleStatus==='trial'?'trial':b.kind;
const label=b=>b.ruleStatus==='trial'?t('试行积分','Trial points'):({ranked:t('排名','Ranking'),record:t('档案','Archive'),external:t('外部榜单','External'),live:t('平台快照','Snapshot')})[b.kind];
function chrome(active,field,query){
 document.documentElement.lang=t('zh-CN','en');
 $('header').innerHTML=`<a class="skip" href="#article">${t('跳到正文','Skip to article')}</a>
 <button id="menu" aria-expanded="false" aria-controls="contents" aria-label="${t('目录','Contents')}">☰</button>
 <a class="brand" href="./#subjects">Human Atlas <span lang="zh-CN">人类殿堂</span></a>
 <form role="search"><input name="q" type="search" aria-label="${t('搜索人物、作品或榜单','Search people, works or lists')}" placeholder="${t('搜索人物、作品或榜单','Search people, works or lists')}" value="${e(query)}"><button>${t('搜索','Search')}</button></form>
 <a class="compare" href="./${active?'#board/'+e(active):'#directory'}">${t('单栏版','Single list')}</a>
 <button id="lang" aria-label="${t('Switch to English','切换到中文')}">${t('English','中文')}</button>`;
 $('.skip').onclick=ev=>{ev.preventDefault();main.focus();main.scrollIntoView()};
 $('form').onsubmit=ev=>{ev.preventDefault();const hash='#search/'+encodeURIComponent($('input').value.trim());if(hash===location.hash)render();else location.hash=hash};
 $('#lang').onclick=()=>{const y=scrollY,q=$('input').value,filter=$('select')?.value;toggle();render(true);if(filter){$('select').value=filter;$('select').onchange()}$('input').value=q;scrollTo(0,y);$('#lang').focus({preventScroll:true})};
 $('nav').id='contents';
 $('nav').setAttribute('aria-label',t('目录','Contents'));
 $('nav').innerHTML=`<h2>${t('目录','Contents')}</h2>
 <a href="./#explore">${t('探索','Explore')}</a><a href="#index">${t('全部榜单与档案','All lists and archives')} <span>${list.length}</span></a>
 <h3>${t('常用条目','Selected lists')}</h3>${featured.filter(id=>cat.has(id)).map(id=>boardLink(cat.get(id),id===active)).join('')}
 <h3>${t('领域','Fields')}</h3>${groups.map(g=>`<a href="${section(g)}" ${g===field?'aria-current="page"':''}>${e(group(g))} <span>${list.filter(b=>b.group===g).length}</span></a>`).join('')}`;
 $('#menu').onclick=()=>{const open=$('nav').classList.toggle('show');$('#menu').setAttribute('aria-expanded',open);if(open)$('nav a').focus()};
 $('nav').onclick=ev=>{if(ev.target.closest('a')?.hash===location.hash){$('nav').classList.remove('show');$('#menu').setAttribute('aria-expanded',false);main.focus();scrollTo(0,0)}};
}
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('nav').classList.contains('show')){$('nav').classList.remove('show');$('#menu').setAttribute('aria-expanded',false);$('#menu').focus()}});
function index(field,query){
 const terms=fold(query).trim().split(/\s+/).filter(Boolean);
 const matches=[];
 for(const b of list){
  if(field&&b.group!==field)continue;
  const keys=fold([b.name,english(b),b.group,group(b.group),b.id,b.alias,b.source,b.id.startsWith('wca-')?'魔方 rubik speedcubing':'',b.id==='rss-rbo-hand-2'?'机器人 robotics':''].join(' '));
  const missing=terms.filter(k=>!keys.includes(k));
  const row=missing.length&&b.rows?.find(r=>missing.every(k=>fold([r.name,r.detail,r.detailEn,r.value].join(' ')).includes(k)));
  if(!missing.length||row)matches.push({b,row});
 }
 main.innerHTML=`<h1>${query?t('搜索结果','Search results'):field?e(group(field)):t('榜单与档案','Lists and archives')}</h1>
 <div class="meta"><a href="#index">${t('全部领域','All fields')}</a> · ${query?'“'+e(query)+'” · ':''}${matches.length}${t(' 个条目',' entries')}</div>
 <div class="facets">${groups.map(g=>`<a href="${section(g)}">${e(group(g))}</a>`).join('')}</div>
 <label>${t('筛选类别','Filter by type')} <select><option value="">${t('全部','All')}</option>${[...new Map(matches.map(({b})=>[type(b),label(b)]))].map(([k,x])=>'<option value="'+e(k)+'">'+e(x)+'</option>').join('')}</select></label> <span role="status"></span>
 <div id="results"></div>`;
 const populate=()=>{
  const rows=matches.filter(({b})=>!$('select').value||type(b)===$('select').value);
  $('[role=status]').textContent=rows.length+t(' 条',' results');
  $('#results').innerHTML=rows.length?groups.map(g=>{
   const items=rows.filter(x=>x.b.group===g);
   return items.length?`<h2>${e(group(g))}</h2><ul>${items.map(({b,row})=>`<li>${boardLink(b)} <small>${label(b)} · ${b.kind==='external'?e(b.source):b.rows.length+t(' 条',' entries')}${row?' · '+e(row.name):''}</small></li>`).join('')}</ul>`:'';
  }).join(''):'<p>'+t('没有匹配的条目。请检查拼写或改用英文姓名。','No entries found. Try a different spelling.')+'</p>';
 };
 $('select').onchange=populate;populate();
}
const rounds=id=>id.startsWith('chopin-2025-')?'<div class="rounds">'+[
 ['chopin-2025-stage3',t('第三轮累计分','Stage III totals')],
 ['chopin-2025-jury',t('决赛授奖','Final awards')]
 ].map(([key,title])=>'<a href="#board/'+key+'" '+(id===key?'aria-current="page"':'')+'>'+title+'</a>').join('')+'</div>':'';
function board(b){
 const ranked=['live','ranked'].includes(b.kind);
 const rows=ranked?rankBoard({...b,direction:b.direction||'desc',version:b.version||'1',asOf:b.asOf||data.built}).rows:(b.rows||[]);
 const kind=label(b);
 const loneNote=b.id==='wca-333-average'&&rows.filter(r=>r.detail).length===1?rows.find(r=>r.detail):null;
 const jury=b.id==='chopin-2025-jury';
 const more=!jury&&!ranked&&rows.some(r=>r.detail);
 const account=['se','chess'].includes(b.id.split('-')[0]);
 const rel=list.filter(x=>x.id!==b.id&&x.group===b.group).sort((x,y)=>Number(y.id.split('-')[0]===b.id.split('-')[0])-Number(x.id.split('-')[0]===b.id.split('-')[0])).slice(0,6);
 const source=ext(b.url,b.source);
 const measure=jury?t('公布分数','Score'):(b.id==='f1-racewins'?t('胜场','Wins'):metric(b))+(b.unit?' ('+unit(b)+')':'');
 const secondary=b.kind==='live'?t('本页为存档快照，不是实时排名。','Archived snapshot, not live standings.'):ranked?t((b.direction==='asc'?'从低到高':'从高到低')+'。同分并列，下一名跳号。',(b.direction==='asc'?'Lowest':'Highest')+' first. Ties share a rank and skip the next place.'):b.kind==='record'?t('保留来源顺序，不计算个人名次。','Source order preserved. No individual ranks.'):'';
 const citation=t('来源','Source');
 const ledger=sourceLedger(b,rows);
 const indexed=new Map(rows.map((r,i)=>[r,ledger.entries[i]]));
 const line=r=>{
  const {source:proof,profile}=indexed.get(r);
  const raw=jury?r.publishedScore??'—':t(r.value,r.valueEn??r.value);
  const val=(b.unit==='秒'||b.id.startsWith('chopin-')||b.id==='icho-2026-individual')&&Number.isFinite(raw)?raw.toFixed(2):raw;
  const detail=t(r.detail,r.detailEn||'');
  const match=r.name.match(/^(.+?) \((.+)\)$/);
  const person=match?t(match[2],match[1]):r.name;
  return `<tr>${ranked||jury?'<td class="rank">'+e(jury?r.officialPrize??'—':r.rank)+'</td>':''}<th scope="row">${profile?ext(profile,person):e(person)}${more?'<small class="inline">'+e(detail)+'</small>':''}</th>
  <td class="value">${e(val)}</td>${more?'<td class="note">'+e(detail)+'</td>':''}<td class="ref">${proof?ext(proof.url,'['+proof.number+']',citation+' '+proof.number+' · '+r.name):'—'}</td></tr>`;
 };
 // Choose the most balanced division between two distinct rank groups.
 let cut=0;
 if(ranked&&rows.length>=18){
  for(let i=1;i<rows.length;i++)if(rows[i].rank!==rows[i-1].rank&&Math.abs(i-rows.length/2)<Math.abs(cut-rows.length/2))cut=i;
 }
 const table=(part,start)=>`<table><caption>${e(name(b))} · ${kind} ${start+1}–${start+part.length}</caption>
 <thead><tr>${ranked||jury?'<th scope="col" class="rank">'+(jury?t('奖次','Prize'):t('名次','Rank'))+'</th>':''}<th scope="col">${account?t('账户','Account'):t('姓名','Name')}</th><th class="value" scope="col">${e(measure)}</th>${more?'<th class="note" scope="col">'+t('说明','Notes')+'</th>':''}<th class="ref" scope="col">${t('来源','Ref.')}</th></tr></thead>
 <tbody>${part.map(line).join('')}</tbody></table>`;
 const tables=cut?table(rows.slice(0,cut),0)+table(rows.slice(cut),cut):table(rows,0);
 main.innerHTML=`<div class="crumb"><a href="#index">${t('全部条目','Index')}</a> / <a href="${section(b.group)}">${e(group(b.group))}</a> / ${kind}</div>
 <h1>${e(name(b))}</h1>
 <div class="meta">${rows.length?rows.length+t(' 条记录',' entries'):''}</div>
 ${sourceReceipt(b,rows,data.built)}
 ${rounds(b.id)}
 ${b.id.startsWith('chopin-')?'<p class="scope">'+(jury?t('官方奖次 · 未获奖以 — 标示','Official awards · — no prize'):t('第三轮累计分排序，非决赛名次','Stage III score order, not final prizes'))+'</p>':''}
 <div class="sheet${cut?' split':''}">${rows.length?tables:source}</div>
 ${numberedSources(ledger,b)}
 <div class="article"><div><h2>${t('统计口径','Scope')}</h2><p class="summary">${e(description(b))} ${jury?'':e(secondary)}</p>
 ${ranked?'<details><summary>'+t('逐人名次依据','Individual rank calculations')+'</summary><ul>'+rows.map(r=>'<li><b>'+e(r.name)+'</b> · '+e(t(r.explanation,metric(b)+': '+r.value+'. '+(r.rank-1)+' ahead; '+(r.tied?'tied at ':'')+'#'+r.rank+'.'))+' '+e(t(r.detail||'',r.detailEn||''))+'</li>').join('')+'</ul></details>':''}
 </div><aside><h2>${t('资料与注释','Sources and notes')}</h2>
 <p>${source}</p>
 ${loneNote?'<p>'+ext(loneNote.evidence,loneNote.name)+'<br>'+e(t(loneNote.detail,loneNote.detailEn))+'</p>':''}
 ${b.attribution?'<p>'+e(t(b.attribution,b.attributionEn||b.attribution))+'</p>':''}
 ${b.licenseUrl?ext(b.licenseUrl,t('使用说明','Terms of use')):''}
 ${b.id==='wca-333-average'?'<p>'+t('五次去掉最快与最慢各一次，取中间三次的平均值。','Discard the best and worst of five solves and average the remaining three.')+'</p>':''}
 ${ranked?'<p>'+t('名次仅基于已收录的样本。','Ranks are calculated within this sample.')+' '+ext('https://github.com/Abbott400097/human-atlas/blob/main/SCORING.md',t('计算规则','Scoring rules'))+'</p>':''}
 ${rel.length?'<h2>'+t('相关条目','Related lists')+'</h2>'+rel.map(x=>boardLink(x)).join(''):''}
 <a href="${section(b.group)}">${t('查看此领域全部条目','All in this field')} →</a></aside></div>
 <footer><a href="#index">${t('所有领域','Full index')}</a><button id="top">${t('返回顶部','Back to top')} ↑</button></footer>`;
 $('#top').onclick=()=>{main.focus();scrollTo(0,0)};
}
function render(keep=false){
 const [path,...args]=location.hash.slice(1).split('/');
 let id='';try{id=decodeURIComponent(args.join('/'))}catch{}
 const b=!path?cat.get('f1-racewins'):path==='board'?cat.get(id):null;
 const field=path==='index'&&groups.includes(id)?id:'',q=path==='search'?id:'';
 chrome(b?.id,field,q);
 if(b)board(b);else index(field,q);
 document.title=$('h1').textContent+' · Human Atlas';
 if(keep)return;
 const old=history.state;
 if(old?.filter&&$('select')){$('select').value=old.filter;$('select').onchange()}
 const a=old?.back&&[...document.links].find(x=>x.href===old.back&&x.getClientRects().length);
 (a||main).focus({preventScroll:true});scrollTo(0,old?.y||0);
}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('a');
 if(a?.getAttribute('href')?.startsWith('#')&&!ev.defaultPrevented&&!ev.ctrlKey&&!ev.metaKey)history.replaceState({filter:$('select')?.value,y:scrollY,back:a.href},'');
});
history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>render());
render();
