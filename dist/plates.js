// A small print studio for Human Atlas. All six plates are illustrations, not charts.
const ink='#171918', red='#ed4626', paper='#f6f5ef', tint='#d9d8cd';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const point=(a,r)=>[r*Math.cos(a),r*Math.sin(a)].map(t=>t.toFixed(2)).join(',');
function keyboard(){
 const n=52, theta=2*Math.PI/n;
 const key=(i,a,b,w,c)=>'<polygon stroke="'+ink+'" stroke-width="1.35" fill="'+c+'" points="'+[point(theta*(i-w),a),point(theta*(i+w),a),point(theta*(i+w),b),point(theta*(i-w),b)].join(' ')+'"/>';
 return '<g transform="translate(346,193) rotate(-24) scale(.94 .54)">'+
 repeat(19,i=>'<circle cy="'+(66-i*3.5)+'" r="307" fill="'+ink+'" stroke="'+paper+'" stroke-width=".73"/>')+
 '<g class="turn">'+repeat(n,i=>key(i,142,307,.5,paper))+
 repeat(n,i=>[0,2,3,5,6].includes(i%7)&&i<51?key(i+.5,142,242,.275,ink):'')+
 '<circle r="146" fill="'+ink+'"/>'+repeat(7,i=>'<circle r="'+(120+i*3.7)+'" stroke-width=".75" stroke="'+paper+'"/>')+'</g>'+
 '<circle r="116" fill="'+red+'"/><circle r="12" fill="'+paper+'"/></g>';
}
function cube(){
 const side=(m,c)=>'<g transform="'+m+'">'+repeat(9,i=>'<rect x="'+(i%3*72)+'" y="'+(Math.floor(i/3)*72)+'" width="71" height="71" rx="6" fill="'+c+'" stroke="'+ink+'" stroke-width="3"/>')+'</g>';
 return '<g transform="translate(345 27) rotate(-7 0 177)">'+side('matrix(0.87 0.43 -0.87 0.43 0 0)',paper)+side('matrix(0.87 .43 0 .87 -188 93)',red)+side('matrix(.87 -.43 0 .87 0 186)','url(#dots)')+'</g>';
}
function film(){
 return '<g transform="translate(323 216) rotate(-16)">'+
 repeat(7,i=>'<path d="M-460 '+(-240+i*66)+'q220 90 460 0t460 0" stroke="'+ink+'" stroke-width=".8"/>')+
 '<rect x="-440" y="-94" width="880" height="187" fill="'+ink+'"/>'+
 repeat(45,i=>'<path d="M'+(-440+20*i)+' -87 h10v7h-10z m0 159 h10v7h-10z" fill="'+paper+'"/>')+
 repeat(5,i=>'<g transform="translate('+(i*179-350)+' 0)"><rect x="-84" y="-65" width="168" height="130" fill="'+paper+'"/><circle r="55" fill="'+red+'"/><path d="M0 0 V-55 A55 55 0 '+(i>=2?1:0)+' 1 '+point((i*.35-.2)*Math.PI,55)+' Z" fill="url(#dots)"/><text text-anchor="middle" y="25" font-family="Georgia,serif" font-size="80" fill="'+ink+'">'+(5-i)+'</text></g>')+'</g>';
}
function orbit(){
 return '<g transform="translate(342 208) rotate(-21)"><circle r="130" fill="'+red+'"/>'+repeat(34,i=>'<ellipse rx="'+(296-3.25*i)+'" ry="'+(60+3*i)+'" transform="rotate('+(i*2.18-24)+')" stroke="'+ink+'" stroke-width="1.35"/>')+'<circle cx="244" cy="-124" r="21" fill="'+ink+'"/></g>';
}
function fingers(){
 return '<g transform="translate(183,28) rotate(12 150 190)"><circle cx="126" cy="145" r="138" fill="'+red+'"/>'+
 repeat(4,i=>'<g transform="translate('+(44+68*i)+' '+(195+[22,0,13,34][i])+') rotate('+(-21+i*12)+')">'+repeat(3,j=>'<rect x="-25" y="'+(-171+j*59)+'" width="50" height="55" rx="15" fill="'+(j===2?'url(#dots)':paper)+'" stroke="'+ink+'" stroke-width="3"/><path d="M0 '+(-162+j*59)+'v34" stroke="'+ink+'" stroke-width="3"/>')+'</g>')+
 '<path d="M8 222L275 245L249 352H75Z" stroke="'+ink+'" stroke-width="4" fill="url(#dots)"/><path d="M55 273L-9 225L-32 170" stroke="'+ink+'" stroke-width="51" stroke-linecap="round" stroke-linejoin="round"/><circle r="13" cx="-9" cy="222" fill="'+red+'"/></g>';
}
export function art(n){
 if(n===1)return '<img src="./globe.svg" width="900" height="302" alt="">';
 return '<svg viewBox="0 0 690 420" fill="none" aria-hidden="true"><defs><pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="'+tint+'"/><circle r="2.1" cx="2.5" cy="2.5" fill="'+ink+'"/></pattern></defs>'+[keyboard,null,cube,film,orbit,fingers][n]()+'</svg>';
}
