// Original ornamental studies for the hall. Not portraits or quantitative plots.
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const ivory='#f2e6ce', metal='#b59d80', dark='#13161a';
function keys(){
 return '<g transform="translate(120 117) rotate(-26) scale(1 .67)">'+
 series(14,i=>'<circle r="86" cy="'+(17-i*1.25)+'" stroke="'+(i%4?metal:ivory)+'" stroke-width=".38" fill="'+dark+'"/>')+
 series(42,i=>'<path transform="rotate('+i*360/42+')" d="M-2.52 -35L-6.3 -85H6.3L2.52 -35Z" fill="'+(i%4===0?'#d5c5ae':ivory)+'" stroke="'+dark+'" stroke-width=".69"/>')+
 series(42,i=>[0,1,3,4,5].includes(i%7)?'<path transform="rotate('+(i+.5)*360/42+')" d="M-2 -35L-3.5 -65H3.5L2 -35Z" fill="'+dark+'"/>':'')+
 series(8,i=>'<circle r="'+(10+i*3)+'" stroke="'+metal+'" stroke-width=".5" fill="none"/>')+'<circle r="5" fill="'+ivory+'"/></g>';
}
function orbit(){
 return '<g transform="translate(120 120) rotate(-27)" fill="none">'+
 series(40,i=>'<ellipse rx="86" ry="'+(14+Math.sin(i*.29)*5)+'" stroke="'+(i%5===0?ivory:metal)+'" stroke-width=".7" transform="rotate('+(i*4.5)+')"/>')+
 '<circle r="8" fill="'+ivory+'"/><circle cx="85" r="3.7" fill="'+ivory+'"/></g>';
}
function cube(){
 const side=(m,c)=>'<g transform="matrix('+m+' 0 0)">'+series(9,i=>'<rect x="'+(i%3*26)+'" y="'+(Math.floor(i/3)*26)+'" width="25" height="25" rx="2.5" fill="'+c+'" stroke="'+dark+'" stroke-width="1.3"/>')+'</g>';
 return '<g transform="translate(120 43) rotate(-9 0 78)">'+side('.866 .5 -.866 .5',ivory)+'<g transform="translate(0 78)">'+side('-.866 -.5 0 1','#958674')+side('.866 -.5 0 1','#544f49')+'</g></g>';
}
function cabinet(){
 return '<g transform="translate(120 50)" stroke="'+dark+'" stroke-width=".9">'+
 '<path d="M0 0L72 37 0 74 -72 37Z" fill="'+ivory+'"/>'+
 series(17,i=>'<path d="M'+(-68+i*4)+' '+(35-i*2.05)+'l72 37" stroke="#a0927d" stroke-width=".45"/>')+
 '<g transform="matrix(1 -.514 0 1 0 74)"><path d="M0 0H72V78H0Z" fill="#7e705c"/>'+
 series(29,i=>'<path d="M1 '+(2.6*i+2)+'q20 -2 35 0t35 0" fill="none" stroke="#38352f" stroke-width=".65"/>')+
 series(3,i=>'<path d="M0 '+(i*26+6)+'l24 -5v23l-24 -5Z" fill="'+ivory+'"/>')+'</g>'+
 '<g transform="matrix(-1 -.514 0 1 0 74)"><path d="M0 0H72V78H0Z" fill="#c0ac8f"/>'+
 series(25,i=>'<path d="M2 '+(3*i+2)+'q39 3 68 0" stroke="#655746" stroke-width=".68" fill="none"/>')+
 series(2,i=>'<path d="M0 '+(i*26+19)+'l22 2v9l-22 2Z" fill="'+dark+'"/>')+'</g></g>';
}
export function art(i){
 return '<svg viewBox="0 0 240 219" aria-hidden="true" focusable="false"><g class="relic">'+[keys,orbit,cube,cabinet][i]()+'</g></svg>';
}
