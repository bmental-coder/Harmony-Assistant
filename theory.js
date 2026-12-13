'use strict';
const Theory = (() => {
  const keys = 'C G D A E B F# Db Ab Eb Bb F'.split(' ');
  const modes = {
    Major:[0,2,4,5,7,9,11], 'Natural minor':[0,2,3,5,7,8,10],
    'Harmonic minor':[0,2,3,5,7,8,11], 'Melodic minor ↑':[0,2,3,5,7,9,11],
    Dorian:[0,2,3,5,7,9,10], Phrygian:[0,1,3,5,7,8,10],
    Lydian:[0,2,4,6,7,9,11], Mixolydian:[0,2,4,5,7,9,10], Locrian:[0,1,3,5,6,8,10]
  };
  const letters='CDEFGAB', natural=[0,2,4,5,7,9,11];
  const mod=n=>(n%12+12)%12;
  function pc(note){
    return mod(natural[letters.indexOf(note[0])] + [...note.slice(1)].reduce((n,c)=>n+(c==='#'?1:-1),0));
  }
  function spell(root,steps,semitones){
    const i=(letters.indexOf(root[0])+steps)%7;
    const delta=mod(pc(root)+semitones-natural[i]+6)-6;
    return letters[i]+(delta<0?'b':'#').repeat(Math.abs(delta));
  }
  const scale=(root,mode)=>modes[mode].map((s,i)=>spell(root,i,s));
  const minors=keys.map(k=>scale(k,'Major')[5]+'m');
  const suffix={
    '4,7':'','3,7':'m','3,6':'°','4,8':'+',
    '4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'ø7',
    '3,6,9':'°7','3,7,11':'m(maj7)','4,8,11':'+maj7'
  };
  // Explicit chromatic alternatives are relative to a major tonic.
  const colors=[
    [3,5,[0,3,7],'iv','Borrowed from parallel minor. Try resolving to I.'],
    [1,2,[0,4,7,10],'V7/V','Secondary dominant. Leads to V.'],
    [2,4,[0,4,7,10],'V7/vi','Secondary dominant. Leads to vi.']
  ];
  function chord(key,mode,d,seven=false){
    let steps, root, rn, hint;
    if(d>=7){
      const [letter,offset,intervals,label,help]=colors[d-7];
      root=spell(key,letter,offset); steps=intervals; rn=label; hint=help;
    } else {
      const s=modes[mode];
      steps=[0,2,4,6].slice(0,seven?4:3).map(i=>mod(s[(d+i)%7]-s[d]));
      root=spell(key,d,s[d]);
      const num=['I','II','III','IV','V','VI','VII'][d];
      rn=(steps[1]===3?num.toLowerCase():num);
    }
    const quality=suffix[steps.slice(1).join(',')];
    if(quality===undefined) throw Error('Unsupported chord '+steps);
    if(d<7) rn+=quality.replace(/^m(?!aj)/,'');
    return {rn, name:root+quality, notes:steps.map((n,i)=>spell(root,i*2,n)),steps,hint};
  }
  function voice(c,inv,prev){
    const base=60+pc(c.notes[0]);
    const candidates=[];
    for(let i=0;i<c.steps.length;i++){
      if(inv>=0 && inv!==i) continue;
      for(const shift of [-12,0,12]){
        const v=c.steps.map((_,j)=>base+shift+c.steps[(j+i)%c.steps.length]+(j+i>=c.steps.length?12:0));
        if(v[0]>=48 && v[v.length-1]<=83) candidates.push(v);
      }
    }
    const target=prev&&inv<0?prev:c.steps.map(n=>base+n);
    function cost(v){
      return v.reduce((sum,n,i)=>sum+Math.abs(n-target[Math.round(i*(target.length-1)/(v.length-1))]),0);
    }
    return candidates.sort((a,b)=>cost(a)-cost(b))[0];
  }
  // Match complete pitch-class sets. Bass determines inversion, independent of attack order.
  const shapes=new Map(Object.entries({
    '4,7':'', '3,7':'m', '3,6':'°', '4,8':'+', '2,7':'sus2', '5,7':'sus4',
    '4,7,9':'6', '3,7,9':'m6', '4,7,10':'7', '4,7,11':'maj7',
    '3,7,10':'m7', '3,7,11':'m(maj7)', '3,6,10':'ø7', '3,6,9':'°7',
    '4,8,11':'+maj7', '4,8,10':'7♯5', '4,6,10':'7♭5', '5,7,10':'7sus4',
    '2,4,7':'add9', '2,3,7':'m(add9)', '2,4,7,10':'9', '2,4,7,11':'maj9',
    '2,3,7,10':'m9', '2,4,7,9':'6/9', '2,3,5,7,10':'m11'
  }));
  function identify(notes,key='C'){
    const pcs=[...new Set(notes.map(n=>n%12))].sort((a,b)=>a-b);
    if(pcs.length<3)return [];
    const bass=Math.min(...notes)%12;
    const flats=key==='F'||key.includes('b');
    const names=(flats?'C Db D Eb E F Gb G Ab A Bb B':'C C# D D# E F F# G G# A A# B').split(' ');
    for(const note of scale(key,'Major'))names[pc(note)]=note;
    const matches=[];
    for(const root of pcs){
      const intervals=pcs.map(n=>mod(n-root)).sort((a,b)=>a-b).slice(1).join(',');
      if(!shapes.has(intervals))continue;
      const label=names[root]+shapes.get(intervals)+(root===bass?'':'/'+names[bass]);
      if(root===bass)matches.unshift(label);
      else matches.push(label);
    }
    return matches;
  }
  return {keys,minors,modes,scale,pc,chord,voice,identify};
})();
if(typeof module!=='undefined') module.exports=Theory;
