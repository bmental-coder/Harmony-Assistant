'use strict';
const Sound=(()=>{
  let ctx;
  const live=new Set();
  function tone(notes,seconds,level=1){
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended') ctx.resume();
    const start=ctx.currentTime;
    for(const n of notes){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.frequency.value=440*2**((n-69)/12);
      osc.type='triangle';
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.095*level,start+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,start+seconds);
      osc.connect(gain).connect(ctx.destination);
      live.add(osc);
      osc.onended=()=>live.delete(osc);
      osc.start(start);osc.stop(start+seconds);
    }
  }
  function silence(){for(const osc of live) osc.stop();live.clear()}
  // Format 0, 96 pulses per quarter note. Durations use MIDI variable-length quantities.
  function midi(rows,bpm){
    const us=Math.round(60000000/bpm);
    const data=[0,255,81,3,us>>16,(us>>8)&255,us&255];
    for(const row of rows){
      for(const n of row.v) data.push(0,144,n,86);
      let ticks=row.beats*96;
      if(ticks>127)data.push(128|(ticks>>7));
      data.push(ticks&127);
      row.v.forEach((n,i)=>{if(i)data.push(0);data.push(128,n,0)});
    }
    data.push(0,255,47,0);
    const l=data.length;
    return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,l>>>24,l>>>16,l>>>8,l,...data]);
  }
  return {tone,silence,midi};
})();
if(typeof module!=='undefined') module.exports=Sound;
