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
const studio=require('./studio');
const number=(d,mode='Major',seventh=false)=>studio.number('C',t.chord('C',mode,d,seventh));
assert.deepEqual([number(0),number(5),number(2,'Natural minor'),number(7),number(8),number(6,'Major',true)],['1','6−','♭3','4−','2⁷','7ø⁷']);
assert.equal(studio.suggest('C','Major',t.chord('C','Major',4,true),false)[0].d,0);
assert.equal(studio.suggest('C','Major',t.chord('C','Major',8),false)[0].d,4);
const rows=studio.expand([{repeat:2,rows:[{beats:1,v:[60,64,67]}]},{repeat:1,rows:[{beats:2,v:[62,65,69]}]}]);
assert.deepEqual(rows.map(r=>[r.section,r.pass]),[[0,0],[0,1],[1,0]]);
const hits=rows.flatMap((r,i)=>r.v.map(n=>({n:n-12,time:1000+i*500+[0,-40,70][i]})));
const perfect=studio.evaluate(rows,120,1000,hits);
assert.equal(perfect.score,100);
assert.deepEqual(perfect.details.map(d=>d.offset),[0,-40,70]);
const faulty=studio.evaluate(rows,120,1000,[...hits.slice(1),{n:61,time:1001},{n:64,time:1250}]);
assert.deepEqual(faulty.details[0].missing,[0]);
assert.deepEqual(faulty.details[0].wrong,[1]);
assert.equal(faulty.missedWindow,1);
assert.equal(faulty.score,73);
assert.equal(studio.evaluate(rows,120,1000,[]).score,0);
console.log('Arrangement, Nashville, recommendation and MIDI practice tests passed');
assert.deepEqual(t.identify([60,64,67,72]),['C']);
assert.deepEqual(t.identify([72,67,64]),['C/E']);
assert.deepEqual(t.identify([60,64,67,69]),['C6','Am7/C']);
assert.equal(t.identify([57,60,64,67])[0],'Am7');
assert.equal(t.identify([58,62,65],'F')[0],'Bb');
assert.deepEqual(t.identify([60,67,72]),[]);
assert.deepEqual(t.identify([60,61,62]),[]);
for(const key of t.keys)for(let d=0;d<7;d++)for(const seven of [false,true]){
  const chord=t.chord(key,'Major',d,seven);
  const notes=chord.steps.map(s=>48+t.pc(chord.notes[0])+s);
  assert.equal(t.identify(notes,key)[0],chord.name);
  for(let i=1;i<notes.length;i++){
    notes.push(notes.shift()+12);
    assert(t.identify(notes,key).includes(chord.name+'/'+chord.notes[i]));
  }
}
console.log('Chord identification and inversion checks passed');
