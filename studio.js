'use strict';
const Studio=(()=>{
  const T=typeof module==='undefined'?Theory:require('./theory');
  // Nashville numbers use the parallel major scale as the reference.
  function number(key,c){
    const letters='CDEFGAB';
    const i=(letters.indexOf(c.notes[0][0])-letters.indexOf(key[0])+7)%7;
    const diff=(T.pc(c.notes[0])-T.pc(key)-T.modes.Major[i]+18)%12-6;
    return (diff<0?'♭':'♯').repeat(Math.abs(diff))+(i+1)+
      c.name.slice(c.notes[0].length).replace(/^m(?!aj)/,'−').replace(/7$/,'⁷');
  }
  function suggest(key,mode,previous,seven){
    const triads=Array.from({length:mode==='Major'?10:7},(_,d)=>T.chord(key,mode,d,seven));
    const pcs=c=>c.notes.map(T.pc);
    return triads.map((c,d)=>{
      if(!previous)return {d,score:[9,1,2,7,8,6,0,0,0,0][d],why:'Try this opening chord'};
      const motion=(T.pc(c.notes[0])-T.pc(previous.notes[0])+12)%12;
      const common=pcs(c).filter(n=>pcs(previous).includes(n)).length;
      const resolution=motion===5 && previous.steps[1]===4 && c.steps[2]===7;
      let score=common*2+(motion===5?5:0)+([1,2,10,11].includes(motion)?3:0)+(resolution?4:0);
      let why=resolution?'Dominant motion down a fifth':motion===5?'Root moves up a fourth':
        common?common+' shared tone'+(common===1?'':'s'):'Stepwise root movement';
      if(d>=7){score+=2;why=c.hint}
      if(!common&&![1,2,5,10,11].includes(motion)&&d<7)why='Contrasting root movement';
      return {d,score:motion?score:-1,why};
    }).sort((a,b)=>b.score-a.score).slice(0,4);
  }
  function expand(sections){
    return sections.flatMap((s,section)=>Array.from({length:s.repeat},(_,pass)=>
      s.rows.map((r,i)=>({...r,section,pass,i}))).flat());
  }
  // Assign each note-on to its closest chord onset. Ignore octave doublings.
  function evaluate(rows,bpm,start,hits){
    const beat=60000/bpm,window=Math.min(250,beat*.45);
    let time=start,missedWindow=0;
    const frames=rows.map(r=>{
      const f={target:time,expected:new Set(r.v.map(n=>n%12)),played:new Map()};
      time+=r.beats*beat;return f;
    });
    for(const hit of hits){
      let lo=0,hi=frames.length;
      while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].target<hit.time)lo=mid+1;else hi=mid}
      if(lo>0&&(lo===frames.length||hit.time-frames[lo-1].target<=frames[lo].target-hit.time))lo--;
      const f=frames[lo];
      if(!f||Math.abs(hit.time-f.target)>window){missedWindow++;continue}
      if(!f.played.has(hit.n%12))f.played.set(hit.n%12,hit.time-f.target);
    }
    let correct=0,total=0,extra=0;
    const details=frames.map(f=>{
      const missing=[...f.expected].filter(n=>!f.played.has(n));
      const wrong=[...f.played.keys()].filter(n=>!f.expected.has(n));
      const offsets=[...f.played].filter(([n])=>f.expected.has(n)).map(([,t])=>t);
      correct+=offsets.length;total+=f.expected.size;extra+=wrong.length;
      return {missing,wrong,offset:offsets.length?Math.round(Math.min(...offsets)):null};
    });
    return {score:Math.round(100*correct/(total+extra+missedWindow||1)),details,missedWindow};
  }
  return {number,suggest,expand,evaluate};
})();
if(typeof module!=='undefined')module.exports=Studio;
