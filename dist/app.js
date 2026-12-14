import {rankBoard} from './scoring.mjs';
import {t,toggle,group,metric,unit,name,english,description} from './locale.js';
const $=s=>document.querySelector(s),v=$('#view');
const data=await fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).catch(()=>null);
if(!data){v.innerHTML='<p class="wrap">请刷新重试。 / Please reload to retry.</p>';throw Error('catalog unavailable')}
const {boards,built}=data, byId=new Map(boards.map(b=>[b.id,b]));
const e=(s='')=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?e(u.href):'#'}catch{return '#'}};
const link=(u,label)=>'<a class="link out" href="'+safe(u)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'<span aria-hidden="true"> ↗</span></a>';
const labels=()=>({live:t('在线榜','Live feed'),ranked:t('可复算榜','Ranked'),record:t('成果档案','Archive'),external:t('外部榜单','External'),planned:t('待建','Proposed')});
const badge=b=>'<span class="tag '+e(b.kind)+'">'+(b.ruleStatus==='trial'?t('试行计分','Trial points'):labels()[b.kind])+'</span>';
const num=n=>n.toLocaleString('en-US'),pad=n=>String(n).padStart(2,'0');
const count=k=>boards.filter(b=>b.kind===k).length;
const when=new Date(built).toISOString().slice(0,10);
const page=s=>'<section class="wrap page"><a href="#directory" class="breadcrumb">← '+t('领域索引','Index')+'</a>'+s+'</section>';
const base='https://github.com/Abbott400097/human-atlas';
const features=['chopin-2025-jury','f1-racewins','wca-333-average','india-national-film-editing-2024','nobel-2023-attosecond-physics','rss-rbo-hand-2'];
// Each register has its own unit and scope. Prize and credit rows retain source order.
const publishedGroups=[...new Set(boards.filter(b=>b.kind!=='planned').map(b=>b.group))].map(g=>[g,boards.filter(b=>b.group===g&&b.kind!=='planned').length]).sort((a,b)=>b[1]-a[1]);
const fields=()=>[
 ['nobel-2023-attosecond-physics',t('阿秒物理','Attosecond physics'),t('2023 诺贝尔物理学奖 · 共同得主','2023 Nobel Prize in Physics · Co-laureates'),r=>t(r.detail,r.detailEn)],
 ['wca-333-average',t('魔方速拧','Speedcubing'),t('WCA · 三阶五次平均用时','WCA · 3×3×3 average of five'),r=>r.value.toFixed(2)+t(' 秒',' s')],
 ['chopin-2025-jury',t('钢琴演奏','Piano'),t('2025 肖邦国际钢琴比赛 · 评委会授奖','2025 Chopin Competition · Jury awards'),r=>t(r.value,r.valueEn)],
 ['f1-racewins',t('一级方程式','Formula 1'),t('F1DB · 车手生涯大奖赛胜场','F1DB · Career Grand Prix victories'),r=>r.value+t(' 胜',' wins')],
 ['rss-rbo-hand-2',t('机器人学','Robotics'),t('RSS 2026 时间检验奖 · 论文共同作者','RSS 2026 Test of Time · Paper co-authors'),r=>r.value+' · 2014'],
 ['india-national-film-editing-2024',t('电影剪辑','Film editing'),t('第 72 届印度国家电影奖 · 最佳剪辑','72nd Indian National Film Awards · Editing'),r=>r.value+' · '+t(r.detail,r.detailEn).split(' · ').at(-1)]
];
function register([id,title,context,result]){
 const b=byId.get(id);
 if(!b?.rows?.length)return '';
 const ranked=b.kind==='ranked';
 const people=(ranked?rankBoard(spec(b,b.rows,b.asOf??built)).rows:b.rows).slice(0,3);
 const url='#board/'+id;
 return `<section class="register" aria-labelledby="reg-${id}"><h2 id="reg-${id}"><a id="open-${id}" href="${url}">${title}<span class="open-label">${ranked?t('完整榜单','Standings'):t('完整档案','Archive')} →</span></a></h2>
 <p>${context}</p>
 ${people.map((r,i)=>{
 const n=r.name.match(/^(.+?) \((.+)\)$/);
 const person=n?t(n[2],n[1]):r.name;
 const proof=id==='wca-333-average'?r.evidence:r.link;
 return `<div class="entry"><a class="result" id="read-${id}-${i}" href="${url}">${ranked?'<span class="position">'+pad(r.rank)+'</span>':''}<strong>${e(person)}</strong><span class="outcome${ranked?' measured':''}">${e(result(r))}</span></a><a class="proof" href="${safe(proof||b.url)}" target="_blank" rel="noopener noreferrer" aria-label="${e(person)} · ${t('查看原始来源（新窗口）','Open source (new window)')}" title="${e(b.source)}">${t('来源','Source')} ↗</a></div>`;
 }).join('')}</section>`;
}
function home(){
 const total=boards.length-count('planned');
 v.innerHTML=`<section class="wrap hall" aria-labelledby="hall-title">
 <div class="mast"><h1 id="hall-title">${t('人类名人堂','Hall of Fame')}</h1><p>${t('六项精选 · 各领域独立排名或授奖。','Six selections · No cross-field ranking.')}</p><time datetime="${when}">${t('数据快照','Snapshot')}　${when}</time></div>
 <div class="jump" role="group" aria-label="${t('按领域浏览','Browse by field')}">
 <a id="browse-all" href="#field/all">${t('全部已收录','Published')} <b>${total}</b></a>
 ${publishedGroups.map(([g,n],i)=>`<a id="browse-${i}" href="#field/${encodeURIComponent(g)}">${e(group(g))} <b>${n}</b></a>`).join('')}</div>
 <div class="registers">${fields().map(register).join('')}</div></section>`+directory();
 $('.hall').onclick=ev=>{const a=ev.target.closest('a[id]');
 if(a&&a.hash===location.hash&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();history.replaceState(null,'');route();return}
 if(a)history.replaceState({scroll:window.scrollY,anchor:a.id,atlasFilters:{...filters}},'')};
 bindDirectory();
}
const groups=[...new Set(boards.map(b=>b.group))].sort((a,b)=>a.localeCompare(b,'zh'));
const fold=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
const searchData=new Map(boards.map(b=>[b.id,fold([b.name,b.alias,english(b),b.group,b.directoryCode,b.id,b.source,b.id==='rss-rbo-hand-2'?'机器人 robotics':'',b.id.startsWith('wca-')?'魔方 cubing rubik cube':''].join(' '))]));
const filters={q:'',group:'',kind:'published',p:0};
const directory=()=>`<section class="wrap section" id="directory">
 <div class="headrow"><h2>${t('领域索引','The index')}</h2><div class="coverage">${t('可复算榜','Ranked')} <b>${count('ranked')}</b>　${t('在线榜','Live')} <b>${count('live')}</b>　${t('档案','Archives')} <b>${count('record')}</b>　${t('外部','External')} <b>${count('external')}</b></div></div>
 <div class="filters"><label class="search"><span aria-hidden="true">⌕</span><input id="q" type="search" placeholder="${t('搜索人物、作品或领域','Search people, works or fields')}" aria-label="${t('搜索人物、作品或领域','Search people, works or fields')}"></label>
 <select id="group" aria-label="${t('领域','Field')}"><option value="">${t('所有领域','All fields')}</option>${groups.map(g=>'<option value="'+e(g)+'">'+e(group(g))+'</option>').join('')}</select>
 <select id="kind" aria-label="${t('状态','Status')}"><option value="published">${t('已收录','Published')}</option><option value="">${t('全部（含待建）','All incl. proposed')}</option>${Object.entries(labels()).map(([k,n])=>'<option value="'+k+'">'+n+' ('+num(count(k))+')</option>').join('')}</select></div>
 <div class="searchnote"><p id="total" aria-live="polite"></p><button id="reset" type="button">${t('重置筛选','Reset filters')}</button></div>
 <div id="cards"></div><div class="pagination"><button type="button" class="button" id="prev">← ${t('上一页','Previous')}</button><span id="counter" class="mono"></span><button type="button" class="button" id="next">${t('下一页','Next')} →</button></div></section>`;
const priority=[...features,'worldskills-lyon-2024-cabinetmaking','nobel-physics','paris24-swimming','fide-open','ath-100-women','chess-blitz','olympic-art-literature','moma-photograph','se-robotics'];
function bindDirectory(){
 const q=$('#q'),g=$('#group'),k=$('#kind'),prev=$('#prev'),next=$('#next');
 function render(){
  q.value=filters.q;g.value=filters.group;k.value=filters.kind;
  const terms=fold(filters.q).trim().split(/\s+/).filter(Boolean);
  const matches=[];
  for(const b of boards){
   if((filters.group&&b.group!==filters.group)||(filters.kind==='published'?b.kind==='planned':filters.kind&&b.kind!==filters.kind))continue;
   const meta=searchData.get(b.id)+' '+fold(group(b.group));
   const missing=terms.filter(term=>!meta.includes(term));
   const person=missing.length?b.rows?.find(r=>missing.every(term=>fold([r.name,r.value,r.detail,r.detailEn].join(' ')).includes(term))):null;
   if(missing.length&&!person)continue;
   const pos=priority.indexOf(b.id);
   matches.push({b,person,order:pos>=0?pos:20+['ranked','live','record','external','planned'].indexOf(b.kind)});
  }
  matches.sort((a,b)=>a.order-b.order);
  const size=16,pages=Math.max(1,Math.ceil(matches.length/size));filters.p=Math.min(filters.p,pages-1);
  $('#total').textContent=num(matches.length)+t(' 个结果 · 仅检索已收录的署名，待建领域需另选',' results · Names from indexed records only. Proposed fields are opt-in.');
  $('#cards').innerHTML=matches.slice(filters.p*size,filters.p*size+size).map(({b,person})=>'<a class="card" id="go-'+e(b.id)+'" href="#board/'+encodeURIComponent(b.id)+'"><span class="domain">'+e(group(b.group))+'</span><strong>'+e(name(b))+'</strong><span class="person">'+e(person?.name??(b.kind==='planned'?'':b.id==='rss-rbo-hand-2'?'Deimel & Brock':b.rows?.[0]?.name??b.source))+'</span>'+badge(b)+'<span class="arrow" aria-hidden="true">→</span></a>').join('')||'<p class="empty">'+t('没有匹配结果。试试英文名或扩大筛选范围。','No matches. Try another spelling or widen your filters.')+' <a class="link" href="#contribute">'+t('提名新领域','Propose a field')+'</a></p>';
  $('#counter').textContent=(filters.p+1)+' / '+pages;
  prev.disabled=!filters.p;next.disabled=filters.p+1>=pages;
 }
 for(const [el,key] of [[q,'q'],[g,'group'],[k,'kind']])el.addEventListener(el===q?'input':'change',()=>{filters[key]=el.value;filters.p=0;render()});
 $('#reset').onclick=()=>{Object.assign(filters,{q:'',group:'',kind:'published',p:0});render();q.focus()};
 for(const [button,n] of [[prev,-1],[next,1]])button.onclick=()=>{filters.p+=n;render();$('#directory').scrollIntoView();$('#cards a')?.focus({preventScroll:true})};
 $('#cards').onclick=ev=>{const a=ev.target.closest('a.card');if(a)history.replaceState({scroll:window.scrollY,anchor:a.id,atlasFilters:{...filters}},'')};
 render();
}
const spec=(b,list,asOf)=>({...b,direction:b.direction??'desc',version:b.version??'1',asOf,rows:list});
const computed=b=>['live','ranked'].includes(b.kind);
function initialRows(b){
 if(!computed(b))return b.rows;
 try{
  const input=spec(b,b.rows,b.asOf??built);
  if(b.kind!=='ranked')return rankBoard(input).rows;
  const key='atlas-snapshot-v1:'+b.id;
  let history=[];try{history=JSON.parse(localStorage.getItem(key))??[]}catch{}
  if(!Array.isArray(history))history=[];
  const t=Date.parse(input.asOf);
  const prior=history.find(p=>Date.parse(p.asOf)<t);
  let ranked;try{ranked=rankBoard(input,prior??null)}catch{ranked=rankBoard(input)}
  if(!history.some(p=>p.asOf===input.asOf)){
   try{localStorage.setItem(key,JSON.stringify([input,...history].sort((x,y)=>Date.parse(y.asOf)-Date.parse(x.asOf)).slice(0,2)))}catch{}
  }
  return ranked.rows
 }catch{return []}
}
const priorKey=id=>'atlas-public-rank-v1:'+id;
function readPrior(id){try{return JSON.parse(localStorage.getItem(priorKey(id)))}catch{return null}}
function storePrior(id,d){try{localStorage.setItem(priorKey(id),JSON.stringify(d))}catch{}}
let current, interval;
function rows(list,b){
 const comp=computed(b);
 return list.map(r=>{
 const more=t(r.detail,r.detailEn||r.detail?.replace(/金/g,'G').replace(/银/g,'S').replace(/铜/g,'B'));
 const val=t(r.value,r.valueEn??r.value);
 const a=fold(filters.q).trim().split(/\s+/).some(word=>word&&fold(r.name).includes(word));
 const explanation=comp?t(r.explanation,metric(b)+': '+val+'. '+(b.direction==='asc'?'Lower':'Higher')+' is better. '+(r.rank-1)+' ahead in this sample; '+(r.tied?'tied at ':'')+'#'+r.rank+'.'+(r.previousRank?' Previous rank: #'+r.previousRank+'.':'')):'';
 const math=b.id==='wca-333-average'&&r.id==='2019WANY36'&&r.value===3.51&&!more?t('去掉 3.39 和 4.61 秒，','Discard 3.39 and 4.61 seconds. ')+'(3.68 + 3.41 + 3.45) ÷ 3 ≈ 3.51 s. ':'';
 return '<div class="row'+(a?' hit':'')+'"><span class="rank">'+(comp?pad(r.rank):'·')+'</span><span class="name">'+(r.link?link(r.link,r.name):e(r.name))+'</span><span class="metric">'+e(val)+(b.unit?' '+e(unit(b)):'')+(more?'<small>'+e(more)+'</small>':'')+(r.delta?'<small>'+(r.delta>0?'↑ ':'↓ ')+Math.abs(r.delta)+'</small>':'')+'</span>'+(comp?'<details class="explain"><summary>'+t('名次依据','Why this rank?')+'</summary><p>'+e(math+explanation)+' '+(r.evidence?link(r.evidence,b.ruleStatus==='trial'?t('核对该届赛果','Edition results'):t('原始证据','Source evidence')):'')+'</p></details>':'')+'</div>';
 }).join('');
}
let feed,waiting,backoff=0;
async function readFeed(){
 if(Date.now()<backoff)throw Error('cooldown');
 if(feed&&Date.now()-feed.time<60000)return feed;
 if(!waiting)waiting=fetch('https://lichess.org/api/player',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(7000),cache:'no-store'}).then(async res=>{
  if(res.status===429)backoff=Date.now()+1000*Math.max(60,Number(res.headers.get('Retry-After'))||60);
  if(!res.ok)throw Error('status');
  feed={raw:await res.json(),time:Date.now()};return feed;
 }).finally(()=>waiting=null);
 return waiting;
}
async function refresh(b){
 const status=$('#feed-state'),button=$('#refresh');if(!status||!button||button.disabled)return;
 button.disabled=true;status.textContent=t('正在获取排名…','Fetching ratings…');
 try{
 const {raw,time}=await readFeed();
 const values=raw[b.mode];
 if(!Array.isArray(values)||!values.length)throw Error();
 if(current!==b.id||!status.isConnected)return;
 const list=values.filter(x=>typeof x.username==='string'&&Number.isFinite(x.perfs?.[b.mode]?.rating)).map(x=>({name:x.username,value:x.perfs[b.mode].rating,link:'https://lichess.org/@/'+encodeURIComponent(x.username)}));
 if(!list.length)throw Error();
 const input=spec(b,list,new Date(time).toISOString()),prev=readPrior(b.id)??spec(b,b.rows,b.asOf??built);
 let ranked;try{ranked=rankBoard(input,prev)}catch{ranked=rankBoard(input)}
 $('#rows').innerHTML=rows(ranked.rows,b);storePrior(b.id,input);
 status.textContent=t('上次获取：','Last fetched: ')+new Date(time).toLocaleString(t('zh-CN','en-US'));
 }catch{status.textContent=t('刷新失败，显示快照：','Refresh failed. Snapshot: ')+(readPrior(b.id)?.asOf??b.asOf??built)}
 finally{button.disabled=false}
}
function board(id){
 const b=byId.get(id);if(!b){v.innerHTML=page('<h1>'+t('找不到榜单','Board not found')+'</h1>');return}
 current=id;document.title=name(b)+' · Human Atlas';
 let list=initialRows(b);
 if(b.kind==='live'){try{const cache=readPrior(id);if(cache?.id===id&&cache.rows.length)list=rankBoard(cache).rows}catch{}}
 const notes=t(b.attribution,b.attributionEn??b.attribution);
 const body=list?.length?'<div class="panel"><div class="row tablehead"><span>'+ (computed(b)?t('名次','Rank'):'')+'</span><span>'+t('署名与证据','Credit & source')+'</span><span>'+e(metric(b))+'</span></div><div id="rows">'+rows(list,b)+'</div></div>':b.kind==='external'?'<div class="panel"><h2>'+t('在原站查看完整结果','View results at the source')+'</h2>'+link(b.url,b.source)+'</div>':'<div class="panel"><h2>'+t('待建立榜单','Proposed field')+'</h2><p>'+t('尚未确定证据、比较范围和复核方法。缺少记录不代表没有高手。','Evidence, scope and review rules are not yet established. An empty field is not an assessment of ability.')+'</p></div>';
 v.innerHTML=page(`<div class="eyebrow">${e(group(b.group))}　/　${badge(b)}</div><h1>${e(name(b))}</h1><p class="lead">${e(description(b))}</p>
 <div class="facts">${b.url?link(b.url,b.source):''}${b.licenseUrl?link(b.licenseUrl,t('数据许可','Data terms')):''}${b.directoryCode?'O*NET '+e(b.directoryCode):''}${b.asOf?t('快照 ','Snapshot ')+e(b.asOf.slice(0,10)):''}${b.rawSource?link(b.rawSource,t('原始资料','Source file')):''}</div>
 ${notes?'<p class="mut">'+e(notes)+'</p>':''}
 ${b.kind==='live'?'<div class="actions"><button class="button" id="refresh">'+t('刷新排名','Refresh')+'</button><span id="feed-state" role="status"></span></div>':''}
 ${body}<div class="actions"><a class="button" href="#contribute/${encodeURIComponent(id)}">${t('为本页补充证据','Contribute evidence')} →</a><a class="link" href="#method">${t('查看规则','View methodology')}</a></div>`);
 if(b.kind==='live'){$('#refresh').onclick=()=>refresh(b);refresh(b);interval=setInterval(()=>{if(!document.hidden)refresh(b)},120000)}
}
function method(){
 const sections=[
 [t('收录范围','Coverage'),t('已收录包括可复算榜、Lichess 在线榜、成果档案和外部榜单入口。待建领域单独列出，仅接受提名。','Published entries include metric rankings, Lichess feeds, credited achievements and outbound official lists. Proposed fields are separate and accept nominations only.'),t('Lichess 榜展示平台账号。打开页面后每两分钟尝试更新；一分钟内复用同一请求。失败时显示附日期的快照。','Lichess lists platform accounts. We check every two minutes while visible, reusing responses for one minute. A failed refresh keeps the dated snapshot.')],
 [t('一个榜，一条规则','One measure per board'),t('相同数值并列（1、1、3）。名次变化只比较本机保存的同榜、同规则样本。上次未收录不等于首次上榜。','Equal values tie (1, 1, 3). Changes compare local snapshots under the same rules. Missing from a prior sample does not mean a debut.'),t('WCA 用秒数或步数。奥运样本试行金 3、银 2、铜 1，仅比较已纳入的奖牌。正式奖项按主办方决定展示，不按分数重排。','WCA events use seconds or moves. Our trial medal scores use 3, 2 and 1 for gold, silver and bronze within each sample. Official jury prizes are preserved, not inferred from points.')],
 [t('不折算成个人总分','No universal score'),t('F1DB 的生涯统计、MoMA 的馆藏数和 Stack Exchange 的声望不能互换。后两项可能含团体或化名，不是个人能力分。','F1DB career totals, MoMA collection counts and Stack Exchange reputation are not interchangeable. The latter two may include groups or pseudonyms and do not measure ability.'),t('团队成果不自动归给个人。主观评审原型要求至少五位独立、无利益冲突的评审，目前尚未进行真人评分。','We do not assign collective work to individuals by default. Peer scores require five independent reviewers without conflicts. No such scores have been issued.')+' '+link(base+'/blob/main/BOARD-RULES.md',t('查看规则草案','Read the draft rules'))],
 [t('数据来源','Sources'),t('职业目录的 1,016 个标题来自 ','The 1,016 occupational titles come from ')+link('https://www.onetcenter.org/database.html','O*NET 31.0')+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+t('。职业目录不等于全球覆盖，也不提供评分。','; this is neither worldwide coverage nor a rating system.'),link('https://lichess.org/player','Lichess')+' · '+link('https://data.nobelprize.org/specification/','Nobel Prize API')+' · '+when+' UTC. '+t('其余来源与许可见各榜详情。','See each entry for additional sources and licenses.')]];
 v.innerHTML=page('<div class="notes"><h1>'+t('排名规则与来源','How the atlas works')+'</h1>'+sections.map(([h,p,s],i)=>'<div class="panel"><h2>'+pad(i+1)+' / '+h+'</h2><p>'+p+'</p><p>'+s+'</p></div>').join('')+'<a class="button" href="./rules.json" download>'+t('下载规则 JSON','Download rules · JSON')+'</a></div>');
}
function draft(key){
 const b=byId.get(key);
 v.innerHTML=page(`<h1>${t('提名与证据','Contribute evidence')}</h1><p class="lead">${t('在本机生成 JSON 草稿，不上传、不改变排名。如需公开提交，请另行创建 GitHub Issue。请勿包含私人信息。','Export a local JSON draft. Nothing is uploaded or ranked. To share publicly, open a separate GitHub issue. Do not include private details.')}</p>
 <form class="form" id="draft"><label>${t('领域或榜单','Field or board')}<input required name="field" value="${b?e(name(b)):''}"></label><label>${t('公开署名','Public credit')}<input required name="person"></label><label>${t('公开证据链接','Public source')}<input required name="url" type="url" placeholder="https://"></label><label>${t('具体贡献','Contribution')}<textarea required name="claim" placeholder="${t('谁做了什么？哪部分可核验？','Who did what? What can be verified?')}"></textarea></label><div class="actions"><button class="button primary" type="submit">${t('导出提名 JSON','Export JSON')}</button><button class="button" type="button" id="load">${t('恢复本机草稿','Restore draft')}</button></div><p id="form-status" role="status"></p>${link(base+'/issues/new',t('公开提交至 GitHub','Open a public GitHub issue'))}</form>`);
 const form=document.querySelector('#draft'),status=document.querySelector('#form-status');
 form.onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(form));let u;
 try{u=new URL(d.url);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{status.textContent=t('请输入有效的公开 HTTPS 链接','Enter a valid public HTTPS URL.');return}
 if([d.field,d.person,d.claim].some(s=>!s.trim())){status.textContent=t('请填写领域、署名和具体贡献','Provide a field, public credit and contribution.');return}
 const record={schema:'human-atlas/evidence-v1',board:b?.id??null,...d,createdAt:new Date().toISOString(),state:'unreviewed'};
 let saved=true;try{localStorage.setItem('atlas-evidence-v1',JSON.stringify(record))}catch{saved=false}
 const blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json'});const object=URL.createObjectURL(blob);const a=document.createElement('a');a.href=object;a.download='human-atlas-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
 status.textContent=saved?t('已生成 JSON 并保存本机草稿。未上传。','JSON exported and saved locally. Not uploaded.'):t('已生成 JSON。浏览器未保存草稿，未上传。','JSON exported but not saved or uploaded.');};
 document.querySelector('#load').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('atlas-evidence-v1'));if(!d)throw Error();for(const k of ['field','person','url','claim'])form.elements[k].value=d[k]??'';status.textContent=t('已恢复草稿','Draft restored.')}catch{status.textContent=t('没有可恢复的本机草稿','No saved draft.')}};
}
function chrome(){
 document.documentElement.lang=t('zh-CN','en');
 $('.nav').innerHTML=`<a class="brand" href="#home"><svg width="52" height="52" viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5"><g transform="rotate(30 30 30)"><circle cx="30" cy="30" r="28"/><ellipse cx="30" cy="30" rx="19" ry="28"/><ellipse cx="30" cy="30" rx="7" ry="28"/><path d="M2 30H58M6 16Q30 21 54 16M6 44Q30 39 54 44"/></g></svg>Human Atlas</a><nav><a href="#directory"><svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m12 12 6 6"/></svg> ${t('搜索人物与榜单','Search')}</a><a href="#method">${t('排名规则','Method')}</a><a href="#contribute">${t('提名','Contribute')}</a></nav><button id="language" type="button" aria-label="${t('Switch to English','切换到中文')}">${t('EN','中文')}</button>`;
 $('footer').innerHTML='<a href="#home">Human Atlas ↑</a><a href="#method">'+t('规则与来源','Method & sources')+'</a>'+link(base,'GitHub');
 $('#language').onclick=()=>{
 const values=$('#draft')?Object.fromEntries(new FormData($('#draft'))):null;
 const y=window.scrollY,oldIndex=$('#directory')?.getBoundingClientRect().top;
 const opened=[...document.querySelectorAll('details')].map(x=>x.open);
 toggle();chrome();route(true);
 if(values)for(const [key,value] of Object.entries(values))$('#draft').elements[key].value=value;
 document.querySelectorAll('details').forEach((x,i)=>x.open=opened[i]);
 if(y>0&&$('#directory')&&oldIndex<=0)window.scrollTo(0,$('#directory').offsetTop-oldIndex);else window.scrollTo(0,y);$('#language').focus({preventScroll:true});
 };
}
function route(preserve=false){
 clearInterval(interval);current=null;
 const [screen,id]=location.hash.slice(1).split('/');
 let decoded='';try{decoded=decodeURIComponent(id??'')}catch{}
 document.title=t('人类名人堂','Human Atlas')+' · '+t('Human Atlas','People & achievements');
 if(!preserve&&screen==='field')Object.assign(filters,{q:'',group:groups.includes(decoded)?decoded:'',kind:'published',p:0});
 if(!preserve&&(screen==='field'||!screen||screen==='home'||screen==='directory')&&history.state?.atlasFilters)Object.assign(filters,history.state.atlasFilters);
 if(screen==='board')board(decoded);else if(screen==='method')method();else if(screen==='contribute')draft(decoded);else home();
 if(preserve)return;
 const prev=history.state;
 if(prev?.anchor&&document.getElementById(prev.anchor)){window.scrollTo(0,prev.scroll);document.getElementById(prev.anchor).focus({preventScroll:true});return}
 if(screen==='directory'||screen==='field'){$('#directory').scrollIntoView();$('#q').focus({preventScroll:true})}
 else{window.scrollTo(0,0);if(screen)v.focus({preventScroll:true})}
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>route());
chrome();route();
