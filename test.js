const assert=require('node:assert/strict'),t=require('./theory'),sound=require('./sound');
assert.deepEqual(t.scale('D#','Natural minor'),['D#','E#','F#','G#','A#','B','C#']);
assert.deepEqual(t.scale('F#','Major'),['F#','G#','A#','B','C#','D#','E#']);
const names=(root,mode)=>Array.from({length:7},(_,i)=>t.chord(root,mode,i,true).name);
assert.deepEqual(names('C','Major'),['Cmaj7','Dm7','Em7','Fmaj7','G7','Am7','Bø7']);
assert.deepEqual(names('A','Natural minor'),['Am7','Bø7','Cmaj7','Dm7','Em7','Fmaj7','G7']);
assert.equal(t.chord('A','Harmonic minor',6,true).name,'G#°7');
assert.equal(t.chord('C','Major',6,true).rn,'viiø7');
assert.equal(t.chord('C','Major',8).name,'D7');
let count=0;
for(const root of new Set([...t.keys,...t.minors.map(k=>k.slice(0,-1)),'Gb','C#','Cb','D#','G#','A#'])){
  for(const mode of Object.keys(t.modes)){
    let prev;
    for(let d=0;d<(mode==='Major'?10:7);d++)for(const seventh of [true,false]){
      const c=t.chord(root,mode,d,seventh);
      if(d<7)assert.deepEqual(c.notes,c.steps.map((_,i)=>t.scale(root,mode)[(d+2*i)%7]));
      for(let inv=-1;inv<c.steps.length;inv++){
        const v=t.voice(c,inv,prev);
        assert.ok(v&&v.every((n,i)=>n>=48&&n<=83&&(!i||n>v[i-1])));
        assert.deepEqual(v.map(n=>n%12).sort(),c.notes.map(t.pc).sort());
        if(inv>=0)assert.equal(v[0]%12,t.pc(c.notes[inv]));
        prev=v;count++;
      }
    }
  }
}
const bytes=Buffer.from(sound.midi([{beats:4,v:[60,64,67]}],120));
assert.equal(bytes.readUInt32BE(18),bytes.length-22);
assert.equal(bytes.subarray(22).toString('hex'),'00ff510307a12000903c5600904056009043568300803c00008040000080430000ff2f00');
console.log(count,'voicing checks passed, spelling and MIDI checks passed');
