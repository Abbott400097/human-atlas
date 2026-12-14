let isEn = false;
try{isEn=localStorage.getItem('atlas-language')==='en'}catch{}
export const t=(zh,en)=>isEn?en:zh;
export function toggle(){isEn=!isEn;try{localStorage.setItem('atlas-language',t('zh','en'))}catch{}}
const groups={'医疗与照护':'Health & care','运输与探索':'Transport & exploration','体育与游戏':'Sports & games','农业与自然':'Agriculture & nature','科学与环境':'Science & environment','艺术与传播':'Arts & media','教育与公共服务':'Education & public service','历史与人文':'History & humanities','管理与商业':'Business & management','其他领域':'Other fields','建筑与手工艺':'Architecture & craft','餐饮与日常服务':'Food & services','计算与工程':'Computing & engineering'};
const metrics={'登台次数':'Podiums','最快圈次数':'Fastest laps','正赛发车次数':'Race starts','世界冠军次数':'World titles','杆位次数':'Pole positions','大奖赛胜场':'Grand Prix wins','大满贯次数':'Grand slams','用时':'Time','步数':'Moves','获奖年份':'Year','奖牌积分':'Medal points','馆藏记录数':'Collection records','声望值':'Reputation'};
export const group=g=>t(g,groups[g]||g);
export const metric=b=>t(b.metric,b.metricEn||metrics[b.metric]||(b.kind==='live'?'Rating':b.metric));
export const unit=b=>t(b.unit,b.unitEn||({'秒':'s','步':'moves','分':'pts'})[b.unit]||b.unit);
const cube={'333':'3×3×3','222':'2×2×2','333bf':'3×3×3 blindfolded','333fm':'3×3×3 fewest moves','333oh':'3×3×3 one-handed','444':'4×4×4','444bf':'4×4×4 blindfolded','555':'5×5×5','555bf':'5×5×5 blindfolded','666':'6×6×6','777':'7×7×7',clock:'Clock',minx:'Megaminx',pyram:'Pyraminx',skewb:'Skewb',sq1:'Square-1'};
export function english(b){
 if(b.nameEn)return b.nameEn;
 const [id,x,y]=b.id.split('-');
 if(id==='wca')return 'WCA · '+cube[x]+(y?' · Average':' · Single');
 if(id==='f1')return 'F1 · '+metrics[b.metric];
 if(id==='chess')return 'Chess · '+b.name.replace(/^[^ ]+ /,'');
 if(id==='paris24')return 'Paris 2024 · '+b.alias.split(' Paris')[0];
 if(id==='olympic')return 'Olympic arts · '+b.alias.split(' Olympic')[0];
 if(id==='se')return 'Reputation · '+b.alias.slice(15);
 return b.alias||b.name;
}
export const name=b=>t(b.name,english(b));
export function description(b){
 if(!isEn)return b.desc;
 if(b.descEn)return b.descEn;
 const id=b.id.split('-')[0];
 if(id==='nobel')return 'Recent laureates by prize year, newest first. Co-recipients are shown together. The archive does not rank individuals.';
 if(id==='chess')return 'Public Lichess accounts by rating in this format. Ratings from different formats are not comparable. This is not a FIDE list.';
 if(id==='se')return 'Account reputation on this Stack Exchange site. This reflects community feedback, not verified professional ability. Accounts can be pseudonymous.';
 if(id==='f1')return 'Career totals from F1DB '+b.url.split('/').at(-1)+'. No adjustment for era, car or number of starts.';
 if(id==='moma')return 'MoMA collection records in this category, counted once per credited creator per work. Named records with a positive start year only. Includes some groups and may omit individuals. Not an assessment of artistic quality.';
 if(id==='wca')return 'Personal bests at official WCA competitions. Lower is better. Includes the first 25 places and ties at the cutoff. This is not a prediction of current form.';
 if(b.ruleStatus==='trial'){
 const counts=b.desc.match(/纳入 (\d+) 个小项场次，(\d+) 位/);
 return 'Gold 3, silver 2, bronze 1. Equal totals share a place. '+(id==='paris24'?'Sample only: individual podiums with exactly one recipient per medal. Relays, doubles and other formats are omitted.':'Historical Olympic art competitions (1912–1948). Each credited co-winner retains the original record. No adjustment for era or shared works; not a current art ranking.')+(counts?' '+counts[1]+' events, '+counts[2]+' medalists.':'')+' Top 25 including ties.';
 }
 if(b.kind==='external')return 'The official list is linked here, not mirrored.';
 return b.desc;
}
