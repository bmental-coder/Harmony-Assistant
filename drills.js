'use strict';
const Drills=(()=>{
  const T=typeof module==='undefined'?Theory:require('./theory');
  const letters='CDEFGAB';
  const types=['Major scale','Block triads','Block sevenths','Broken triads','Arpeggios','First inversion','Second inversion','Scales on each chord'];
  const natural=[0,2,4,5,7,9,11];
  function pitch(name,n,hand){
    const i=letters.indexOf(name[0]);
    const octave=(n-natural[i]-name.slice(1).split('').reduce((a,c)=>a+(c==='#'?1:-1),0))/12-1;
    return {name,n,hand,octave,line:7*(octave-4)+i};
  }
  function generate(key,type,hands){
    const events=[],tonic=60+T.pc(key)-(T.pc(key)>6?12:0);
    function add(notes,label='',roman=''){
      const pitches=[];
      for(const hand of ['R','L']){
        if(hands!==hand&&hands!=='Both')continue;
        for(const [name,n] of notes)pitches.push(pitch(name,n-(hand==='L'?(type===0||type===7?12:24):0),hand));
      }
      events.push({pitches,label,roman});
    }
    // Mirror the seven lower degrees without striking the octave twice.
    function descend(){
      const up=events.slice(-8,-1);
      for(const e of up.reverse())events.push({...e,label:type===0?e.label:'',roman:''});
    }
    for(let i=0;i<=7;i++){
      const d=i%7,c=T.chord(key,'Major',d,type===2);
      const root=tonic+(i===7?12:T.modes.Major[d]);
      if(type===0){add([[c.notes[0],root]],c.notes[0]);continue}
      if(type===7){
        const mode=d===6?'Locrian':c.steps[1]===3?'Natural minor':'Major';
        const scale=T.scale(c.notes[0],mode);
        const base=root-(root>62?12:0);
        for(let j=0;j<=7;j++)add([[scale[j%7],base+(j===7?12:T.modes[mode][j])]],
          j?'':c.notes[0]+' '+(mode==='Natural minor'?'minor':mode),j?'':c.rn);
        descend();
        continue;
      }
      const tones=c.steps.map((s,j)=>[c.notes[j],root+s]);
      for(let k=0;k<(type===5?1:type===6?2:0);k++){
        const [name,n]=tones.shift();tones.push([name,n+12]);
      }
      if(type===3||type===4){
        if(type===4)tones.push([c.notes[0],root+12],tones[2],tones[1],tones[0]);
        tones.forEach((t,j)=>add([t],j?'':c.name,j?'':c.rn));
      }else add(tones,c.name,c.rn);
    }
    if(type===0)descend();
    return events;
  }
  function match(event,held){
    const wanted=event.pitches.map(p=>p.n);
    return wanted.length===held.size&&wanted.every(n=>held.has(n));
  }
  function grade(events,hits,start,beat){
    const results=events.map(()=>new Map());
    let extra=0;
    for(const {time,n} of hits){
      const i=Math.round((time-start)/beat),delta=time-start-i*beat;
      if(!events[i]||Math.abs(delta)>beat*.46||!events[i].pitches.some(p=>p.n===n)||results[i].has(n)){
        extra++;continue;
      }
      results[i].set(n,Math.round(delta));
    }
    const offsets=results.flatMap(r=>Array.from(r.values()));
    const total=events.reduce((sum,e)=>sum+e.pitches.length,0);
    return {results,extra,missed:total-offsets.length,score:Math.round(100*offsets.length/(total+extra)),
      onTime:offsets.filter(t=>Math.abs(t)<=Math.min(100,beat*.2)).length,total};
  }
  return {generate,types,match,grade};
})();
if(typeof module!=='undefined')module.exports=Drills;
