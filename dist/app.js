import {rankBoard} from './scoring.mjs';
const v=document.querySelector('#view');
const data=await fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).catch(()=>null);
if(!data){v.innerHTML='<p class="wrap">目录暂时未能加载，请刷新页面。</p>';throw Error('catalog unavailable')}
const {boards,built}=data, byId=new Map(boards.map(b=>[b.id,b]));
const e=(s='')=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?e(u.href):'#'}catch{return '#'}};
const link=(u,t)=>'<a class="link" href="'+safe(u)+'" target="_blank" rel="noopener noreferrer">'+e(t)+'</a>';
const labels={live:'可实时刷新',ranked:'可复算排名',record:'官方档案',external:'官方榜单入口',planned:'待建立榜单'};
const badge=b=>'<span class="tag '+e(b.kind)+'">'+(b.ruleStatus==='trial'?'试行计分':labels[b.kind])+'</span>';
const num=n=>n.toLocaleString('zh-CN');
const c=(k)=>boards.filter(b=>b.kind===k).length;
const when=new Date(built).toISOString().slice(0,10);

const card=b=>`<a class="card" href="#board/${encodeURIComponent(b.id)}"><strong>${e(b.name)}</strong><span class="mut">${e(b.group)}</span>${badge(b)}</a>`;
const page=s=>'<section class="wrap page"><a href="#directory" class="breadcrumb">全部榜单</a>'+s+'</section>';
const snapshot=b=>computed(b)?rankBoard(spec(b,b.rows,b.asOf??built)).rows:b.rows;
function cover(b){
 const top=b?.rows?.length?snapshot(b).slice(0,3):[];
 const release=b?.url?.split('/').at(-1);
 return `<article class="main-board">
 <div class="coverline"><b>01 / 竞技</b><span>站内可复算</span></div>
 <h2>F1 大奖赛胜场</h2><p>按车手职业生涯正赛胜场排序，不校正参赛次数与年代。</p>
 <table class="flag-table"><thead><tr><th scope="col">名次</th><th scope="col">车手</th><th scope="col">胜场</th></tr></thead>
 <tbody>${top.map(r=>`<tr><td>${String(r.rank).padStart(2,'0')}</td><th scope="row">${e(r.name)}</th><td>${num(r.score)}</td></tr>`).join('')}</tbody></table>
 <div class="flag-foot"><a href="#board/f1-racewins">完整榜单 ↗</a>${link(b.url,'F1DB '+release)}</div></article>`;
}
const picks=[
 ['02 / 竞技','国际象棋 · 公开组','国际棋联发布的等级分榜，和线上平台快棋分分开。','FIDE · 官方榜单','https://ratings.fide.com/top_lists.phtml'],
 ['03 / 纪录','女子百米 · 历史成绩','按合法风速下的比赛用时看历史成绩，不是赛季综合积分。','World Athletics · 官方榜单',byId.get('ath-100-women')?.url],
 ['04 / 科学','诺贝尔物理学奖','按年份浏览获奖者，不给科学家排总名次。','Nobel Prize · 官方档案',null,'#board/nobel-physics'],
 ['05 / 技艺','三阶魔方 · 平均成绩','以正式赛事的五次还原计算，去掉最快和最慢后取平均。','WCA · 站内可复算',null,'#board/wca-333-average'],
];
function flagship([label,title,desc,source,url,path]){
 return `<article class="flag-pick"><div class="flag-kicker">${e(label)}</div><h3>${e(title)}</h3><p>${e(desc)}</p>${path?`<a class="link" href="${path}">${e(source)} ↗</a>`:link(url,source+' ↗')}</article>`;
}
function home(){
 v.innerHTML=`<div class="wrap">
 <div class="dateline"><b>人类名人堂</b><span>${num(boards.length)} 个细分入口</span><time datetime="${when}" aria-label="目录快照日期">${when.replaceAll('-','.')}</time></div>
 <section class="front-intro" aria-labelledby="front-title"><div><div class="flag-kicker">编选 / SELECTED LEADERBOARDS</div><h1 id="front-title">谁在各自领域做到顶尖？</h1><p>从能核查的成绩、纪录和成果开始。每张榜单有自己的口径，不给全人类算一个总分。</p></div><a href="#directory">浏览完整领域索引 ↓</a></section>
 <section class="flag-edition" aria-label="精选人类榜单与纪录">${cover(byId.get('f1-racewins'))}<div class="flag-side">${picks.map(flagship).join('')}</div></section>
 <div class="expansion-strip"><strong>新收录</strong><a class="link" href="#board/wca-333fm-average">三阶魔方最少步</a><a class="link" href="#board/paris24-swimming">巴黎奥运游泳</a><a class="link" href="#board/olympic-art-literature">历史奥运文学</a><a class="link" href="#method">评分口径</a></div>
 </div>`+directory();
 bindDirectory();
}
const groups=[...new Set(boards.map(b=>b.group))].sort((a,b)=>a.localeCompare(b,'zh'));
const directory=()=>'<section class="wrap section" id="directory"><div class="headrow"><div><h2>领域索引</h2><span class="mut">可按领域和数据状态筛选。待建领域暂无排名。</span></div></div><div class="filters"><input id="q" type="search" placeholder="搜索领域，如摄影、Chess、电影剪辑" aria-label="搜索领域"><select id="group" aria-label="领域"><option value="">所有领域</option>'+groups.map(g=>'<option>'+e(g)+'</option>').join('')+'</select><select id="kind" aria-label="状态"><option value="">所有状态</option>'+Object.entries(labels).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></div><p id="total" class="mut" aria-live="polite"></p><div id="cards" class="grid"></div><div class="pagination"><button type="button" class="button" id="prev">上一页</button><span id="counter" class="mono mut"></span><button type="button" class="button" id="next">下一页</button></div></section>';
const filters={q:'',group:'',kind:'',p:0};
function bindDirectory(){
 const q=document.querySelector('#q'),g=document.querySelector('#group'),k=document.querySelector('#kind'),prev=document.querySelector('#prev'),next=document.querySelector('#next');
 q.value=filters.q;g.value=filters.group;k.value=filters.kind;
 function render(){
  const terms=filters.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let matches=boards.filter(b=>(!filters.group||b.group===filters.group)&&(!filters.kind||b.kind===filters.kind)&&terms.every(t=>[b.name,b.alias,b.group,b.directoryCode].join(' ').toLowerCase().includes(t)));
  if(!terms.length)matches=matches.slice().sort((a,b)=>['ranked','live','record','external','planned'].indexOf(a.kind)-['ranked','live','record','external','planned'].indexOf(b.kind));
  const pages=Math.max(1,Math.ceil(matches.length/24));filters.p=Math.min(filters.p,pages-1);
  document.querySelector('#total').textContent='找到 '+num(matches.length)+' 个细分入口';
  document.querySelector('#cards').innerHTML=matches.slice(filters.p*24,filters.p*24+24).map(card).join('')||'<p>没有匹配的领域。试试英文关键词，或到「提交证据」提出新榜。</p>';
  document.querySelector('#counter').textContent=(filters.p+1)+' / '+pages;
  prev.disabled=!filters.p;next.disabled=filters.p+1>=pages;
 }
 for(const [el,key] of [[q,'q'],[g,'group'],[k,'kind']])el.addEventListener(el===q?'input':'change',()=>{filters[key]=el.value;filters.p=0;render()});
 prev.onclick=()=>{filters.p--;render();q.scrollIntoView({block:'nearest'})};
 next.onclick=()=>{filters.p++;render();q.scrollIntoView({block:'nearest'})};
 render();
}
function rows(list,b){
 return list.map(r=>'<div class="row"><span class="rank">'+(r.rank?String(r.rank).padStart(2,'0'):'·')+'</span><span class="name">'+(r.link?link(r.link,r.name):e(r.name))+'</span><span class="metric">'+e(r.value)+(b?.unit?' '+e(b.unit):'')+(r.detail?'<small class="score-detail">'+e(r.detail)+'</small>':'')+(r.delta?'<small class="delta">'+(r.delta>0?'升 ':'降 ')+Math.abs(r.delta)+' 位</small>':'')+'</span>'+(r.explanation?'<details class="explain"><summary>名次依据</summary><p>'+e(r.explanation)+' '+(r.evidence?link(r.evidence,'原始证据'):'')+'</p></details>':'')+'</div>').join('');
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
async function refresh(b){
 const status=document.querySelector('#feed-state'), button=document.querySelector('#refresh');
 if(!status||!button||button.disabled)return;
 button.disabled=true;status.textContent='正在请求 Lichess…';
 try{
  const res=await fetch('https://lichess.org/api/player',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(7000),cache:'no-store'});
  if(!res.ok)throw Error('status '+res.status);
  const raw=(await res.json())[b.mode];
  if(!Array.isArray(raw)||!raw.length)throw Error('empty');
  if(current!==b.id)return;
  const next=raw.filter(x=>typeof x.username==='string'&&Number.isFinite(x.perfs?.[b.mode]?.rating)).map((x,i)=>({rank:i+1,name:x.username,value:x.perfs[b.mode].rating,link:'https://lichess.org/@/'+encodeURIComponent(x.username)}));
  if(!next.length)throw Error('bad shape');
  const now=new Date().toISOString(),input=spec(b,next,now);
  const prev=readPrior(b.id)??spec(b,b.rows,b.asOf??built);
  let result;try{result=rankBoard(input,prev)}catch{result=rankBoard(input)}
  document.querySelector('#rows').innerHTML=rows(result.rows,b);
  const changed=!prev?.rows?.length||JSON.stringify(prev.rows.map(x=>[x.name,x.score??x.value]))!==JSON.stringify(next.map(x=>[x.name,x.score??x.value]));
  if(changed)storePrior(b.id,input);
  status.textContent='已抓取最新返回 · '+new Date().toLocaleString('zh-CN');
 }catch{if(current===b.id)status.textContent='暂时无法连接 Lichess；保留最近成功加载的数据。'}
 finally{button.disabled=false}
}
function board(id){
 const b=byId.get(id);
 if(!b){v.innerHTML=page('<h1>找不到榜单</h1><p>可以返回目录重新搜索。</p>');return}
 current=b.id;
 let body='';
 if(b.rows?.length)body='<div class="panel"><div class="row"><span class="mut">'+(computed(b)?'名次':'记录')+'</span><span class="mut">署名与证据</span><span class="mut">'+e(b.metric)+'</span></div><div id="rows">'+rows(initialRows(b),b)+'</div></div>';
 else if(b.kind==='external')body='<div class="panel"><h2>查看原始榜单</h2><p>此入口由 '+e(b.source)+' 提供。成绩、覆盖范围和更新时间以官方页面为准。</p>'+link(b.url,'查看官方排名')+'</div>';
 else body='<div class="panel"><h2>待建立榜单</h2><p>需要先定义可纳入的证据、比较范围和复核方法。缺少记录不代表没有高手。</p><a class="button primary" href="#contribute/'+encodeURIComponent(b.id)+'">为这个榜提交证据</a></div>';
 v.innerHTML=page('<div class="eyebrow">'+e(b.group)+'</div><h1>'+e(b.name)+'</h1>'+ (b.alias?'<p class="mut">'+e(b.alias)+'</p>':'')+'<p class="lead">'+e(b.desc)+'</p><div class="facts">'+badge(b)+(b.url?link(b.url,b.source):'')+(b.licenseUrl?link(b.licenseUrl,'数据许可与条款'):'')+(b.directoryCode?'<span class="mut">职业词条：O*NET '+e(b.directoryCode)+'</span>':'')+(b.asOf?'<span class="mut">快照 '+e(b.asOf.slice(0,10))+'</span>':'')+'</div>'+(b.attribution?'<p class="mut source-note">'+e(b.attribution)+(b.rawSource?' '+link(b.rawSource,'原始快照'):'')+'</p>':'')+ (b.kind==='live'?'<div class="actions"><button id="refresh" class="button">刷新排名</button><span id="feed-state" class="status" aria-live="polite">构建快照 · '+when+'</span></div>':'')+body);
 if(b.kind==='live'){document.querySelector('#refresh').onclick=()=>refresh(b);refresh(b);interval=setInterval(()=>{if(!document.hidden)refresh(b)},120000)}
}
function method(){
 v.innerHTML=page('<div class="notes"><div class="eyebrow">RULES / SOURCES</div><h1>排名规则与来源</h1><div class="panel"><h2>榜单状态</h2><p><b>可实时刷新</b>：Lichess 各赛制是该平台的公开排名，页面打开时请求，停留时每两分钟再尝试；失败保留快照，不显示为最新。</p><p><b>可复算排名</b>：用已注明的官方指标计算当前样本次序，不冒充原站实时榜。<b>官方档案</b>：诺贝尔奖以颁奖年度展示，不把奖项换算成能力分。<b>官方榜单入口</b>：仅链接发布方，未导入名次。<b>待建立榜单</b>：只有目录和提名入口。</p></div><div class="panel"><h2>怎么选择计分标准</h2><p>有正式赛果的先沿用原单位。魔方用 WCA 的秒数或步数，不把不同赛制混排。奥运样本没有统一的个人总分，我们公开试行金 3、银 2、铜 1。它只统计纳入样本的奖牌，换权重可能改变名次。</p><p>主观领域先发布评审规则，没拿到独立评审前不挂真人名次。'+link('https://github.com/Abbott400097/human-atlas/blob/main/BOARD-RULES.md','看剪辑和机器人评测的规则草案')+'</p></div><div class="panel"><h2>开放排名协议 v1</h2><ol><li>每张榜声明评估窗口、比较单位、证据来源、计分及同分规则。</li><li>保留署名、原始证据和纠错记录；一个团队成果不自动算给每个人。</li><li>量化榜按本榜指标排序，同值并列（1、1、3）。站点在本机保留少量快照，只有同榜、同规则、有上期记录时才比较名次。未出现在上期样本不能说首次上榜。不把各领域压成总分。</li><li>个人档案按公开证据或自愿提交建立；禁止提交非公开联系方式。主观榜的同行评分原型要求至少五名独立无利益冲突的评审，目前没有上线评审或评出任何名次。</li></ol><p><a class="link" href="./rules.json" download>下载机器可读榜单规则</a></p></div><div class="panel"><h2>目录与数据来源</h2><p>职业入口使用 '+link('https://www.onetcenter.org/database.html','美国劳工部 O*NET 31.0')+' 对 1,016 个职业标题的分类，按 '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' 署名；Human Atlas 添加跨学科、艺术与体育领域。O*NET 是职业目录，不证明全球覆盖率，也不提供人才评分。</p><p>新增可复算榜分别注明统计范围与指标。F1DB 比赛统计、MoMA 馆藏记录和 Stack Exchange 站内声誉不可互换。馆藏和声誉只是明确可数的记录，不是职业能力分。</p><p>象棋原始评分由 '+link('https://lichess.org/player','Lichess')+' 提供；奖项来自 '+link('https://data.nobelprize.org/specification/','Nobel Prize API')+'；每张榜标对应来源。快照：'+when+' UTC。</p></div></div>');
}
function draft(key){
 const b=byId.get(key);v.innerHTML=page('<div class="eyebrow">CONTRIBUTE / EVIDENCE</div><h1>提名与证据</h1><p class="lead">这版仅在本机生成和保存 JSON 草稿，不上传、不公开，也不会改变任何人的排名。</p><form class="form" id="draft"><label>领域或榜单<input required name="field" placeholder="例如：电影剪辑" value="'+e(b?.name??'')+'"></label><label>公开署名<input required name="person" placeholder="个人、团队或公开账号"></label><label>证据链接（HTTPS）<input required name="url" type="url" placeholder="https://"></label><label>具体贡献<textarea required name="claim" placeholder="谁做了什么？哪部分可以核验？"></textarea></label><div class="actions"><button class="button primary" type="submit">导出提名 JSON</button><button class="button" type="button" id="load">恢复本机草稿</button></div><p class="status" id="form-status" role="status"></p></form>');
 const form=document.querySelector('#draft'),status=document.querySelector('#form-status');
 form.onsubmit=ev=>{ev.preventDefault();const d=Object.fromEntries(new FormData(form));let u;
 try{u=new URL(d.url);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{status.textContent='请输入有效的公开 HTTPS 链接';return}
 if([d.field,d.person,d.claim].some(s=>!s.trim())){status.textContent='请填写领域、署名和具体贡献';return}
 const record={schema:'human-atlas/evidence-v1',board:b?.id??null,...d,createdAt:new Date().toISOString(),state:'unreviewed'};
 let saved=true;try{localStorage.setItem('atlas-evidence-v1',JSON.stringify(record))}catch{saved=false}
 const blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json'});const object=URL.createObjectURL(blob);const a=document.createElement('a');a.href=object;a.download='human-atlas-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
 status.textContent=saved?'已生成 JSON 并保存本机草稿。未上传。':'已生成 JSON。浏览器未保存草稿，未上传。';};
 document.querySelector('#load').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('atlas-evidence-v1'));if(!d)throw Error();for(const k of ['field','person','url','claim'])form.elements[k].value=d[k]??'';status.textContent='已恢复草稿'}catch{status.textContent='没有可恢复的本机草稿'}};
}
function route(){
 clearInterval(interval);current=null;
 const [screen,id]=location.hash.slice(1).split('/');
 let decoded='';try{decoded=decodeURIComponent(id??'')}catch{}
 if(screen==='board')board(decoded);else if(screen==='method')method();else if(screen==='contribute')draft(decoded);else home();
 if(screen==='directory')requestAnimationFrame(()=>document.querySelector('#directory')?.scrollIntoView());
 else window.scrollTo({top:0,behavior:'instant'});
}
window.addEventListener('hashchange',route);
route();
