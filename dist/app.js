import {sourceLedger} from './provenance.mjs';
import {sourceReceipt, numberedSources} from './receipts.mjs';
import {rankBoard} from './scoring.mjs';
import {t,toggle,group,metric,unit,name,english,description} from './locale.js';
const $=s=>document.querySelector(s),v=$('#view');
const data=await fetch('./catalog.json?v=proof-1').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).catch(()=>null);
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
const features=['chopin-2025-stage3','f1-racewins','wca-333-average','india-national-film-editing-2024','nobel-2023-attosecond-physics','rss-rbo-hand-2'];
// The subject tree is a navigation aid. Attaching a board never changes its scope.
const subjectData=await fetch('./subjects.json?v=explore-1').then(r=>r.ok?r.json():null).catch(()=>null);
const nodes=subjectData?.nodes||[],lookup=new Map(nodes.map(n=>[n.id,n]));
const children=new Map(),boardBranches=new Map();
for(const n of nodes){
 const parent=n.parent||null;
 if(!children.has(parent))children.set(parent,[]);
 children.get(parent).push(n);
 for(const id of n.boards||[])if(!boardBranches.has(id))boardBranches.set(id,n);
}
const kids=n=>children.get(n?.id||null)||[];
const term=n=>e(t(n.zh,n.en));
const pathTo=n=>{
 const a=[];
 while(n&&!a.includes(n)){a.unshift(n);n=lookup.get(n.parent)}
 return a;
};
const uri=n=>'#subject/'+encodeURIComponent(n.id);
const branchLink=n=>'<a href="'+uri(n)+'">'+term(n)+'</a>';
const attached=n=>(n.boards||[]).map(id=>byId.get(id)).filter(b=>b&&b.kind!=='planned');
const descendantLists=n=>[...new Set(nodes.filter(x=>pathTo(x).includes(n)).flatMap(attached))];
const boardTrail=id=>{
 const n=boardBranches.get(id);
 return n?'<a href="#subjects">'+t('学科目录','Subjects')+'</a> / '+pathTo(n).map(branchLink).join(' / '):'<a href="#directory">'+t('领域索引','Index')+'</a> / '+e(group(byId.get(id).group));
};
const listLink=b=>`<li><a href="#board/${encodeURIComponent(b.id)}">${e(name(b))}</a><small>${badge(b)}${b.rows?.length?' · '+b.rows.length+t(' 条',' entries'):''}</small></li>`;
const branch=n=>{
 const lower=kids(n),size=lower.length;
 return `<section class="branch"><h2>${branchLink(n)}${size?'<small>'+size+t(' 个分支',' branches')+'</small>':''}</h2>
 <ul>${lower.map(x=>'<li>'+branchLink(x)+(kids(x).length?'<span aria-label="'+kids(x).length+t(' 个分支',' branches')+'">'+kids(x).length+'</span>':'')+'</li>').join('')}</ul></section>`;
};
let treeQuery='';
function subjects(id='',preserve=false){
 const n=lookup.get(id);
 if(!preserve)treeQuery=history.state?.treeQuery||'';
 if(id&&!n){v.innerHTML=page('<h1>'+t('未找到该学科','Subject not found')+'</h1><a href="#subjects">'+t('学科目录','Subjects')+'</a>');return}
 const family=n?pathTo(n):[],peers=n?kids(lookup.get(n.parent)).filter(x=>x!==n):[];
 const lists=n?attached(n):[],other=n?descendantLists(n).filter(b=>!lists.includes(b)):[];
 const source=n?.source;
 const title=n?term(n):t('学科与领域','Subjects & fields');
 document.title=(n?t(n.zh,n.en):title)+' · Human Atlas';
 const subgroups=kids(n).filter(x=>kids(x).length),leaves=kids(n).filter(x=>!kids(x).length);
 const indexLabel=t('学科目录','Subjects');
 const crumbs=n?'<div class="crumbs"><a href="#subjects">'+indexLabel+'</a>'+family.slice(0,-1).map(x=>' <span>/</span> '+branchLink(x)).join('')+' <span>/</span> <strong aria-current="page">'+title+'</strong></div>':'';
 const boardSection=(heading,items)=>items.length?'<section class="reading"><h2>'+heading+'</h2><ul>'+items.map(listLink).join('')+'</ul></section>':'';

 v.innerHTML=`<section class="wrap tree">${crumbs}
 <div class="treehead"><div><h1>${title}</h1>
 <p>${n?[t('第 '+family.length+' 级','Level '+family.length),kids(n).length?kids(n).length+t(' 个直属分支',' direct branches'):'',lists.length?lists.length+t(' 个本级条目',' attached lists'):'',other.length?other.length+t(' 个下级条目',' descendant lists'):''].filter(Boolean).join('　'):kids().length+t(' 个一级领域',' fields')+'　'+nodes.length+t(' 个分类',' topics')}</p></div>
 <label><span>${t('检索分类','Find a subject')}</span><input id="tree-query" type="search" autocomplete="off" placeholder="${t('电磁学、钢琴、数学…','Electromagnetism, piano, math…')}" value="${e(treeQuery)}"></label></div>
 <div id="matches" hidden></div><div id="branches">
 ${!n?'<div class="treegrid">'+kids().map(branch).join('')+'</div>':
 `<div class="treeframe"><div>
 ${subgroups.length?'<div class="treegrid">'+subgroups.map(branch).join('')+'</div>':''}
 ${leaves.length?'<section class="leaves"><h2>'+t(subgroups.length?'其他直属分支':'下一级分类',subgroups.length?'Other direct branches':'Subtopics')+'</h2><ul>'+leaves.map(x=>'<li>'+branchLink(x)+'</li>').join('')+'</ul></section>':''}
 ${boardSection(t('本级榜单与档案','Lists and records here'),lists)}
 ${!lists.length&&!other.length?'<p class="no-list">'+t('本级暂无独立榜单。','No standalone ranking for this topic.')+'</p>':''}
 ${boardSection(t('下级分类中的条目','Lists filed under subtopics'),other)}
 ${source?'<p class="tree-source">'+t('分类参考　','Classification source: ')+link(source.url,source.label)+'</p>':''}
 </div>
 <aside>${peers.length?'<h2>'+t('同级分类','Sibling topics')+'</h2><ul>'+peers.map(x=>'<li>'+branchLink(x)+'</li>').join('')+'</ul>':''}
 <a href="#explore">${t('检索所有人物与榜单','Search all people and lists')}</a></aside></div>`}
 </div></section>${n?'':outlineIndex()}`;
 const q=$('#tree-query'),matches=$('#matches');
 const markLinks=()=>document.querySelectorAll('.tree a').forEach((a,i)=>{a.id='topic-link-'+i});
 const search=()=>{
  treeQuery=q.value;
  const words=fold(treeQuery.normalize('NFKC')).trim().split(/\s+/).filter(Boolean);
  matches.hidden=!words.length;$('#branches').hidden=!!words.length;
  if(words.length){
   const found=nodes.filter(x=>{const key=fold([x.zh,x.en,x.id].join(' ').normalize('NFKC'));return words.every(w=>key.includes(w))});
   matches.innerHTML='<p role="status">'+found.length+t(' 个分类',' subjects')+'</p><ul>'+found.map(x=>'<li>'+branchLink(x)+'<small>'+pathTo(x).slice(0,-1).map(term).join(' / ')+'</small></li>').join('')+'</ul><a href="#explore/find/'+encodeURIComponent(treeQuery)+'">'+t('搜索人物与榜单','Search people and lists')+'</a>';
  }else matches.innerHTML='';
  markLinks();
 };
 q.oninput=search;search();
 $('.tree').onclick=ev=>{const a=ev.target.closest('a[id]');if(a&&a.hash===location.hash&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();q.value='';search();v.focus();return}
  if(a)history.replaceState({scroll:scrollY,anchor:a.id,treeQuery,atlasFilters:{...filters}},'')};
 if(!n)bindOutline();
}
const groups=[...new Set(boards.map(b=>b.group))].sort((a,b)=>a.localeCompare(b,'zh'));
const fold=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
const searchData=new Map(boards.map(b=>[b.id,fold([b.name,b.alias,english(b),b.group,b.directoryCode,b.id,b.source,b.id==='rss-rbo-hand-2'?'机器人 robotics':'',b.id.startsWith('wca-')?'魔方 cubing rubik cube':''].join(' '))]));
const filters={mode:'',q:'',group:'',kind:'published',p:0};
// Use the same taxonomy as #subjects. Boards are visible only when their parent is opened.
function outline(n){
 const dots=kids(n),lists=attached(n),count=descendantLists(n).length;
 if(!dots.length&&!lists.length)return '<li class="terminal">'+branchLink(n)+'</li>';
 const meta=[dots.length?dots.length+t(' 分支',' branches'):'',count?count+t(' 条目',' lists'):''].filter(Boolean).join(' · ');
 return `<li><details id="fold-${e(n.id)}"><summary>${term(n)} <small>${meta}</small></summary>
 <ul><li class="overview"><a href="${uri(n)}">${t('查看','About ')}${term(n)}</a></li>
 ${dots.map(outline).join('')}${lists.map(listLink).join('')}</ul></details></li>`;
}
const outlineIndex=()=>`<section class="wrap catalogue" aria-labelledby="catalog-title">
 <div class="catline"><h2 id="catalog-title">${t('领域索引','Subject index')}</h2>
 <button type="button" id="collapse">${t('全部收起','Collapse all')}</button>
 <a href="#explore">${t('探索与检索','Explore and search')}</a></div>
 <ul class="outlines">${kids().map(outline).join('')}</ul>
 <a class="unfiled" href="#explore/unfiled">${t('尚未归入目录','Not yet classified')} · ${boards.filter(b=>b.kind!=='planned'&&!boardBranches.has(b.id)).length}</a>
 </section>`;
function bindOutline(){
 const holder=$('.catalogue');
 holder.querySelectorAll('a').forEach((a,i)=>{a.id='outline-link-'+i});
 for(const id of history.state?.openFolders||[]){const d=document.getElementById(id);if(d)d.open=true}
 $('#collapse').onclick=()=>{holder.querySelectorAll('details').forEach(d=>d.open=false)};
 holder.onclick=ev=>{
  const a=ev.target.closest('a');if(!a)return;
  history.replaceState({anchor:a.id,scroll:scrollY,treeQuery,openFolders:[...holder.querySelectorAll('details[open]')].map(d=>d.id)},'');
 };
}
const selections=()=>[
 [t('评分与奖次','Scores and prizes'),t('肖邦大赛第三轮的排序，到决赛还一样吗？','How did the Chopin Competition change between Stage III and the final?'),['chopin-2025-stage3','chopin-2025-jury']],
 [t('速度与稳定性','Speed and consistency'),t('一次最快和五次平均，榜首是同一个人吗？','Who tops the fastest single solve and the average of five?'),['wca-333','wca-333-average']],
 [t('满分与并列','Perfect scores and ties'),t('同年的数学和化学奥赛，榜首各有几个人？','How many contestants shared first place in each Olympiad?'),['imo-2026-individual','icho-2026-individual']],
 [t('个人与合作','People and partnerships'),t('哪些成果由多人共同署名？','Which advances were credited to more than one person?'),['nobel-2023-attosecond-physics','ieee-2025-electromagnetics']]
];
function explore(){
 document.title=t('探索','Explore')+' · Human Atlas';
 v.innerHTML=directory();
 bindDirectory();
}
const directory=()=>`<section class="section" id="directory" aria-labelledby="index-title">
 <div class="headrow"><h1 id="index-title">${t('探索','Explore')}</h1><div class="coverage">${t('可复算榜','Ranked')} <b>${count('ranked')}</b>　${t('在线榜','Live')} <b>${count('live')}</b>　${t('档案','Archives')} <b>${count('record')}</b>　${t('外部','External')} <b>${count('external')}</b></div></div>
 <div class="filters"><label class="search"><span aria-hidden="true">⌕</span><input id="q" type="search" placeholder="${t('搜索人物、作品或领域','Search people, works or fields')}" aria-label="${t('搜索人物、作品或领域','Search people, works or fields')}"></label>
 <select id="group" aria-label="${t('领域','Field')}"><option value="">${t('所有领域','All fields')}</option>${groups.map(g=>'<option value="'+e(g)+'">'+e(group(g))+'</option>').join('')}</select>
 <select id="kind" aria-label="${t('状态','Status')}"><option value="published">${t('已收录','Published')}</option><option value="">${t('全部（含待建）','All incl. proposed')}</option>${Object.entries(labels()).map(([k,n])=>'<option value="'+k+'">'+n+' ('+num(count(k))+')</option>').join('')}</select></div>
 <div class="explore-nav"><a href="#explore/all">${t('查看全部收录','All published lists')}</a><a href="#explore/unfiled">${t('尚未归入目录','Unclassified')}</a><a href="#directory">${t('按层级浏览','Browse by subject')}</a></div>
 <div class="searchnote"><p id="total" aria-live="polite"></p><button id="reset" type="button">${t('重置筛选','Reset filters')}</button></div>
 <div class="tree curated">${selections().map(([label,question,ids])=>'<section><h2>'+label+'</h2><p>'+question+'</p><ul>'+ids.map(id=>byId.get(id)).filter(Boolean).map(listLink).join('')+'</ul></section>').join('')}</div>
 <div id="cards"></div><div class="pagination"><button type="button" class="button" id="prev">← ${t('上一页','Previous')}</button><span id="counter" class="mono"></span><button type="button" class="button" id="next">${t('下一页','Next')} →</button></div></section>`;
const priority=[...features,'worldskills-lyon-2024-cabinetmaking','nobel-physics','paris24-swimming','fide-open','ath-100-women','chess-blitz','olympic-art-literature','moma-photograph','se-robotics'];
function bindDirectory(){
 const q=$('#q'),g=$('#group'),k=$('#kind'),prev=$('#prev'),next=$('#next');
 function render(){
  q.value=filters.q;g.value=filters.group;k.value=filters.kind;
  const terms=fold(filters.q).trim().split(/\s+/).filter(Boolean);
  const show=!!(terms.length||filters.mode||filters.group||filters.kind!=='published');
  $('.curated').hidden=show;$('#cards').hidden=!show;$('.pagination').hidden=!show;
  $('#reset').hidden=!show;
  if(!show){$('#total').textContent=t('从一个问题出发','Start with a question');return}
  const matches=[];
  for(const b of boards){
   if(filters.mode==='unfiled'&&(boardBranches.has(b.id)||b.kind==='planned'))continue;
   if((filters.group&&b.group!==filters.group)||(filters.kind==='published'?b.kind==='planned':filters.kind&&b.kind!==filters.kind))continue;
   const meta=searchData.get(b.id)+' '+fold(group(b.group)+' '+pathTo(boardBranches.get(b.id)).map(n=>n.zh+' '+n.en).join(' '));
   const missing=terms.filter(term=>!meta.includes(term));
   const person=missing.length?b.rows?.find(r=>missing.every(term=>fold([r.name,r.value,r.detail,r.detailEn].join(' ')).includes(term))):null;
   if(missing.length&&!person)continue;
   const pos=priority.indexOf(b.id);
   matches.push({b,person,order:pos>=0?pos:20+['ranked','live','record','external','planned'].indexOf(b.kind)});
  }
  matches.sort((a,b)=>a.order-b.order);
  const size=42,pages=Math.max(1,Math.ceil(matches.length/size));filters.p=Math.min(filters.p,pages-1);
  const start=filters.p*size,slice=matches.slice(start,start+size);
  const range=pages>1?(start+1)+'–'+(start+slice.length)+' / ':'';
  $('.pagination').hidden=pages<=1;
  $('#total').textContent=(filters.mode==='unfiled'?t('尚未归入目录 · ','Unclassified · '):'')+range+num(matches.length)+t(' 个结果 · 仅检索已收录的署名，待建领域需另选',' results · Names from indexed records only. Proposed fields are opt-in.');
  $('#cards').innerHTML=slice.map(({b,person})=>{
   const credit=person?.name??(b.kind==='planned'?'':b.id==='rss-rbo-hand-2'?'Deimel & Brock':b.rows?.[0]?.name??b.source);
   return '<a class="card" id="go-'+e(b.id)+'" href="#board/'+encodeURIComponent(b.id)+'"><strong>'+e(name(b))+'</strong>'+badge(b)+'<span class="index-meta">'+e(group(b.group))+(credit?' · <span>'+e(credit)+'</span>':'')+'</span></a>';
  }).join('')||'<p class="empty">'+t('没有匹配结果。试试英文名或扩大筛选范围。','No matches. Try another spelling or widen your filters.')+' <a class="link" href="#contribute">'+t('提名新领域','Propose a field')+'</a></p>';
  $('#counter').textContent=(filters.p+1)+' / '+pages;
  prev.disabled=!filters.p;next.disabled=filters.p+1>=pages;
 }
 for(const [el,key] of [[q,'q'],[g,'group'],[k,'kind']])el.addEventListener(el===q?'input':'change',()=>{filters[key]=el.value;filters.p=0;render()});
 $('#reset').onclick=()=>{Object.assign(filters,{mode:'',q:'',group:'',kind:'published',p:0});history.replaceState(null,'','#explore');render();q.focus()};
 $('#directory').querySelectorAll('a').forEach((a,i)=>{a.id='explore-link-'+i});
 $('#directory').onclick=ev=>{const a=ev.target.closest('a');if(!a||a.matches('.card'))return;
  if(a.hash===location.hash&&a.hash.startsWith('#explore/')){ev.preventDefault();history.replaceState(null,'');route();return}
  history.replaceState({scroll:scrollY,anchor:a.id,atlasFilters:{...filters}},'')
 };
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
 const jury=b.id==='chopin-2025-jury',comp=computed(b);
 const proofs=[],ledger=sourceLedger(b,list);
 const body=list.map((r,i)=>{
  const val=jury?r.publishedScore??'—':t(r.value,r.valueEn??r.value);
  const amount=Number.isFinite(val)&&(b.unit==='秒'||b.id.startsWith('chopin-')||b.id==='icho-2026-individual')?val.toFixed(2):val;
  const more=t(r.detail,r.detailEn||'');
  const hit=fold(filters.q).trim().split(/\s+/).some(word=>word&&fold(r.name).includes(word));
  const {source,profile}=ledger.entries[i];
  const src=source?.url;
  const human=r.name.match(/^(.+?) \((.+)\)$/);
  const who=human?t(human[2],human[1]):r.name;
  if(comp){
   const detail=t(r.explanation,metric(b)+': '+amount+'. '+(b.direction==='asc'?'Lower':'Higher')+' is better. '+(r.rank-1)+' ahead; '+(r.tied?'tied at ':'')+'#'+r.rank+'.'+(r.previousRank?' Previous rank: #'+r.previousRank+'.':''));
   proofs.push('<li><b>'+e(r.name)+'</b> · '+e(detail)+(more?' '+e(more):'')+' '+link(src||b.url,t('出处','Source'))+'</li>');
  }
  return `<tr${hit?' class="hit"':''}>${comp||jury?'<td class="place">'+e(jury?r.officialPrize??'—':r.rank)+'</td>':''}<th scope="row">${profile?'<a href="'+safe(profile)+'" target="_blank" rel="noopener noreferrer">'+e(who)+'</a>':e(who)}${!comp&&!jury&&more?'<small>'+e(more)+'</small>':''}</th><td class="amount">${e(amount)}${r.delta?'<small>'+(r.delta>0?'↑':'↓')+Math.abs(r.delta)+'</small>':''}</td><td class="cite">${source?'<a href="'+safe(src)+'" target="_blank" rel="noopener noreferrer" aria-label="'+e(r.name)+' · '+t('来源','Source')+' '+source.number+'">['+source.number+']</a>':'—'}</td></tr>`;
 }).join('');
 const measure=jury?t('公布分数','Score'):metric(b)+(b.unit?' ('+unit(b)+')':'');
 return `<table><caption>${e(name(b))}</caption><thead><tr>${comp||jury?'<th scope="col" class="place">'+(jury?t('奖次','Prize'):t('名次','Rank'))+'</th>':''}<th scope="col">${/^(se|chess)-/.test(b.id)?t('账号','Account'):t('姓名','Name')}</th><th class="amount" scope="col">${e(measure)}</th><th class="cite" scope="col">${t('来源','Ref.')}</th></tr></thead><tbody>${body}</tbody></table>
 ${numberedSources(ledger,b)}
 ${proofs.length?'<details><summary>'+t('逐人名次依据','Individual rank calculations')+' ('+proofs.length+')</summary><ul>'+proofs.join('')+'</ul></details>':''}`;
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
 $('#rows').innerHTML=rows(ranked.rows,b);$('#size').textContent=ranked.rows.length;storePrior(b.id,input);
 status.textContent=t('上次获取：','Last fetched: ')+new Date(time).toLocaleString(t('zh-CN','en-US'));
 }catch{status.textContent=t('刷新失败，显示快照：','Refresh failed. Snapshot: ')+(readPrior(b.id)?.asOf??b.asOf??built)}
 finally{button.disabled=false}
}
const rounds=id=>id.startsWith('chopin-2025-')?'<div class="rounds">'+[
 ['chopin-2025-stage3',t('第三轮累计分','Stage III totals')],
 ['chopin-2025-jury',t('决赛授奖','Final awards')]
 ].map(([key,title])=>'<a href="#board/'+key+'" '+(id===key?'aria-current="page"':'')+'>'+title+'</a>').join('')+'</div>':'';
function board(id){
 const b=byId.get(id);if(!b){v.innerHTML=page('<h1>'+t('找不到榜单','Board not found')+'</h1>');return}
 current=id;document.title=name(b)+' · Human Atlas';
 let list=initialRows(b);
 if(b.kind==='live'){try{const cache=readPrior(id);if(cache?.id===id&&cache.rows.length)list=rankBoard(cache).rows}catch{}}
 const notes=t(b.attribution,b.attributionEn??b.attribution);
 if(list?.length){
  const jury=id==='chopin-2025-jury';
  v.innerHTML=`<section class="wrap ledger"><div class="trail">${boardTrail(id)}<a href="./reference.html#board/${e(id)}">${t('文献版','Reference edition')}</a></div>
  <h1>${e(name(b))}</h1>
  ${rounds(id)}
  <div class="stamp"><span><b id="size">${list.length}</b>${t(' 条记录',' entries')}</span>${b.kind==='live'?'<button id="refresh">'+t('刷新排名','Refresh')+'</button><span id="feed-state" role="status"></span>':''}</div>
  ${sourceReceipt(b,list,built)}
  <div id="rows">${rows(list,b)}</div>
  <div class="basis"><h2>${t('范围与方法','Scope and method')}</h2><p>${e(description(b))}</p>${notes?'<p>'+e(notes)+'</p>':''}
  ${b.licenseUrl?link(b.licenseUrl,t('数据许可','Terms')):''} ${b.rawSource?link(b.rawSource,t('原始资料','Source file')):''}
  <div class="actions"><a class="link" href="#contribute/${encodeURIComponent(id)}">${t('补充证据','Contribute evidence')} →</a><a class="link" href="#method">${t('查看规则','Methodology')}</a></div></div></section>`;
  if(b.kind==='live'){$('#refresh').onclick=()=>refresh(b);refresh(b);interval=setInterval(()=>{if(!document.hidden)refresh(b)},120000)}
  return;
 }
 const body=b.kind==='external'?'<div class="panel"><h2>'+t('在原站查看完整结果','View results at the source')+'</h2>'+link(b.url,b.source)+'</div>':'<div class="panel"><h2>'+t('待建立榜单','Proposed field')+'</h2><p>'+t('尚未确定证据、比较范围和复核方法。缺少记录不代表没有高手。','Evidence, scope and review rules are not yet established. An empty field is not an assessment of ability.')+'</p></div>';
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
 $('.nav').innerHTML=`<a class="brand" href="#subjects">Human Atlas <span lang="zh-CN">人类殿堂</span></a><nav><a href="#subjects">${t('分类','Topics')}</a><a href="#directory">${t('索引','Index')}</a><a href="#explore">${t('探索','Explore')}</a><a href="#method">${t('规则','Method')}</a><a href="#contribute">${t('提名','Contribute')}</a></nav><button id="language" type="button" aria-label="${t('Switch to English','切换到中文')}">${t('EN','中文')}</button>`;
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
 if(!preserve&&['explore','field'].includes(screen)){
  let q='';if(id==='find')try{q=decodeURIComponent(location.hash.split('/').slice(2).join('/'))}catch{}
  Object.assign(filters,{mode:screen==='field'||id==='all'?'all':id==='unfiled'?'unfiled':'',q,group:groups.includes(decoded)?decoded:'',kind:'published',p:0});
 }
 if(!preserve&&(screen==='field'||screen==='explore'||!screen||screen==='home'||screen==='subjects'||screen==='directory')&&history.state?.atlasFilters)Object.assign(filters,history.state.atlasFilters);
 if(screen==='board')board(decoded);else if(screen==='method')method();else if(screen==='contribute')draft(decoded);else if(screen==='explore'||screen==='field')explore();else if(screen==='directory'){document.title=t('领域索引','Subject index')+' · Human Atlas';v.innerHTML=outlineIndex();bindOutline()}else subjects(screen==='subject'?decoded:'',preserve);
 for(const a of document.querySelectorAll('.nav nav a')){
  if(a.hash==='#'+(screen==='home'||!screen||screen==='subject'?'subjects':screen))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(preserve)return;
 const prev=history.state;
 if(prev?.anchor&&document.getElementById(prev.anchor)){window.scrollTo(0,prev.scroll);document.getElementById(prev.anchor).focus({preventScroll:true});return}
 if(screen==='explore'||screen==='field'){scrollTo(0,0);if(id==='find')$('#q').focus({preventScroll:true});else v.focus({preventScroll:true})}
 else{window.scrollTo(0,0);if(screen)v.focus({preventScroll:true})}
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>route());
chrome();route();
