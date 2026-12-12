'use strict';
// Staff positions use half-line steps measured from middle C.
function staff(events,key,start,end){
  const x0=180,space=end-start===15?60:86,width=x0+(end-start)*space+18;
  const base={R:152,L:218};
  const y=(hand,line)=>base[hand]-line*5;
  const line=(x,a,u,b,w=1.6)=>'<path stroke="currentColor" stroke-width="'+w+'" d="M'+x+' '+a+'L'+u+' '+b+'"/>';
  const text=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'">'+t+'</text>';
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="330" viewBox="0 0 '+width+' 330" role="img" aria-label="Grand staff in '+key+' major">';
  svg+='<rect width="100%" height="100%" fill="#fff"/>';
  const sig=Theory.scale(key,'Major'),flats=sig.some(n=>n.includes('b'));
  const count=sig.filter(n=>n.length>1).length;
  const symbol=a=>({'':'♮','#':'♯',b:'♭',bb:'♭♭','##':'♯♯'})[a];
  // Draw the cursor beneath the staff so every line stays black.
  for(let i=start;i<end;i++){
    const x=x0+(i-start)*space+24;
    svg+='<rect id="cue'+i+'" x="'+(x-29)+'" y="33" width="58" height="264" rx="10" opacity="0.37" fill="transparent"/>';
  }
  svg+=line(15,102,15,268,2);
  // Curves for G and F clefs. G wraps around the second line, F dots straddle the fourth.
  svg+='<g transform="translate(36 132)" stroke="currentColor" fill="none"><path stroke-width="2.6" d="M-2 8 C-15 0 1 -13 8 -3 C18 13 -12 21 -14 2 C-17 -14 11 -25 3 -47 C-12 -38 3 -3 5 18 Q5 32 -6 25"/><circle cx="-6" cy="23" r="3.5" fill="currentColor"/></g>';
  svg+='<path d="M24 241 C20 220 65 224 25 262 C43 251 52 230 35 228 Q24 227 24 241"/><circle cx="28" cy="238" r="5"/><circle cx="49" cy="233" r="2"/><circle cx="49" cy="243" r="2"/>';
  for(const hand of ['R','L']){
    const top=hand==='R'?102:228;
    for(let j=0;j<5;j++)svg+=line(15,top+10*j,width-8,top+10*j);
    for(let j=0;j<count;j++)svg+=text(62+11*j,top+(flats?[20,5,25,10,30,15,35]:[0,15,-5,10,25,5,20])[j]+(hand==='L'?10:0)+6,flats?'♭':'♯',21);
    svg+=text(142,top+18,4,21)+text(142,top+38,4,21);
  }
  const state={};
  for(let i=0;i<end;i++){
    const e=events[i],x=x0+(i-start)*space+24;
    if(i%4===0){state.R={};state.L={}}
    if(i>=start){
      if(i%4===0&&i>start)svg+=line(x-space/2,102,x-space/2,268);
      svg+=text(x,19,e.label,13)+text(x,318,e.roman);
    }
    for(const hand of ['R','L']){
      const notes=e.pitches.filter(p=>p.hand===hand);
      if(!notes.length){
        if(i>=start)svg+='<path stroke="currentColor" fill="none" stroke-width="3" d="M'+(x-3)+' '+(hand==='R'?109:235)+'l6 9 -6 6 6 6 q-12 -5 -5 6"/>';
        continue;
      }
      const center=hand==='R'?6:-6,lo=notes[0].line,hi=notes[notes.length-1].line;
      const up=lo+hi<2*center;
      if(i>=start){
        for(let l=center+6;l<=hi;l+=2)svg+=line(x-11,y(hand,l),x+11,y(hand,l));
        for(let l=center-6;l>=lo;l-=2)svg+=line(x-11,y(hand,l),x+11,y(hand,l));
        const stem=x+(up?6:-6);
        svg+=line(stem,y(hand,up?lo:hi),stem,up?Math.min(y(hand,hi)-32,y(hand,center)):Math.max(y(hand,lo)+32,y(hand,center)),1.5);
      }
      for(const p of notes){
        const old=state[hand][p.line]??sig.find(s=>s[0]===p.name[0]);
        state[hand][p.line]=p.name;
        if(i<start)continue;
        const cy=y(hand,p.line);
        if(p.name!==old)svg+=text(x-18,cy+6,symbol(p.name.slice(1)),19);
        svg+='<ellipse id="head'+i+'_'+p.n+'" transform="translate('+x+' '+cy+') rotate(-18)" rx="7" ry="4.7"><title>'+p.name+p.octave+'</title></ellipse>';
      }
    }
  }
  return svg+line(width-8,102,width-8,268,2)+'</svg>';
}
